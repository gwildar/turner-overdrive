/**
 * An undead army once whoever animates it is slain (The Death of a General,
 * The Hierophant): its undead lose Regeneration and test Leadership each turn
 */
import { hasRule } from "../../utils/rules.js";
import { casualtiesOf } from "./casualties.js";
import { hasRuleWith, rulesOf } from "./characters.js";

/**
 * Whoever animated the army, now slain, by which rule; null while they live
 * (or it has none). Several may tie for it: `sure` once all are slain
 * @param {import("../../types").Army} army - with its destroyed units
 * @param {import("../../state.js").GameState} game
 */
export function animusLost(army, game) {
  const all = army.units.flatMap((unit) => {
    const rule = rulesOf(unit).find((r) => r.animates);
    return rule ? [{ unit, rule }] : [];
  });
  const slain = all.filter(
    ({ unit }) => casualtiesOf(unit, {}, game).destroyed,
  );
  if (!slain.length) return null;
  return {
    rule: slain[0].rule,
    slain: slain.map(({ unit }) => unit),
    sure: slain.length === all.length,
  };
}

/**
 * Whether a model is undead that rule animates (not one with Dark Vitality)
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").ResolvedRule} rule
 */
export const animatedBy = (unit, rule) =>
  Boolean(rule.animates && hasRule(unit, rule.animates.units)) &&
  !hasRuleWith(unit, "ownAnimus");

/**
 * A unit's Regeneration now: none once its army's animator is slain
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {string | null}
 */
export function regenNow(unit, army, game) {
  if (!unit.regen) return null;
  const lost = animusLost(army, game);
  return lost?.sure && animatedBy(unit, lost.rule) ? null : unit.regen;
}
