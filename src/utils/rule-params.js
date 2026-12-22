/**
 * A rule's parameter, read by what the rule's data says it means: "Magic
 * Resistance (-2)" is a Magic Resistance of -2 because the Magic
 * Resistance rule has `param: "mr"`. No rule is named here.
 */
import { findAnyRule } from "../data/special-rules.js";
import { normaliseRuleName } from "./rules.js";

/**
 * The bracketed numbers of the rules whose parameter is `param`
 * @param {(string | null | undefined)[]} names - rules as written,
 *   "Magic Resistance (-2)"
 * @param {NonNullable<import("../data/types").SpecialRule["param"]>} param
 * @returns {number[]}
 */
export function ruleParamValues(names, param) {
  return names.flatMap((name) => {
    if (!name || findAnyRule(normaliseRuleName(name))?.param !== param)
      return [];
    const n = /\(([-+]?\d+)\+?\)/.exec(name);
    return n ? [parseInt(n[1], 10)] : [];
  });
}
