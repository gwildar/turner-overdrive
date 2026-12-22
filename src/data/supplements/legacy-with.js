import { UNIT_STATS } from "../units.js";

/**
 * A legacy unit as a rules version changes it: a draft that changes only
 * a unit's rules names the changes, not a copy of the unit
 * @param {string} key - the legacy unit's key ("hunter")
 * @param {{ add?: string[], remove?: string[], replace?: Record<string, string>, optionalRules?: string[] }} changes
 * @returns {import("../types").UnitEntry}
 */
export function legacyWith(
  key,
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
  const entry = /** @type {any} */ (UNIT_STATS)[key];
  if (!entry) throw new Error(`no legacy unit "${key}"`);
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
