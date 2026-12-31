/**
 * Who animates an undead army: the General of a Vampire Counts army, a Tomb
 * Kings army's Hierophant. They get the rule that says so
 */
import { hasRule } from "../utils/rules.js";

/** @typedef {import("./derive.js").ReadUnit} ReadUnit */

/**
 * The units a rule makes its animator: whom the list names, else the
 * General, or the Wizard of the highest Level (each of them, when several
 * tie: the player says which before the game)
 * @param {NonNullable<import("../data/types").SpecialRule["animates"]>} animates
 * @param {ReadUnit[]} units
 * @param {import("../types").ListUnit[]} listed - the same units, as listed
 * @returns {ReadUnit[]}
 */
function animatorsOf({ by, withRule, named }, units, listed) {
  const chosen = units.filter((_, i) =>
    listed[i].command.some((c) => named && c.toLowerCase().includes(named)),
  );
  if (chosen.length) return chosen;
  if (by === "general") return units.filter((u) => u.isGeneral);
  const wizards = units.filter(
    (u) => u.isCaster && (!withRule || hasRule(u, withRule)),
  );
  const level = Math.max(...wizards.map((u) => u.wizardLevel ?? 0));
  return wizards.filter((u) => (u.wizardLevel ?? 0) === level);
}

/**
 * Gives whoever animates the army its rule
 * @param {ReadUnit[]} units - changed in place
 * @param {import("../types").ListUnit[]} listed - the same units, as listed
 * @param {import("./resolve.js").Ruleset} ruleset
 */
export function giveAnimator(units, listed, ruleset) {
  for (const rule of new Set(ruleset.ruleIndex.values())) {
    const { animates } = rule;
    if (!animates || !units.some((u) => hasRule(u, animates.units))) continue;
    for (const u of animatorsOf(animates, units, listed))
      if (!hasRule(u, rule.id)) u.specialRules.push(rule);
  }
}
