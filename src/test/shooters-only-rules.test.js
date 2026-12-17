import { describe, it, expect } from "vitest";
import { stepInfo } from "../core/rules/step-chips.js";
import { canShoot } from "../utils/rules.js";
import { loadArmy } from "./helpers.js";
import { currentGame } from "../state.js";

/**
 * Attack rules a melee unit can have (Poisoned Attacks on Doomfire
 * Warlocks) only matter at Shoot for a unit that can shoot
 * @param {import("../types").Army} army
 * @param {string} unitId
 */
const shootRules = (army, unitId) =>
  (stepInfo(army, "shoot", "shooting", currentGame()).get(unitId) ?? []).map(
    (c) => c.name,
  );

describe("shooters-only rules at Shoot", () => {
  const army = loadArmy("dark-elves");
  const warlocks = army.units.find((u) => u.name === "Doomfire Warlock");

  it("leaves Poisoned Attacks off a unit that can't shoot", () => {
    expect(warlocks).toBeDefined();
    expect(army.units.filter(canShoot)).not.toContain(warlocks);
    expect(
      shootRules(army, /** @type {any} */ (warlocks).id).filter((n) =>
        n.startsWith("Poisoned Attacks"),
      ),
    ).toEqual([]);
  });

  it("keeps it on a unit that shoots", () => {
    const shooter = army.units
      .filter(canShoot)
      .find((u) =>
        shootRules(army, u.id).some((n) => n.startsWith("Poisoned Attacks")),
      );
    expect(shooter).toBeDefined();
  });
});
