import { defined } from "./typed.js";
import { describe, it, expect, vi } from "vitest";

vi.mock("virtual:pwa-register", () => ({ registerSW: vi.fn() }));
const { isMidGamePath } = await import("../pwa.js");

describe("automatic updates wait until you're not mid-game", () => {
  it.each(["/game/2/combat/choose-fight", "/opponent/3/shooting"])(
    "%s is mid-game",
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
