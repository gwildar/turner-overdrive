import { describe, it, expect, beforeEach, vi } from "vitest";

// A fresh router (module state) for each test
let router, navigate, calls;
beforeEach(async () => {
  vi.resetModules();
  window.history.replaceState(null, "", "/");
  ({ router, navigate } = await import("../navigate.js"));
  // each test's routes log to their own list (earlier tests' routers still
  // listen for back/forward)
  const log = [];
  calls = log;
  router
    .on("/", () => log.push("home"))
    .on("/about", () => log.push("about"))
    .on("/game/:round/:phase/:subphase", ({ data }) =>
      log.push(`game ${data.round} ${data.phase} ${data.subphase}`),
    )
    .on("/guarded", () => navigate("/"))
    .notFound(() => log.push("not found"));
});

describe("router", () => {
  it("shows the screen for the current URL", () => {
    window.history.replaceState(null, "", "/game/2/combat/choose-fight");
    router.resolve();
    expect(calls).toEqual(["game 2 combat choose-fight"]);
  });

  it("navigates: adds a history entry and shows the screen", () => {
    router.resolve();
    navigate("/about");
    expect(window.location.pathname).toBe("/about");
    expect(calls).toEqual(["home", "about"]);
  });

  it("does nothing when going to the screen already showing", () => {
    router.resolve();
    const length = window.history.length;
    navigate("/");
    expect(calls).toEqual(["home"]);
    expect(window.history.length).toBe(length);
  });

  it("ignores a trailing slash", () => {
    window.history.replaceState(null, "", "/about/");
    router.resolve();
    expect(calls).toEqual(["about"]);
  });

  it("falls back to not found", () => {
    window.history.replaceState(null, "", "/nowhere");
    router.resolve();
    expect(calls).toEqual(["not found"]);
  });

  it("follows a redirect from inside a route", () => {
    navigate("/guarded");
    expect(window.location.pathname).toBe("/");
    expect(calls).toEqual(["home"]);
  });

  it("shows the right screen on back/forward", () => {
    router.resolve();
    navigate("/about");
    window.history.replaceState(null, "", "/"); // as the browser does on Back
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(calls).toEqual(["home", "about", "home"]);
  });
});
