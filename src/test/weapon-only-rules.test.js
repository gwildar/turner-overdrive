/**
 * A rule some of the unit's weapons have, not the unit: a Skink's
 * "Poisoned Attacks (javelins only)" poisons its javelins, not its hand
 * weapons. The rule's weaponRules give the javelins the rule.
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { resolveSpecialRules, getRuleset } from "../parsers/resolve.js";
import list from "./fixtures/lizardmen-core.owb.json";

const skinks = parseArmyList(structuredClone(list)).units.find((u) =>
  u.id.startsWith("skink-skirmishers"),
);

describe("Poisoned Attacks (javelins only)", () => {
  it("poisons the Skinks' javelins", () => {
    const javelin = skinks?.shootingWeapons.find((w) => w.name === "Javelin");
    expect(javelin?.rules).toContain("Poisoned Attacks");
  });

  it("not their attacks in combat", () => {
    expect(skinks?.poisonedAttacks).toBe(false);
  });

  it("the draft's javelins and shortbows: both", () => {
    const [rule] = resolveSpecialRules(
      "Poisoned Attacks (javelins and shortbows only)",
      getRuleset("lm-renegade", "v1.5.2.1"),
    );
    expect(rule.weaponRules).toEqual({
      Javelin: ["Poisoned Attacks"],
      Shortbow: ["Poisoned Attacks"],
    });
  });
});
