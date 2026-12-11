/**
 * Offline cache and automatic updates (vite-plugin-pwa, production only).
 *
 * The service worker precaches the build, so the app loads with no signal.
 * When a new version is deployed it downloads in the background and is
 * applied automatically — but never mid-game: on the setup and army screens
 * it's applied straight away (a reload); during a game it waits until you
 * leave the game screens, or the next launch.
 */
import { registerSW } from "virtual:pwa-register";
import { onNavigate } from "./navigate.js";

/**
 * How long the new version gets to take over before the page reloads
 * anyway. Chrome can stall the switch when a request (the start screen's
 * icon) reaches the old service worker just as it stops; a reload finishes
 * it.
 */
export const RELOAD_FALLBACK_MS = 3000;

/** The page, for the fallback reload (a seam for tests) */
export const page = { reload: () => window.location.reload() };

/** How often an open app checks for a new version */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/**
 * Whether a reload now would interrupt a game in progress.
 * @param {string} path - location.pathname
 */
export function isMidGamePath(path) {
  // the feedback screen too: a reload would lose a message being typed
  return /^\/(game|opponent)\//.test(path) || path === "/feedback";
}

export function setupAutoUpdate() {
  let updateReady = false;
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true;
      applyIfSafe();
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // offline, or iOS suspending the app (e.g. the share sheet): try again
      // next time
      const check = () => registration.update().catch(() => {});
      setInterval(check, CHECK_EVERY_MS);
      // a home-screen app on iOS is resumed, not relaunched, so it rarely
      // loads afresh: check whenever it comes back to the front
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    },
  });

  let applying = false;
  function applyIfSafe() {
    if (applying || !updateReady || isMidGamePath(window.location.pathname))
      return;
    applying = true;
    // activate the new version: it reloads the page when it takes over
    updateSW(true);
    setTimeout(() => page.reload(), RELOAD_FALLBACK_MS);
  }

  onNavigate(applyIfSafe);
}
