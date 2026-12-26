/**
 * Reading a list's unit, its special rules: its data's, the options its
 * list chose, and what items and rules grant or take away
 */

import { normaliseRuleName, ruleKey } from "../../utils/rules.js";
import { isUnit } from "../../utils/unit-key.js";
import { itemTypeEntry } from "../../data/item-types.js";
import {
  RANGED_WEAPONS,
  COMBAT_WEAPONS,
  getWeapon,
} from "../../data/weapons.js";
import { resolveSpecialRules } from "../resolve.js";
import { findRule, SPECIAL_RULES } from "../../data/special-rules.js";

/**
 * Some lists put a unit's kit among its special rules ("Shields",
 * "Shortbows", "Asrai longbow"), or a Wizard's level and lore: a name that
 * isn't a known rule but is one of those isn't a rule
 * @param {string} name
 */
export function isNotARule(name) {
  const key = ruleKey(name);
  if (!key) return false;
  // a list's choice of none ("No daemonic alignment")
  if (/^no /.test(key)) return true;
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

/**
 * A profile's name as a rule names it: "Orion, the King in the Woods" is
 * Orion
 * @param {string} name
 */
const profileLabel = (name) => name.split(",")[0].trim();

/**
 * Each rule the unit's profiles have, with the profiles that have it when
 * not all do (a Master Moulder's Verminous Valour)
 * @param {any[]} stats - the unit's profiles
 * @returns {{ name: string, profiles?: string[] }[]}
 */
function profileRules(stats) {
  // (a detachment's models have its own rules)
  const lines = stats.filter((s) => s.rules && !s.detachment);
  const all = new Set(lines.map((l) => profileLabel(l.Name)));
  /** @type {Map<string, { name: string, profiles: string[] }>} */
  const byBase = new Map();
  for (const line of lines)
    for (const name of line.rules) {
      const key = ruleKey(name);
      if (!byBase.has(key)) byBase.set(key, { name, profiles: [] });
      const { profiles } = /** @type {{ profiles: string[] }} */ (
        byBase.get(key)
      );
      const label = profileLabel(line.Name);
      if (!profiles.includes(label)) profiles.push(label);
    }
  return [...byBase.values()].map((r) =>
    r.profiles.length === all.size ? { name: r.name } : r,
  );
}

/**
 * The unit's rules that only some of its profiles have, named so: the
 * data's rule, with those profiles, in place of the list's text for it
 * ("Verminous Valour (Master Moulder only)", which names no rule)
 * @param {import("../../types").ResolvedRule[]} rules
 * @param {any[]} stats - the unit's profiles
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function withProfiles(rules, stats, ruleset) {
  let out = rules;
  for (const { name, profiles } of profileRules(stats)) {
    if (!profiles) continue;
    const key = ruleKey(name);
    const data = resolveSpecialRules(name, ruleset)[0];
    const mine = (/** @type {import("../../types").ResolvedRule} */ r) =>
      (data?.id && r.id === data.id) || ruleKey(r.displayName) === key;
    const at = out.findIndex(mine);
    if (at < 0) continue;
    const kept = out[at].id ? out[at] : data;
    out = out.filter((r, i) => i === at || !mine(r));
    out[at] = { ...kept, profiles };
  }
  return out;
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
            ruleKey(sr.displayName) === ruleKey(r.displayName),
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
 * @param {{ id: string }} unit
 */
function grantedTo(to, rules, stats, unit) {
  if (to.characters && (stats[0]?.troopType ?? []).includes("Ch")) return true;
  if ((to.units ?? []).some((id) => isUnit(unit, id))) return true;
  return Boolean(to.withRule && rules.some((r) => r.id === to.withRule));
}

/**
 * Adds, in place, the rules items grant (Alter Kindred aspects) or say
 * their holder gains (Antlers of the Great Hunt: Move Through Cover), then
 * rules that grant rules (The Exile's Vow: Stubborn and Veteran), and the
 * rules those grant in turn (Sons of Ghorros: Armour Bane)
 * @param {import("../../types").ResolvedRule[]} rules - changed in place
 * @param {{ unit: { id: string }, magicItems: any[], stats: any[], ruleset: import("../resolve.js").Ruleset }} read
 */
function grantedRules(rules, { unit, magicItems, stats, ruleset }) {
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
      if (grantedTo(to, rules, stats, unit)) grant(to.rules);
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
  const itemNames = new Set(magicItems.map((i) => ruleKey(i.name)));
  return resolveSpecialRules(rulesText, ruleset).filter(
    (r) =>
      r.id ||
      (!isNotARule(r.displayName) && !itemNames.has(ruleKey(r.displayName))),
  );
}

/**
 * The rules the list chose for the unit: its options, and those of its
 * listed rules and kit its data says it may choose (Old World Builder's
 * Knights of Morr name their order among their rules; an Iron Daemon's
 * Skullcracker is among its kit). One with a value comes before
 * the same rule without (Fly (9), not Fly)
 * @param {{ unit: import("../../types").ListUnit, chosenText: string, stats: any[], magicItems: any[], ruleset: import("../resolve.js").Ruleset }} args
 */
function chosenRules({ unit, chosenText, stats, magicItems, ruleset }) {
  const optional = new Set(
    stats.flatMap((s) => s.optionalRules ?? []).map(ruleKey),
  );
  const valued = (/** @type {import("../../types").ResolvedRule} */ r) =>
    Number(/\(/.test(r.displayName ?? ""));
  return [
    ...listedRules(chosenText, magicItems, ruleset),
    ...listedRules(
      [...unit.rules, ...unit.equipment].join(", "),
      magicItems,
      ruleset,
    ).filter((r) => optional.has(ruleKey(r.displayName))),
  ].sort((a, b) => valued(b) - valued(a));
}

/**
 * The rules the options a unit took replace, by id (its data's
 * optionReplaces)
 * @param {import("../../types").ResolvedRule[]} chosen
 * @param {any[]} stats - its profiles
 * @returns {string[]}
 */
function replacedByOptions(chosen, stats) {
  /** @type {Record<string, string[]>} */
  const replaces = {};
  for (const line of stats)
    for (const [name, ids] of Object.entries(line.optionReplaces ?? {}))
      replaces[ruleKey(name)] = ids;
  return chosen.flatMap((r) => replaces[ruleKey(r.displayName)] ?? []);
}

/**
 * The unit's special rules: its profiles' in the rules data, the options
 * its list chose, then what its gifts, its items and its rules add, less
 * what items take away
 * @param {{ unit: import("../../types").ListUnit, chosenText: string, stats: any[], magicItems: any[], mounted: boolean, ruleset: import("../resolve.js").Ruleset }} args
 *   - chosenText: the rules the list chose, as text
 */
export function specialRulesOf({
  unit,
  chosenText,
  stats,
  magicItems,
  mounted,
  ruleset,
}) {
  let rules = resolveSpecialRules(
    profileRules(stats)
      .map((r) => r.name)
      .join(", "),
    ruleset,
  );
  /** @param {string[]} [names] */
  const grant = (names) => grantRules(rules, names, ruleset);
  const chosen = chosenRules({ unit, chosenText, stats, magicItems, ruleset });
  grant(chosen.map((r) => r.displayName));

  rules = withProfiles(rules, stats, ruleset);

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
    unit,
    magicItems,
    stats,
    ruleset,
  });

  // Rules its kind of model always has (each Champion of Ruin rolls for
  // Chaos Rewards), with the rolls its list bought
  for (const rule of SPECIAL_RULES)
    if (rule.rewards?.units.some((id) => isUnit(unit, id))) grant([rule.id]);
  rules = rules.map((r) => {
    const count = r.rewards
      ? unit.counted?.find((c) => c.name === r.rewards?.bought)?.count
      : undefined;
    return count ? { ...r, count } : r;
  });

  // Rules items take away (Da Thinkin' Orc's 'At: no Impetuous), rules
  // another of its rules replaces (The Exile's Vow: the Knight's Vow), and
  // those an option it took replaces (a Marauders' Skirmishers: Close Order),
  // and those it has on foot only
  const removed = new Set([
    ...magicItems.flatMap((item) => item.removesRules || []),
    ...replacedByOptions(chosen, stats),
    ...(mounted ? (stats[0]?.lostWhenMounted ?? []) : []),
    ...rules.flatMap(
      (r) =>
        findRule(r.id ?? "", ruleset.rulesVersion)?.joinRules?.replaces ?? [],
    ),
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
 * @param {string | null} version - the army's rulesVersion
 */
export function withStatMods(stats, rules, version) {
  const data = rules
    .map((r) => findRule(normaliseRuleName(r.displayName ?? ""), version))
    .filter((d) => d?.statMods || d?.statSets);
  if (data.length === 0) return stats;
  // its models' lines, not a mount's (Ld "-") unless it says so; or the
  // lines it names
  const changes = (
    /** @type {import("../../data/types").UnitProfile} */ line,
  ) =>
    data.filter((d) =>
      d?.statModsOn
        ? d.statModsOn.includes(line.Name)
        : line.Ld !== "-" || d?.statModsOnMounts,
    );
  return stats.map((line) => {
    const own = changes(line);
    if (own.length === 0) return line;
    const out = /** @type {any} */ ({ ...line });
    for (const [stat, to] of own.flatMap((d) =>
      Object.entries(d?.statSets ?? {}),
    ))
      out[stat] = `${to}`;
    for (const [stat, by] of own.flatMap((d) =>
      Object.entries(d?.statMods ?? {}),
    )) {
      const n = parseInt(out[stat], 10);
      if (!Number.isNaN(n)) out[stat] = `${Math.max(1, Math.min(10, n + by))}`;
    }
    return out;
  });
}
