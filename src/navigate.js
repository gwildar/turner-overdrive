/**
 * Routing: plain paths (/game/1/combat/choose-fight) over the History API.
 * Cloudflare serves index.html for any path that isn't a file
 * (wrangler.jsonc: not_found_handling), so reloads and deep links work.
 *
 *   router
 *     .on("/", renderSetupScreen)
 *     .on("/game/:round/:phase/:subphase", ({ data }) => …)
 *     .notFound(() => …);
 *   router.resolve();          // show the screen for the current URL
 *   navigate("/game-over");    // go somewhere
 */

/** @typedef {(match: { data: Record<string, string> }) => void} RouteHandler */

/** @type {{ pattern: RegExp, names: string[], handler: RouteHandler }[]} */
const routes = [];
/** @type {RouteHandler | null} */
let notFoundHandler = null;
/** The path last shown: navigating to it again does nothing */
/** @type {string | null} */
let shownPath = null;

/**
 * "/game/:round" → a pattern matching "/game/2", capturing "round"
 * @param {string} path
 */
function compileRoute(path) {
  /** @type {string[]} */
  const names = [];
  const pattern = path.replace(/:(\w+)/g, (_, /** @type {string} */ name) => {
    names.push(name);
    return "([^/]+)";
  });
  return { pattern: new RegExp(`^${pattern}$`), names };
}

/**
 * A path without a trailing slash ("/about/" → "/about"; "/" stays)
 * @param {string} path
 */
const clean = (path) => path.replace(/\/+$/, "") || "/";

/**
 * Show the screen for a path, unless it's already showing
 * @param {string} path
 */
function show(path) {
  const target = clean(path);
  if (target === shownPath) return false;
  shownPath = target;
  for (const route of routes) {
    const match = target.match(route.pattern);
    if (!match) continue;
    const data = Object.fromEntries(
      route.names.map((name, i) => [name, decodeURIComponent(match[i + 1])]),
    );
    route.handler({ data });
    return true;
  }
  notFoundHandler?.({ data: {} });
  return true;
}

export const router = {
  /**
   * Add a route: a path, with ":name" for a part to capture.
   * @param {string} path
   * @param {RouteHandler} handler
   */
  on(path, handler) {
    routes.push({ ...compileRoute(path), handler });
    return router;
  },
  /**
   * What to show for a path no route matches.
   * @param {RouteHandler} handler
   */
  notFound(handler) {
    notFoundHandler = handler;
    return router;
  },
  /** Show the screen for the current URL (start-up, back/forward) */
  resolve() {
    return show(window.location.pathname);
  },
};

// Back/forward: show where the browser went
window.addEventListener("popstate", () => router.resolve());

/** @type {Set<() => void>} */
const navigationListeners = new Set();

/**
 * Go to a path: add it to the browser history and show its screen. Going
 * to the screen already showing does nothing.
 * @param {string} path
 */
export function navigate(path) {
  if (clean(path) !== shownPath) {
    window.history.pushState({}, "", clean(path));
    show(path);
  }
  for (const listener of navigationListeners) listener();
}

/** Draw the screen showing again: a tool over it changed the game */
export function refresh() {
  shownPath = null;
  router.resolve();
}

/**
 * Show a different path for the screen being drawn, in place of the one in
 * the address bar (no new history entry, nothing re-drawn): a step that
 * forwards to the next one
 * @param {string} path
 */
export function replacePath(path) {
  window.history.replaceState({}, "", clean(path));
  shownPath = clean(path);
}

/**
 * Call `listener` after every in-app navigation and back/forward.
 * @param {() => void} listener
 */
export function onNavigate(listener) {
  navigationListeners.add(listener);
  window.addEventListener("popstate", () => listener());
}
