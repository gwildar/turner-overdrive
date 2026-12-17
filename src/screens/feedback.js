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

/** The screen's own state: it lasts from one render to the next */
const ui = {
  /** The Turnstile widget on screen, once rendered */
  widgetId: /** @type {string | null} */ (null),
  /** Whether the check failed to load, until it's tried again */
  failed: false,
  /** Keeps Send's label in step with the connection; one at a time */
  connectionListener: /** @type {(() => void) | null} */ (null),
};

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

const CANT_LOAD =
  "The spam check couldn't load: check your connection or content blocker.";

/** Say why Send can't work yet, on the screen if it's still showing */
function cantLoad() {
  ui.failed = true;
  const status = document.getElementById("feedback-status");
  if (status) status.textContent = CANT_LOAD;
}

/** Draw the Turnstile widget, loading its script the first time */
function showTurnstile() {
  ui.widgetId = null;
  ui.failed = false;
  const draw = () => {
    if (!document.getElementById("turnstile-box")) return; // left already
    if (ui.widgetId) return; // drawn already
    ui.widgetId =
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

/**
 * The form's fields, and whether it's sending
 * @typedef {{ box: HTMLTextAreaElement, email: HTMLInputElement,
 *   honeypot: HTMLInputElement, send: HTMLButtonElement, status: HTMLElement,
 *   openedAt: number, sending: boolean }} FeedbackForm
 */

/** @returns {FeedbackForm} */
const feedbackFields = () => ({
  box: /** @type {HTMLTextAreaElement} */ (byId("feedback-message")),
  email: /** @type {HTMLInputElement} */ (byId("feedback-email")),
  honeypot: /** @type {HTMLInputElement} */ (byId("feedback-website")),
  send: /** @type {HTMLButtonElement} */ (byId("feedback-send")),
  status: byId("feedback-status"),
  openedAt: performance.now(),
  sending: false,
});

/**
 * Send's label follows the connection: one listener at a time, the last
 * screen's taken off
 * @param {() => void} showConnection
 */
function watchConnection(showConnection) {
  if (ui.connectionListener) {
    window.removeEventListener("online", ui.connectionListener);
    window.removeEventListener("offline", ui.connectionListener);
  }
  ui.connectionListener = showConnection;
  window.addEventListener("online", showConnection);
  window.addEventListener("offline", showConnection);
  showConnection();
}

/**
 * Send: checked, then posted with the spam check's token; a used-up token
 * can't be sent again, so a fresh one after
 * @param {FeedbackForm} form
 * @param {() => void} showConnection
 */
async function sendFeedback(form, showConnection) {
  if (form.sending) return;
  const message = form.box.value;
  const email = form.email.value;
  const reason = checkFeedback({ message, email });
  if (reason) {
    form.status.textContent = reason;
    return;
  }
  const token = ui.widgetId ? turnstile()?.getResponse(ui.widgetId) : undefined;
  if (!token) {
    form.status.textContent = ui.failed
      ? CANT_LOAD
      : "One moment: the spam check is still loading.";
    return;
  }
  form.sending = true;
  showConnection();
  form.status.textContent = "Sending…";
  try {
    const result = await postFeedback({
      message,
      email,
      version,
      turnstileToken: token,
      website: form.honeypot.value,
      elapsedMs: Math.round(performance.now() - form.openedAt),
    });
    form.status.textContent = result.reply;
    if (result.sent) {
      form.box.value = "";
      form.box.dispatchEvent(new Event("input"));
    }
  } finally {
    form.sending = false;
    if (ui.widgetId) turnstile()?.reset(ui.widgetId);
    showConnection();
  }
}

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

    const form = feedbackFields();
    const { box, send } = form;
    const showConnection = () => {
      if (!document.body.contains(send)) return;
      // back online after Turnstile couldn't load: try it again
      if (navigator.onLine && !ui.widgetId) showTurnstile();
      send.disabled = form.sending || !navigator.onLine;
      send.textContent = navigator.onLine ? "Send" : "You're offline";
    };
    ui.widgetId = null; // a new screen: its widget is drawn below
    watchConnection(showConnection);

    box.addEventListener("input", () => {
      byId("feedback-count").textContent =
        `${box.value.length} / ${MAX_LENGTH}`;
    });
    send.addEventListener("click", () => sendFeedback(form, showConnection));

    byId("back-btn").addEventListener("click", () => {
      if (history.length > 1) history.back();
      else navigate("/");
    });
  });
}
