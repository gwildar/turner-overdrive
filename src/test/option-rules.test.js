/**
 * Rules a unit's options give it: every rule the Battle Builder catalog
 * names for an option (an upgrade, a weapon, armour, a champion) is in the
 * data, on the unit (its rules or optionalRules), from a rule another
 * grants, from an army composition, or from an item or weapon of the
 * option's name. Mounts, lores and detachments are read elsewhere.
 */
import { describe, it, expect } from "vitest";
import catalog from "../data/battle-builder-catalog.json";
import { resolveStats, CORE_RULESET } from "../parsers/resolve.js";
import { findRule, SPECIAL_RULES } from "../data/special-rules.js";
import { isNotARule } from "../parsers/list/rules.js";
import { findMagicItem } from "../data/magic-items.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { getWeapon, COMBAT_WEAPONS, RANGED_WEAPONS } from "../data/weapons.js";
import { normaliseRuleName } from "../utils/rules.js";

/** @param {string} n - a rule's name, as compared: no brackets, no quotes */
const base = (n) =>
  normaliseRuleName(n)
    .toLowerCase()
    .replace(/\s*\(.*\)$/, "")
    .replace(/’/g, "'")
    .replace(/[“”"]/g, "")
    .trim();

/** @param {string} n */
const ruleOf = (n) =>
  findRule(normaliseRuleName(n)) ??
  findRule(normaliseRuleName(n).replace(/\s*\(.*\)$/, ""));

/**
 * A rule and every rule it grants, as names
 * @param {string} name
 * @param {Set<string>} [seen]
 * @returns {string[]}
 */
function withGrants(name, seen = new Set()) {
  const rule = ruleOf(name);
  if (!rule?.id || seen.has(rule.id)) return [name];
  seen.add(rule.id);
  const granted = [
    ...(rule.grantsRules ?? []),
    ...(rule.grantsRulesTo ?? []).flatMap((t) => t.rules),
  ];
  return [name, ...granted.flatMap((g) => withGrants(g, seen))];
}

/** @param {string} name - an item's or weapon's: the rules it brings */
function kitRules(name) {
  // "Wolf hammers & shields", "Hand weapons, Long spears": each part
  const parts = name.split(/,\s*|\s+&\s+|\s+\(/).map((p) => p.trim());
  if (parts.length > 1) return [name, ...parts.flatMap(kitRules)];
  const singular = name.replace(/s$/i, "");
  const item = findMagicItem(name);
  const weapon =
    getWeapon(COMBAT_WEAPONS, name.toLowerCase()) ??
    getWeapon(RANGED_WEAPONS, name.toLowerCase()) ??
    getWeapon(COMBAT_WEAPONS, singular.toLowerCase()) ??
    getWeapon(RANGED_WEAPONS, singular.toLowerCase());
  return [
    // a weapon is its own name's kit, not a rule (Wolf Hammer)
    ...(weapon ? [name, singular] : []),
    ...(item ? [name] : []),
    ...(item?.grantsRules ?? []),
    ...(item?.gainsRules ?? []),
    ...(weapon?.rules ?? []),
  ];
}

/** @param {string} unitKey - rules its kind of model always has (Chaos Rewards) */
const modelRules = (unitKey) =>
  SPECIAL_RULES.filter((rule) => rule.rewards?.units.includes(unitKey)).map(
    (rule) => rule.displayName ?? rule.id,
  );

/** @param {string} unitKey - the rules any army composition gives it */
function compositionRules(unitKey) {
  const keys = [unitKey, unitKey.replace(/s$/, ""), `${unitKey}s`];
  return Object.values(ARMY_COMPOSITIONS).flatMap((c) =>
    (c.rules ?? [])
      .filter((r) => r.rule && r.unitIds?.some((id) => keys.includes(id)))
      .map((r) => /** @type {string} */ (r.rule)),
  );
}

// Options whose rules are read another way, or aren't the unit's
const ELSEWHERE = new Set([
  // a model the option adds, with its own profile and rules (an Orc Bully
  // with a Goblin war machine, an Ungor Ravager with Primal Warhounds)
  "orc bully",
  "include ungor ravager (1 per 3 primal warhounds)",
  "foe-render (champion)",
  // the Ancient Stegadon's rule, read with the mount
  "engine of the gods",
]);

// Known gaps, each to be fixed on its own
const KNOWN = new Set([
  // the Centigors' upgrade shares its name with Ghorros Warhoof's
  // army-building rule, and its +1 WS and Ld reach Ghorros too
  'tow/beastmen-brayherds/centigor-herds: "Sons of Ghorros" gives Armour Bane (1)',
]);

/** @type {string[]} */
const gaps = [];
for (const [id, unit] of Object.entries(catalog.units)) {
  const key = /** @type {string} */ (id.split("/").pop());
  const stats = resolveStats(key, unit.n, CORE_RULESET);
  if (!stats.length) continue;
  const own = stats.flatMap((s) => [
    ...(s.rules ?? []),
    ...(s.optionalRules ?? []),
    // kit with a rule of its name (an Ark of Sotek)
    ...(s.equipment ?? []),
  ]);
  for (const group of Object.values(unit.g ?? {})) {
    if (["mount", "magic", "attachment"].includes(group.l)) continue;
    for (const option of Object.values(group.o ?? {})) {
      if (ELSEWHERE.has(option.n.toLowerCase())) continue;
      const names = /** @type {string[]} */ (option.r ?? []);
      const covered = new Set(
        [
          ...own,
          ...compositionRules(key),
          ...modelRules(key),
          ...kitRules(option.n),
          ...names.flatMap(kitRules),
        ]
          .flatMap((n) => withGrants(n))
          .map(base),
      );
      for (const rule of names) {
        const gap = `${id}: "${option.n}" gives ${rule}`;
        if (!covered.has(base(rule)) && !isNotARule(rule) && !KNOWN.has(gap))
          gaps.push(gap);
      }
    }
  }
}

describe("rules a unit's options give it", () => {
  it("are in the data", () => {
    expect(gaps).toEqual([]);
  });
});
