import { UNIT_STATS } from "../units.js";

/** @typedef {{ add?: string[], remove?: string[], replace?: Record<string, string>, optionalRules?: string[] }} RuleChanges */

/**
 * A unit as a rules version changes its rules: a version that changes only
 * a unit's rules names the changes, not a copy of the unit
 * @param {import("../types").UnitEntry | undefined} entry - the unit it changes
 * @param {RuleChanges} changes
 * @returns {import("../types").UnitEntry}
 */
export function withRuleChanges(
  entry,
  { add = [], remove = [], replace = {}, optionalRules },
) {
  /** @param {string[]} rules */
  const changed = (rules) => [
    ...rules.filter((r) => !remove.includes(r)).map((r) => replace[r] ?? r),
    ...add,
  ];
  /** @param {any} p */
  const withChanges = (p) => ({
    ...p,
    ...(p.rules ? { rules: changed(p.rules) } : {}),
    ...(optionalRules ? { optionalRules } : {}),
  });
  if (!entry) throw new Error("no unit to change");
  return Array.isArray(entry)
    ? entry.map(withChanges)
    : {
        ...entry,
        shared: withChanges(entry.shared),
        stats: entry.stats.map((/** @type {any} */ p) =>
          p.rules ? withChanges(p) : p,
        ),
      };
}

/**
 * A legacy unit as a rules version changes its rules
 * @param {string} key - the legacy unit's key ("hunter")
 * @param {RuleChanges} changes
 * @returns {import("../types").UnitEntry}
 */
export const legacyWith = (key, changes) =>
  withRuleChanges(/** @type {any} */ (UNIT_STATS)[key], changes);
