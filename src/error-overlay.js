import { clearAll } from "./state.js";
import { find } from "./dom.js";

/**
 * Whether an uncaught error came from the app's own code, so is worth the
 * "Something went wrong" overlay. Errors from scripts the browser or an
 * extension runs on the page (iOS Safari's share sheet, content blockers)
 * arrive without an error object ("Script error."), from another file, or
 * with no stack in the app's files: those are only logged.
 * @param {unknown} error - the thrown value or rejection reason
 * @param {string} [filename] - the script an error event came from
 * @param {string} [origin] - the app's origin
 */
export function isAppError(error, filename, origin = window.location.origin) {
  if (!(error instanceof Error)) return false;
  if (filename && !filename.startsWith(origin)) return false;
  // no stack to go on (some engines): trust the filename check
  if (!error.stack) return Boolean(filename);
  return error.stack.includes(origin);
}

/**
 * A full-screen message for an error the app can't recover from, with a
 * button to clear the saved data and start again
 * @param {any} err - whatever was thrown (usually an Error)
 */
export function showErrorOverlay(err) {
  const existing = document.getElementById("error-overlay");
  if (existing) existing.remove();

  const message =
    err?.message || String(err) || "An unexpected error occurred.";

  const overlay = document.createElement("div");
  overlay.id = "error-overlay";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.85);display:flex;align-items:center;justify-content:center;padding:1rem;";

  overlay.innerHTML = `
    <div style="background:#1a1a1a;border:1px solid #444;border-radius:0.5rem;padding:1.5rem;max-width:28rem;width:100%;text-align:center;color:#e5e7eb;">
      <h2 style="font-size:1.125rem;font-weight:700;margin-bottom:0.75rem;color:#f87171;">Something went wrong</h2>
      <p id="error-message" style="font-size:0.875rem;color:#9ca3af;margin-bottom:1.25rem;word-break:break-word;"></p>
      <button data-action="restart" style="background:#7c3aed;color:#fff;border:none;border-radius:0.375rem;padding:0.5rem 1.25rem;font-size:0.875rem;cursor:pointer;">
        Clear data &amp; restart
      </button>
    </div>
  `;

  find(overlay, "#error-message").textContent = message;

  find(overlay, "[data-action='restart']").addEventListener("click", () => {
    clearAll();
    location.assign(import.meta.env.BASE_URL || "/");
  });

  document.body.appendChild(overlay);
}
