/**
 * The app's Worker. Only /api/* reaches this code (wrangler.jsonc:
 * run_worker_first); every other path is the built app, served from
 * dist/.
 *
 * POST /api/feedback: the feedback box (src/screens/feedback.js). Each
 * message is screened, in order, then emailed to gwildar:
 *   1. rate limit (5 a minute per visitor)
 *   2. Turnstile (Cloudflare's bot check)
 *   3. honeypot and timing: a fake success, so a bot learns nothing
 *   4. the text rules (src/feedback-rules.js, also checked in the app)
 *   5. Workers AI: likely junk is labelled in the subject, never dropped
 * On previews (any host but turner-overdrive.fun) every check runs but
 * nothing is sent. Design: docs/superpowers/specs/2026-12-11-feedback-box-design.md
 */
import { checkFeedback } from "../src/feedback-rules.js";

const LIVE_HOST = "turner-overdrive.fun";
const FROM = "feedback@turner-overdrive.fun";
const SUBJECT = "[Turner Overdrive] Feedback";
const MAX_BODY = 16 * 1024;
const MIN_OPEN_MS = 3000;
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MODEL = "@cf/meta/llama-3.2-3b-instruct";
const AI_TIMEOUT_MS = 5000;

/**
 * @typedef {object} Env
 * @property {{ send: (message: any) => Promise<unknown> }} EMAIL
 * @property {{ run: (model: string, input: any) => Promise<any> }} AI
 * @property {{ limit: (o: { key: string }) => Promise<{ success: boolean }> }} FEEDBACK_LIMIT
 * @property {{ fetch: (request: Request) => Promise<Response> }} ASSETS
 * @property {string} [TURNSTILE_SECRET]
 * @property {string} [FEEDBACK_TO]
 */

/**
 * @param {number} status
 * @param {string} error
 */
const refuse = (status, error) =>
  Response.json({ ok: false, error }, { status });

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   */
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/feedback") {
      try {
        return await feedback(request, env);
      } catch (err) {
        // a missing binding, a failed send: the app shows this, text kept
        console.error("Feedback failed:", err);
        return refuse(500, "Couldn't send: please try again later.");
      }
    }
    if (pathname.startsWith("/api/")) return refuse(404, "Not found.");
    return env.ASSETS.fetch(request);
  },
};

/**
 * @param {Request} request
 * @param {Env} env
 */
async function feedback(request, env) {
  if (request.method !== "POST") return refuse(405, "Use POST.");
  // previews never send, so they need no address
  const live = new URL(request.url).hostname === LIVE_HOST;
  if (!env.TURNSTILE_SECRET || (live && !env.FEEDBACK_TO))
    return refuse(503, "Feedback isn't set up yet.");

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success: allowed } = await env.FEEDBACK_LIMIT.limit({ key: ip });
  if (!allowed)
    return refuse(
      429,
      "Too many messages: please wait a minute and try again.",
    );

  const raw = await request.text();
  if (raw.length > MAX_BODY) return refuse(413, "That's too long to send.");
  /** @type {any} */
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return refuse(400, "That wasn't a feedback message.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return refuse(400, "That wasn't a feedback message.");

  if (!(await humanCheck(env.TURNSTILE_SECRET, body.turnstileToken, ip)))
    return refuse(400, "The spam check failed: please try again.");

  // a bot: it fills the hidden field, or sends faster than anyone types.
  // The app measures the time itself: a device's clock may be wrong.
  const elapsedMs = Number(body.elapsedMs);
  if (body.website || !Number.isFinite(elapsedMs) || elapsedMs < MIN_OPEN_MS)
    return Response.json({ ok: true, sent: true });

  const reason = checkFeedback(body);
  if (reason) return refuse(400, reason);

  const message = String(body.message).trim();
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const version = typeof body.version === "string" ? body.version : "unknown";
  const verdict = await label(env, message);

  if (!live || !env.FEEDBACK_TO)
    return Response.json({ ok: true, preview: true });

  await env.EMAIL.send({
    from: FROM,
    to: env.FEEDBACK_TO,
    ...(email ? { replyTo: email } : {}),
    subject: verdict === "GENUINE" ? SUBJECT : `${SUBJECT} (probably junk)`,
    text: [
      message,
      "",
      `Version: ${version}`,
      `Reply to: ${email || "none"}`,
      `Check: ${verdict}`,
    ].join("\n"),
  });
  return Response.json({ ok: true, sent: true });
}

/**
 * Turnstile's verdict on the token the widget gave the app
 * @param {string} secret
 * @param {unknown} token
 * @param {string} ip
 */
async function humanCheck(secret, token, ip) {
  if (typeof token !== "string" || !token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  form.append("remoteip", ip);
  try {
    const res = await fetch(SITEVERIFY, { method: "POST", body: form });
    const { success } = /** @type {{ success?: boolean }} */ (await res.json());
    return success === true;
  } catch {
    return false;
  }
}

/**
 * GENUINE, SPAM or ABUSE (the model answers SPAM, ABUSE or OK; anything
 * but the first two is genuine). A failure or a slow answer counts as GENUINE:
 * a real message is never lost to the check.
 * @param {Env} env
 * @param {string} message
 * @returns {Promise<"GENUINE" | "SPAM" | "ABUSE">}
 */
async function label(env, message) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  try {
    const answer = await Promise.race([
      env.AI.run(MODEL, {
        messages: [
          {
            role: "system",
            content:
              "You screen messages sent through the feedback box of a companion app for a tabletop wargame. Junk is the exception. Reply with one word: SPAM only if the message advertises, promotes or sells something; ABUSE only if it harasses or threatens someone; otherwise OK. Tests, one-word messages, off-topic chat, complaints and rude remarks about the app are all OK.",
          },
          { role: "user", content: message },
        ],
      }),
      new Promise((resolve) => {
        timer = setTimeout(resolve, AI_TIMEOUT_MS);
      }),
    ]);
    // the first word only: "GENUINE, not spam" is genuine
    const first = /^\W*([a-z]+)/i.exec(String(answer?.response ?? ""));
    const word = first?.[1]?.toUpperCase();
    if (word === "SPAM" || word === "ABUSE") return word;
  } catch {
    // counts as genuine
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  return "GENUINE";
}
