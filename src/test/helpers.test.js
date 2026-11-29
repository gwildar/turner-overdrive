import { describe, it, expect } from "vitest";
import { extractFlyMovement, baseMovement } from "../helpers.js";

describe("extractFlyMovement", () => {
  it("returns fly value from Fly (N) special rule", () => {
    const unit = { specialRules: [{ displayName: "Fly (9)" }] };
    expect(extractFlyMovement(unit, null)).toBe(9);
  });

  it("returns null when no fly at all", () => {
    const unit = { specialRules: [] };
    expect(extractFlyMovement(unit, null)).toBeNull();
  });

  it("prefers Fly (N) special rule over mount.f", () => {
    const unit = { specialRules: [{ displayName: "Fly (9)" }] };
    expect(extractFlyMovement(unit, { f: 12 })).toBe(9);
  });
});

describe("baseMovement", () => {
  it("uses the mount's Movement when mounted", () => {
    expect(
      baseMovement(
        /** @type {any} */ ({ mount: { m: 8 }, stats: [{ M: "4" }] }),
      ),
    ).toBe(8);
  });

  it("uses the unit's own M otherwise", () => {
    expect(baseMovement(/** @type {any} */ ({ stats: [{ M: "6" }] }))).toBe(6);
  });

  it("falls back to a mount line in the profiles (Blood Knights)", () => {
    expect(
      baseMovement(
        /** @type {any} */ ({
          stats: [
            { M: "-", Ld: "7" },
            { M: "8", Ld: "-" },
          ],
        }),
      ),
    ).toBe(8);
  });

  it("is null when unknown", () => {
    expect(baseMovement(/** @type {any} */ ({ stats: [] }))).toBeNull();
  });
});
