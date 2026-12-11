import { defined } from "./typed.js";
import { describe, it, expect, vi } from "vitest";

vi.mock("virtual:pwa-register", () => ({ registerSW: vi.fn() }));
const { isMidGamePath } = await import("../pwa.js");

describe("automatic updates wait until you're not mid-game", () => {
  it.each(["/game/2/combat/choose-fight", "/opponent/3/shooting", "/feedback"])(
    "%s is mid-game (or mid-message)",
    (path) => expect(isMidGamePath(path)).toBe(true),
  );

  it.each(["/", "/about", "/scenario", "/deployment", "/game-over"])(
    "%s is safe to update on",
    (path) => expect(isMidGamePath(path)).toBe(false),
  );
});

describe("checking for a new version", () => {
  it("checks when the app comes back to the front", async () => {
    const { registerSW } = await import("virtual:pwa-register");
    const { setupAutoUpdate } = await import("../pwa.js");
    setupAutoUpdate();
    const { onRegisteredSW } = defined(
      defined(vi.mocked(registerSW).mock.calls.at(-1))[0],
    );
    const update = vi.fn().mockResolvedValue(undefined);
    defined(onRegisteredSW)("/sw.js", /** @type {any} */ ({ update }));
    Object.defineProperty(document, "visibilityState", {
      value: "visible",
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(update).toHaveBeenCalledTimes(1);
  });
});

describe("applying a new version", () => {
  it("reloads anyway if the new version hasn't taken over in a few seconds", async () => {
    // Chrome can stall the switch when a request reaches the old service
    // worker just as it stops (the start screen's icon), until a reload
    vi.useFakeTimers();
    const { registerSW } = await import("virtual:pwa-register");
    const updateSW = vi.fn();
    vi.mocked(registerSW).mockReturnValue(updateSW);
    const { setupAutoUpdate, page, RELOAD_FALLBACK_MS } =
      await import("../pwa.js");
    const reload = vi.spyOn(page, "reload").mockImplementation(() => {});
    window.history.replaceState(null, "", "/");
    setupAutoUpdate();
    const { onNeedRefresh } = defined(
      defined(vi.mocked(registerSW).mock.calls.at(-1))[0],
    );
    defined(onNeedRefresh)();
    expect(updateSW).toHaveBeenCalledWith(true);
    expect(reload).not.toHaveBeenCalled();
    vi.advanceTimersByTime(RELOAD_FALLBACK_MS);
    expect(reload).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("doesn't apply mid-game", async () => {
    const { registerSW } = await import("virtual:pwa-register");
    const updateSW = vi.fn();
    vi.mocked(registerSW).mockReturnValue(updateSW);
    const { setupAutoUpdate } = await import("../pwa.js");
    window.history.replaceState(null, "", "/game/1/combat/choose-fight");
    setupAutoUpdate();
    const { onNeedRefresh } = defined(
      defined(vi.mocked(registerSW).mock.calls.at(-1))[0],
    );
    defined(onNeedRefresh)();
    expect(updateSW).not.toHaveBeenCalled();
    window.history.replaceState(null, "", "/");
  });
});
