import { showErrorOverlay } from "../error-overlay.js";
import { byId } from "../dom.js";
import { navigate } from "../navigate.js";

/** The element every screen is drawn in */
export function getApp() {
  return byId("app");
}

/**
 * Wraps a screen render+bind function in a try/catch so that any throw
 * (including errors in the bind phase after innerHTML is already set)
 * shows the error overlay rather than leaving the UI in a broken state.
 * @param {() => void} fn
 */
export function renderScreen(fn) {
  try {
    fn();
    addFeedbackLink();
  } catch (err) {
    showErrorOverlay(err);
  }
}

export const ISSUES_URL = "https://github.com/gwildar/turner-overdrive/issues";

/**
 * Make a link to one of the app's screens open it in the app (no page load)
 * @param {Element | null} a
 */
export function inAppLink(a) {
  a?.addEventListener("click", (e) => {
    e.preventDefault();
    navigate(/** @type {HTMLAnchorElement} */ (a).getAttribute("href") ?? "/");
  });
}

/**
 * A "Send feedback" link at the foot of every screen: after its main
 * content, above any Back / Next bar. Not on a screen that already links
 * to it (About), nor on the feedback screen itself (data-no-feedback-link).
 */
function addFeedbackLink() {
  const app = getApp();
  const main = app?.querySelector("main");
  if (
    !main ||
    app.querySelector('a[href="/feedback"], [data-no-feedback-link]')
  )
    return;
  const p = document.createElement("p");
  p.id = "feedback-link";
  p.className = "py-3 text-center";
  p.innerHTML = `<a href="/feedback"
    class="text-xs text-wh-accent hover:underline">Send feedback &rarr;</a>`;
  main.after(p);
  inAppLink(p.querySelector("a"));
}
