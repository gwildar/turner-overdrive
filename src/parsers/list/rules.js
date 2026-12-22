/**
 * Reading a list's unit, its special rules: the list's, the rules version's,
 * and what items and rules grant or take away
 */

import { normaliseRuleName } from "../../utils/rules.js";
import { itemTypeEntry } from "../../data/item-types.js";
import {
  RANGED_WEAPONS,
  COMBAT_WEAPONS,
  getWeapon,
} from "../../data/weapons.js";
import { resolveSpecialRules, CORE_RULESET, resolveStats } from "../resolve.js";
import { findRule, SPECIAL_RULES } from "../../data/special-rules.js";

/**
 * Some lists put a unit's kit among its special rules ("Shields",
 * "Shortbows", "Asrai longbow"), or a Wizard's level and lore: a name that
 * isn't a known rule but is one of those isn't a rule
 * @param {string} name
 */
export function isNotARule(name) {
  const key = normaliseRuleName(name ?? "").toLowerCase();
  if (!key) return false;
  // a Wizard's level and lore come through as options, not rules
  if (/^(level \d+( \(or \d+\))? )?wizard( level \d+)?$|^lore of /.test(key))
    return true;
  // army-list notes, not rules ("AP -1", "D3 Warpstone Tokens", "Character
  // Mount", "Selecting Weapon Teams", an "… Misfire Table")
  if (
    /^ap -?\d|^d\d+ |misfire table$|^character mount$|^selecting weapon teams$/.test(
      key,
    )
  )
    return true;
  if (
    /^(shields?|light armour|heavy armour|full plate armour|barding)$/.test(key)
  )
    return true;
  // an Old World Builder option group's name, not a rule ("Ranged weapon",
  // "Chaotic Cult", "Formation", a troop type upgrade)
  if (
    /^(ranged weapon|chaotic cult|formation|heavy infantry|regular infantry)$/.test(
      key,
    )
  )
    return true;
  return Boolean(
    getWeapon(RANGED_WEAPONS, key) || getWeapon(COMBAT_WEAPONS, key),
  );
}

/**
 * Whether an item chosen in a list is also a rule of its name: its type
 * says so, or the type is unknown (a Gift of Khaine)
 * @param {string | null | undefined} type
 */
function readAsRule(type) {
  const entry = itemTypeEntry(type);
  return !entry || Boolean(entry.readAsRule);
}

/** @param {unknown} n - a rule's name, as names are compared */
const ruleBase = (n) => normaliseRuleName(String(n ?? "")).toLowerCase();

/**
 * The core rules a rules version's unit doesn't have (a v1.5.2.2
 * Bloodwrack Medusa has no Frenzy), by ruleBase
 * @param {import("../../types").ListUnit} unit
 * @param {string[]} versionRules - the version's unit's rules
 * @returns {Set<string>}
 */
function droppedByVersion(unit, versionRules) {
  const coreRules = resolveStats(unit.id, unit.name, CORE_RULESET)?.[0]?.rules;
  if (!coreRules) return new Set();
  const kept = new Set(versionRules.map(ruleBase));
  return new Set(coreRules.map(ruleBase).filter((r) => !kept.has(r)));
}

/**
 * @param {import("../../types").ResolvedRule} a
 * @param {import("../../types").ResolvedRule} b
 */
const sameName = (a, b) =>
  a.displayName?.toLowerCase() === b.displayName?.toLowerCase();

/**
 * Adds a named rule, unless the unit has it (by id, or by name)
 * @param {import("../../types").ResolvedRule[]} rules - changed in place
 * @param {string} name
 * @param {{ ruleset: import("../resolve.js").Ruleset, needName?: boolean }} opts
 *   - needName: only a rule with a name of its own matches by name
 */
function addNamed(rules, name, { ruleset, needName = false }) {
  for (const r of resolveSpecialRules(name, ruleset))
    if (
      r.id &&
      !rules.some(
        (sr) =>
          sr.id === r.id || ((!needName || sr.displayName) && sameName(sr, r)),
      )
    )
      rules.push(r);
}

/**
 * Adds the rules something grants, unless the unit has one with that id or
 * name (one "Hatred", whatever its brackets say)
 * @param {import("../../types").ResolvedRule[]} rules - changed in place
 * @param {string[] | undefined} names
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function grantRules(rules, names = [], ruleset) {
  for (const name of names)
    for (const r of resolveSpecialRules(name, ruleset))
      if (
        !rules.some(
          (sr) =>
            (r.id && sr.id === r.id) ||
            ruleBase(sr.displayName) === ruleBase(r.displayName),
        )
      )
        rules.push(r);
}

/**
 * Kit with a rule of its name brings the rule, whether or not the list
 * names it: a Shugengan's Crown of Horns, a Bastiladon's Ark of Sotek
 * @param {import("../../types").ResolvedRule[]} rules - changed in place
 * @param {(string[] | undefined)[]} kits - the list's kit, and its
 *   profiles' (a Shugengan always has its Crown of Horns)
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function addKitRules(rules, kits, ruleset) {
  for (const name of new Set(kits.flatMap((kit) => kit ?? [])))
    addNamed(rules, name, { ruleset });
}

/**
 * Whether a rule's grant reaches this unit: a character, one with the
 * rule it names, or one of the units it names
 * @param {{ characters?: boolean, withRule?: string, units?: string[] }} to
 * @param {import("../../types").ResolvedRule[]} rules - the unit's
 * @param {any[]} stats - its profiles
 * @param {string} key - its unit key (Battle Builder's is often plural)
 */
function grantedTo(to, rules, stats, key) {
  if (to.characters && (stats[0]?.troopType ?? []).includes("Ch")) return true;
  if (
    (to.units ?? []).some(
      (id) => key === id || key === `${id}s` || key.replace(/s$/, "") === id,
    )
  )
    return true;
  return Boolean(to.withRule && rules.some((r) => r.id === to.withRule));
}

/**
 * Adds, in place, the rules items grant (Alter Kindred aspects) or say
 * their holder gains (Antlers of the Great Hunt: Move Through Cover), then
 * rules that grant rules (The Exile's Vow: Stubborn and Veteran), and the
 * rules those grant in turn (Sons of Ghorros: Armour Bane)
 * @param {import("../../types").ResolvedRule[]} rules - changed in place
 * @param {{ magicItems: any[], stats: any[], key: string, ruleset: import("../resolve.js").Ruleset }} unit
 *   - key: its unit key
 */
function grantedRules(rules, { magicItems, stats, key, ruleset }) {
  /** @param {string[]} [names] */
  const grant = (names) => grantRules(rules, names, ruleset);
  for (const item of magicItems) grant(item.grantsRules);
  for (const item of magicItems) grant(item.gainsRules);
  const grantAll = (/** @type {number} */ from) => {
    for (let i = from; i < rules.length; i++) grant(rules[i].grantsRules);
  };
  grantAll(0);
  const before = rules.length;
  for (const rule of rules.slice(0, before))
    for (const to of rule.grantsRulesTo ?? [])
      if (grantedTo(to, rules, stats, key)) grant(to.rules);
  grantAll(before);
}

/**
 * The rules the list's text names, less the names that aren't rules: kit,
 * and an option that is an item the unit has (an Infamous Origin)
 * @param {string} rulesText
 * @param {{ name: string }[]} magicItems
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function listedRules(rulesText, magicItems, ruleset) {
  const itemNames = new Set(magicItems.map((i) => ruleBase(i.name)));
  return resolveSpecialRules(rulesText, ruleset).filter(
    (r) =>
      r.id ||
      (!isNotARule(r.displayName) && !itemNames.has(ruleBase(r.displayName))),
  );
}

/**
 * The unit's special rules: its list's text, then what the rules version,
 * its gifts, its items and its rules add, less what items take away
 * @param {{ unit: import("../../types").ListUnit, rulesText: string, stats: any[], magicItems: any[], ruleset: import("../resolve.js").Ruleset }} args
 */
export function specialRulesOf({
  unit,
  rulesText,
  stats,
  magicItems,
  ruleset,
}) {
  let rules = listedRules(rulesText, magicItems, ruleset);
  /** @param {string[]} [names] */
  const grant = (names) => grantRules(rules, names, ruleset);

  // The rules version's own unit: rules its draft adds (a Renegade War
  // Hydra's "If One Head is Severed"), and drops those it takes away (the
  // list's text was written for the core rules: a v1.5.2.2 Bloodwrack
  // Medusa has no Frenzy)
  const versionRules =
    Object.keys(ruleset.units).length > 0 ? stats[0]?.rules : null;
  if (versionRules && ruleset !== CORE_RULESET) {
    const dropped = droppedByVersion(unit, versionRules);
    if (dropped.size)
      rules = rules.filter((r) => !dropped.has(ruleBase(r.displayName)));
  }
  for (const name of versionRules ?? [])
    addNamed(rules, name, { ruleset, needName: true });

  // Gifts and the like chosen as items are rules (Rune of Khaine)
  for (const item of unit.items)
    if (!item.holder && readAsRule(item.type))
      addNamed(rules, item.name, { ruleset });

  addKitRules(
    rules,
    [unit.equipment, ...stats.map((s) => s.equipment)],
    ruleset,
  );

  grantedRules(rules, {
    magicItems,
    stats,
    key: unit.id.split(".")[0],
    ruleset,
  });

  // Rules its kind of model always has (each Champion of Ruin rolls for
  // Chaos Rewards), with the rolls its list bought
  const key = unit.id.split(".")[0];
  for (const rule of SPECIAL_RULES)
    if (rule.rewards?.units.includes(key)) grant([rule.id]);
  rules = rules.map((r) => {
    const count = r.rewards
      ? unit.counted?.find((c) => c.name === r.rewards?.bought)?.count
      : undefined;
    return count ? { ...r, count } : r;
  });

  // Rules items take away (Da Thinkin' Orc's 'At: no Impetuous), and
  // rules another of its rules replaces (The Exile's Vow: the Knight's Vow)
  const removed = new Set([
    ...magicItems.flatMap((item) => item.removesRules || []),
    ...rules.flatMap((r) => findRule(r.id ?? "")?.joinRules?.replaces ?? []),
  ]);
  return removed.size ? rules.filter((r) => !removed.has(r.id)) : rules;
}

/**
 * Give a "Rule (X)" its unit's value, in place
 * @param {import("../../types").ResolvedRule[]} rules
 * @param {string} name
 * @param {string | null} value
 */
export function withValue(rules, name, value) {
  if (!value) return;
  rules.forEach((r, i) => {
    const m = r.displayName?.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (m && m[1] === name && m[2] !== String(value))
      rules[i] = { ...r, displayName: `${name} (${value})` };
  });
}

/**
 * A unit's profiles with its rules' characteristic changes (Celestial
 * Dragon Guard: +1 WS and Ld, to a maximum of 10); not a mount's line
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {import("../../types").ResolvedRule[]} rules
 */
export function withStatMods(stats, rules) {
  const data = rules.map((r) =>
    findRule(normaliseRuleName(r.displayName ?? "")),
  );
  const mods = data.flatMap((d) => Object.entries(d?.statMods ?? {}));
  const sets = data.flatMap((d) => Object.entries(d?.statSets ?? {}));
  if (mods.length === 0 && sets.length === 0) return stats;
  return stats.map((line) => {
    if (line.Ld === "-") return line;
    const out = /** @type {any} */ ({ ...line });
    for (const [stat, to] of sets) out[stat] = `${to}`;
    for (const [stat, by] of mods) {
      const n = parseInt(out[stat], 10);
      if (!Number.isNaN(n)) out[stat] = `${Math.max(1, Math.min(10, n + by))}`;
    }
    return out;
  });
}
