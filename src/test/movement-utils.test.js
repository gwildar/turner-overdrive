import { describe, it, expect } from "vitest";
import { partial } from "./typed.js";
import {
  extractFlyMovement,
  baseMovement,
} from "../movement/rules/movement.js";

describe("extractFlyMovement", () => {
  it("returns fly value from Fly (N) special rule", () => {
    const unit = partial({ specialRules: [{ displayName: "Fly (9)" }] });
    expect(extractFlyMovement(unit)).toBe(9);
  });

  it("returns null when no fly at all", () => {
    const unit = partial({ specialRules: [] });
    expect(extractFlyMovement(unit)).toBeNull();
  });

  it("a mounted model flies at its mount's Fly (N), not its own", () => {
    const unit = partial({
      specialRules: [{ displayName: "Fly (9)" }],
      mount: { rules: ["Fly (10)"] },
    });
    expect(extractFlyMovement(unit)).toBe(10);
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
