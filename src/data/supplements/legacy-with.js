import { UNIT_STATS } from "../units.js";

/** @typedef {Partial<import("../types").UnitProfile>} Fields */

/**
 * - fields: what's new on the unit, whatever the profile (its equipment)
 * - profiles: what's new on one of its profiles, by the profile's name
 * @typedef {{ add?: string[], remove?: string[], replace?: Record<string, string>, optionalRules?: string[], fields?: Fields, profiles?: Record<string, Fields> }} UnitChanges
 */

/**
 * A unit as a rules version changes it: the version names the changes, not
 * a copy of the unit
 * @param {import("../types").UnitEntry | undefined} entry - the unit it changes
 * @param {UnitChanges} changes
 * @returns {import("../types").UnitEntry}
 */
export function withRuleChanges(
  entry,
  {
    add = [],
    remove = [],
    replace = {},
    optionalRules,
    fields = {},
    profiles = {},
  },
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
    ...fields,
  });
  /** @param {any} p */
  const named = (p) => ({ ...p, ...profiles[p.Name] });
  if (!entry) throw new Error("no unit to change");
  return Array.isArray(entry)
    ? entry.map((p) => named(withChanges(p)))
    : {
        ...entry,
        shared: withChanges(entry.shared),
        stats: entry.stats.map((/** @type {any} */ p) =>
          named(p.rules ? withChanges(p) : p),
        ),
      };
}

/**
 * A legacy unit as a rules version changes it
 * @param {string} key - the legacy unit's key ("hunter")
 * @param {UnitChanges} changes
 * @returns {import("../types").UnitEntry}
 */
export const legacyWith = (key, changes) =>
  withRuleChanges(/** @type {any} */ (UNIT_STATS)[key], changes);
