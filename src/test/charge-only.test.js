/** A model whose only weapons work on the charge keeps its hand weapon */
import { describe, it, expect } from "vitest";
import { resolveWeapons } from "../parsers/weapons.js";
import { COMBAT_WEAPONS } from "../data/weapons.js";

const names = (/** @type {string[]} */ kit) =>
  resolveWeapons(kit, []).map((w) => w.name);

describe("charge-only weapons", () => {
  it.each(["Lance", "Cavalry spear", "Cathayan lance"])(
    "a lone %s comes with a Hand Weapon",
    (weapon) => {
      expect(names([weapon])).toContain("Hand Weapon");
    },
  );

  it("chargeOnly is set exactly on the charge-turn weapons", () => {
    const set = Object.values(COMBAT_WEAPONS)
      .filter((w) => /** @type {any} */ (w).chargeOnly)
      .map((w) => w.name)
      .sort();
    expect(set).toEqual(
      ["Cathayan Lance", "Cavalry Spear", "Lance", "Throwing Spear"].sort(),
    );
  });
});
