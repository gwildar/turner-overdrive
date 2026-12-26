/**
 * What follows from a unit's profile, weapons, items, mount and rules: its
 * saves, Magic Resistance, Impact Hits, Unit Strength, and who fights and
 * with what. Worked out here alone, once its composition has changed its
 * rules, and again when something changes it for the game (a Chaos Reward,
 * a Darkforged weapon's roll)
 *
 * Its armour save, Stomp and Poisoned Attacks need its list's kit or the
 * rules version, so they're worked out only when it's read (list/saves.js):
 * no rule given later changes them (derive.test.js checks)
 */
import { computeWard, computeMR, computeRegen } from "./defences.js";
import { findRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";
import { present } from "../utils/present.js";
import { impactHitsOf } from "./mounts.js";
import { computeUnitStrength } from "./unit-strength.js";
import { fightersOf } from "./profiles.js";
import { combatKitOf } from "./combat-kit.js";

/**
 * A unit as its list gives it, before derive
 * @typedef {Omit<import("../types").Unit, "ward" | "regen" | "magicResistance" | "impactHits" | "unitStrength">} ReadUnit
 */

/**
 * Work out what a unit's combat card shows that never changes in a game:
 * who fights and with what, its fighting body, what it carries into combat
 * @param {import("../types").Unit} unit
 */
export function addCombatProfile(unit) {
  const profile = fightersOf(unit);
  if (profile) {
    unit.fighters = profile.fighters;
    unit.combatBody = profile.body;
  }
  unit.combatKit = combatKitOf(unit);
}

/**
 * Works out, in place, all that follows from what the unit is and has
 * @param {ReadUnit} read
 * @returns {import("../types").Unit}
 */
export function derive(read) {
  const { magicItems, specialRules, mount } = read;
  const unit = Object.assign(read, {
    ward: computeWard(magicItems, [
      ...specialRules,
      // a mount's that covers the whole model (Altar of Khaine)
      ...(mount?.rules ?? [])
        .map((name) => findRule(normaliseRuleName(name), read.rulesVersion))
        .filter((r) => r?.wardCoversRider)
        .filter(present),
    ]),
    regen: computeRegen(magicItems, specialRules),
    magicResistance: computeMR(magicItems, specialRules, mount),
    impactHits: impactHitsOf(read),
    unitStrength: computeUnitStrength(read),
  });
  addCombatProfile(unit);
  return unit;
}
