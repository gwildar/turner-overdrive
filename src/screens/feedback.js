/**
 * The feedback screen (/feedback): a text box that emails gwildar, for
 * players without a GitHub account. The Worker (worker/index.js) screens
 * and sends it. Only this screen loads Turnstile, so the rest of the app
 * stays offline-first.
 */
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { byId } from "../dom.js";
import { version } from "../../package.json";
import { checkFeedback, MAX_LENGTH } from "../feedback-rules.js";
import { screenFrame, backHeader } from "../widgets/screen.js";

/**
 * Turnstile's public site key for turner-overdrive.fun and its previews
 * (the widget's hostnames: turner-overdrive.fun and the workers.dev
 * subdomain). Public by design: the secret key is a Worker secret.
 */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGq1-47XvyJP3ORV";
const TEST_SITE_KEY = "1x00000000000000000000AA";
const TURNSTILE_SCRIPT =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/**
 * The live key on the app's own hosts (the site and its workers.dev
 * previews), the test key anywhere else (localhost, e2e)
 * @param {string} hostname
 */
export function turnstileSiteKey(hostname) {
  return hostname === "turner-overdrive.fun" ||
    hostname.endsWith(".workers.dev")
    ? TURNSTILE_SITE_KEY
    : TEST_SITE_KEY;
}

/**
 * @typedef {object} Turnstile
 * @property {(el: string, opts: object) => string} render
 * @property {(id: string) => string | undefined} getResponse
 * @property {(id: string) => void} reset
 */

/** @returns {Turnstile | undefined} */
const turnstile = () => /** @type {any} */ (window).turnstile;

/** The widget on screen, once rendered */
/** @type {string | null} */
let widgetId = null;

const CANT_LOAD =
  "The spam check couldn't load: check your connection or content blocker.";

/** Whether the check failed to load, until it's tried again */
let failed = false;

/** Say why Send can't work yet, on the screen if it's still showing */
function cantLoad() {
  failed = true;
  const status = document.getElementById("feedback-status");
  if (status) status.textContent = CANT_LOAD;
}

/** Draw the Turnstile widget, loading its script the first time */
function showTurnstile() {
  widgetId = null;
  failed = false;
  const draw = () => {
    if (!document.getElementById("turnstile-box")) return; // left already
    if (widgetId) return; // drawn already
    widgetId =
      turnstile()?.render("#turnstile-box", {
        sitekey: turnstileSiteKey(location.hostname),
        theme: "dark",
        "error-callback": cantLoad,
      }) ?? null;
  };
  if (turnstile()) return draw();
  // No integrity attribute: Cloudflare updates api.js in place and says
  // not to pin it
  let script = /** @type {HTMLScriptElement | null} */ (
    document.querySelector(`script[src="${TURNSTILE_SCRIPT}"]`)
  );
  if (!script) {
    script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    document.head.appendChild(script);
  }
  script.addEventListener("load", draw, { once: true });
  // blocked or offline: say so, and let the next try load it afresh
  script.addEventListener(
    "error",
    (e) => {
      /** @type {HTMLScriptElement} */ (e.target).remove();
      cantLoad();
    },
    { once: true },
  );
}

/** The form: message, optional email, a hidden honeypot, the spam check */
const feedbackForm = () => `
      <textarea id="feedback-message" rows="8" maxlength="${MAX_LENGTH}"
        placeholder="What's wrong, missing, or good?"
        class="w-full p-3 rounded-lg bg-wh-surface border border-wh-border text-wh-text placeholder:text-wh-muted focus:outline-none focus:border-wh-accent"></textarea>
      <p id="feedback-count" class="text-xs text-wh-muted text-right">0 / ${MAX_LENGTH}</p>

      <label for="feedback-email" class="block text-sm text-wh-muted">Your email (optional, if you'd like a reply)</label>
      <input id="feedback-email" type="email" autocomplete="email"
        class="w-full p-3 rounded-lg bg-wh-surface border border-wh-border text-wh-text focus:outline-none focus:border-wh-accent">

      <div hidden>
        <label for="feedback-website">Website</label>
        <input id="feedback-website" type="text" tabindex="-1" autocomplete="off">
      </div>

      <div id="turnstile-box"></div>

      <button id="feedback-send" class="w-full py-3 rounded-lg bg-wh-accent text-wh-bg font-bold disabled:opacity-50">Send</button>
      <p id="feedback-status" role="status" class="text-sm text-wh-text min-h-5"></p>
      <p class="text-xs text-wh-muted">Text only: no links.</p>
      <p class="text-xs text-wh-muted">Sent to the developer by email. Checked for spam by Cloudflare, not stored.</p>
`;

/**
 * Sends the feedback
 * @param {Record<string, unknown>} body
 * @returns {Promise<{ sent: boolean, reply: string }>}
 */
async function postFeedback(body) {
  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    /** @type {{ ok?: boolean, sent?: boolean, preview?: boolean, error?: string }} */
    const result = await res.json().catch(() => ({}));
    if (res.ok && result.ok)
      return {
        sent: true,
        reply: result.preview ? "Preview: not sent." : "Thanks, sent.",
      };
    return {
      sent: false,
      reply: result.error ?? "Couldn't send: please try again.",
    };
  } catch {
    return {
      sent: false,
      reply: "Couldn't send: check your connection and try again.",
    };
  }
}

/** Keeps Send's label in step with the connection; one at a time */
/** @type {(() => void) | null} */
let connectionListener = null;

export function renderFeedbackScreen() {
  renderScreen(() => {
    getApp().innerHTML = `
      ${screenFrame({
        header: backHeader("Send feedback"),
        main: feedbackForm(),
        mainClass: "flex-1 p-4 max-w-2xl mx-auto w-full space-y-3",
        mainAttrs: "data-no-feedback-link",
      })}
    `;

    const openedAt = performance.now();
    const box = /** @type {HTMLTextAreaElement} */ (byId("feedback-message"));
    const emailInput = /** @type {HTMLInputElement} */ (byId("feedback-email"));
    const honeypot = /** @type {HTMLInputElement} */ (byId("feedback-website"));
    const send = /** @type {HTMLButtonElement} */ (byId("feedback-send"));
    const status = byId("feedback-status");
    let sending = false;

    const showConnection = () => {
      if (!document.body.contains(send)) return;
      // back online after Turnstile couldn't load: try it again
      if (navigator.onLine && !widgetId) showTurnstile();
      send.disabled = sending || !navigator.onLine;
      send.textContent = navigator.onLine ? "Send" : "You're offline";
    };
    if (connectionListener) {
      window.removeEventListener("online", connectionListener);
      window.removeEventListener("offline", connectionListener);
    }
    connectionListener = showConnection;
    widgetId = null; // a new screen: its widget is drawn below
    window.addEventListener("online", showConnection);
    window.addEventListener("offline", showConnection);
    showConnection();

    box.addEventListener("input", () => {
      byId("feedback-count").textContent =
        `${box.value.length} / ${MAX_LENGTH}`;
    });

    /** A used-up token can't be sent again: get a fresh one */
    const freshToken = () => {
      if (widgetId) turnstile()?.reset(widgetId);
    };

    send.addEventListener("click", async () => {
      if (sending) return;
      const message = box.value;
      const email = emailInput.value;
      const reason = checkFeedback({ message, email });
      if (reason) {
        status.textContent = reason;
        return;
      }
      const token = widgetId ? turnstile()?.getResponse(widgetId) : undefined;
      if (!token) {
        status.textContent = failed
          ? CANT_LOAD
          : "One moment: the spam check is still loading.";
        return;
      }
      sending = true;
      showConnection();
      status.textContent = "Sending…";
      try {
        const result = await postFeedback({
          message,
          email,
          version,
          turnstileToken: token,
          website: honeypot.value,
          elapsedMs: Math.round(performance.now() - openedAt),
        });
        status.textContent = result.reply;
        if (result.sent) {
          box.value = "";
          box.dispatchEvent(new Event("input"));
        }
      } finally {
        sending = false;
        freshToken();
        showConnection();
      }
    });

    byId("back-btn").addEventListener("click", () => {
      if (history.length > 1) history.back();
      else navigate("/");
    });
  });
}
