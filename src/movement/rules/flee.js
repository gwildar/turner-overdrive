/**
 * Flee rolls (rulebook p. 132): a fleeing unit moves 2D6". Listed only for
 * units whose roll differs: Swiftstride (+D6 if it chooses, p. 178),
 * Resolute (-1, minimum 1) and re-rolls of natural 1s.
 */
import { hasRule } from "../../utils/rules.js";
import { hasRuleWith } from "../../core/rules/characters.js";

/**
 * How a unit's Flee roll differs from 2D6, or null if it doesn't
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} [joined] - characters with the unit
 * @returns {{ swiftstride: boolean, resolute: boolean, rerollOnes: boolean } | null}
 */
export function fleeRoll(unit, joined = []) {
  const everyone = [unit, ...joined];
  // only a unit that consists entirely of Swiftstride models
  const swiftstride = everyone.every((m) => hasRule(m, "swiftstride"));
  const resolute = hasRule(unit, "resolute");
  const rerollOnes =
    hasRuleWith(unit, "fleeRerollOnes") ||
    everyone.some((m) => (m.magicItems || []).some((i) => i?.fleeRerollOnes));
  if (!swiftstride && !resolute && !rerollOnes) return null;
  return { swiftstride, resolute, rerollOnes };
}
