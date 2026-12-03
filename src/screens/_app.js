import { showErrorOverlay } from "../error-overlay.js";
import { byId } from "../dom.js";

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
    addReportLink();
  } catch (err) {
    showErrorOverlay(err);
  }
}

export const ISSUES_URL = "https://github.com/gwildar/turner-overdrive/issues";

/**
 * A "Report an issue" link at the foot of every screen: after its main
 * content, above any Back / Next bar. Not on a screen that already links to
 * the issues (About's Feedback section).
 */
function addReportLink() {
  const app = getApp();
  const main = app?.querySelector("main");
  if (!main || app.querySelector(`a[href="${ISSUES_URL}"]`)) return;
  const p = document.createElement("p");
  p.id = "report-issue";
  p.className = "py-3 text-center";
  p.innerHTML = `<a href="${ISSUES_URL}" target="_blank" rel="noopener noreferrer"
    class="text-xs text-wh-accent hover:underline">Report an issue or missing rules &rarr;</a>`;
  main.after(p);
}
