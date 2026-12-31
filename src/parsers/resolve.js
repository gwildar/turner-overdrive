import { weaponTables } from "../data/version-weapons.js";
import { CORE_MAGIC_ITEMS } from "../data/magic-items.js";
import { CORE_RULES } from "../data/special-rules.js";
import {
  findSupplementVersion,
  rulesVersionOf,
  SUPPLEMENT_VERSIONS,
} from "../data/supplements/index.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { UNIT_STATS, UNIT_ALIASES } from "../data/units.js";
import { withoutArmyTag, withoutFootnote } from "../utils/kit.js";

// Index: lowercased id/alias → rule object. O(1) lookup in resolveSpecialRules.
/**
 * @param {import("../data/types").SpecialRule[]} rules - the core rules
 * @param {import("../data/types").SpecialRule[]} [versionRules] - a rules
 *   version's, lowest priority first
 */
function buildRuleIndex(rules, versionRules = []) {
  const map = new Map();
  for (const rule of rules) {
    map.set(rule.id.toLowerCase(), rule);
    if (rule.aliases) {
      for (const alias of rule.aliases) map.set(alias.toLowerCase(), rule);
    }
  }
  // a rules version's rule takes the place of the rule of its name (v1.5's
  // Murderous is Murderous in its armies)
  for (const rule of versionRules) {
    map.set(rule.displayName.toLowerCase(), rule);
    map.set(rule.id.toLowerCase(), rule);
    for (const alias of rule.aliases ?? []) map.set(alias.toLowerCase(), rule);
  }
  return map;
}

/**
 * An item's lookup key: lower case, no accents, no leading "The" (lists
 * write "The Axe of Abandon" and "Axe of Abandon" alike)
 * @param {string} name
 */
export const itemKey = (name) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^the\s+/, "");

/**
 * Add items to a name → item map, keeping the first item for each name.
 * Callers add higher-priority items first.
 * @param {Record<string, import("../data/types").MagicItem>} map
 * @param {import("../data/types").MagicItem[]} items
 */
function addItems(map, items) {
  for (const item of items) {
    for (const name of [item.name, ...(item.aliases ?? [])]) {
      const key = itemKey(name);
      if (!map[key]) map[key] = item;
    }
  }
  return map;
}

/**
 * The data an army's lookups use: the core rules, items, weapons and units,
 * with the chosen supplement version's layers over them. Standard armies
 * (and compositions without supplements) get the core data alone, so
 * supplement rules can never leak into them.
 *
 * @typedef {object} Ruleset
 * @property {string} composition - "" for the core ruleset
 * @property {string | null} version - supplement version id, null if none
 * @property {string | null} rulesVersion - the composition's version, as
 *   its units name it (findRule); null if none
 * @property {Map<string, any>} ruleIndex - lowercased id/alias → rule
 * @property {Record<string, any>} items - item key → magic item
 * @property {Record<string, any>} combatWeapons
 * @property {Record<string, any>} rangedWeapons
 * @property {Record<string, import("../data/types").UnitEntry>} [fallbackUnits] -
 *   every version's units of the composition (newest winning), for a unit
 *   the chosen version has no profile for
 * @property {Record<string, import("../data/types").UnitEntry>} units -
 *   supplement unit entries, checked before UNIT_STATS
 * @property {Record<string, string>} loreRemaps
 * @property {import("../data/types").CompositionRule[]} rules - the chosen
 *   version's own rules for the army's units
 */

/** @type {Map<string, Ruleset>} */
const rulesets = new Map();

/**
 * @param {string | null} [composition] - the army's armyComposition
 * @param {string | null} [versionId] - the chosen supplement version;
 *   unknown or missing means the composition's default
 * @returns {Ruleset}
 */
export function getRuleset(composition = "", versionId = null) {
  const comp = composition || "";
  const version = findSupplementVersion(comp, versionId);
  // Every army without a supplement version shares the core ruleset
  const cacheKey = version ? `${comp}|${version.id}` : "";
  const cached = rulesets.get(cacheKey);
  if (cached) return cached;

  const layers = version?.layers ?? []; // highest priority first
  const lowestFirst = [...layers].reverse();
  /** @type {Partial<import("../data/types").ArmyComposition>} */
  const compConfig = ARMY_COMPOSITIONS[comp] || {};

  const rulesVersion = rulesVersionOf(comp, version);
  const weapons = weaponTables(rulesVersion);

  /** @type {Ruleset} */
  const ruleset = {
    composition: version ? comp : "",
    version: version?.id ?? null,
    rulesVersion,
    // Later entries win, so supplement rules replace core rules of the same id
    ruleIndex: buildRuleIndex(
      CORE_RULES,
      lowestFirst.flatMap((l) => l.specialRules || []),
    ),
    items: addItems(
      addItems(
        {},
        layers.flatMap((l) => l.magicItems || []),
      ),
      CORE_MAGIC_ITEMS,
    ),
    combatWeapons: weapons.combat,
    rangedWeapons: weapons.ranged,
    units: Object.assign({}, ...lowestFirst.map((l) => l.units || {})),
    // every version's units, the newest winning: a profile for a unit the
    // chosen version doesn't have (v1.5 has no Skaven Dregs, the drafts do)
    fallbackUnits: Object.assign(
      {},
      ...(SUPPLEMENT_VERSIONS[comp] ?? []).flatMap((v) =>
        [...v.layers].reverse().map((l) => l.units || {}),
      ),
    ),
    loreRemaps: version?.loreRemaps ?? compConfig.loreRemaps ?? {},
    rules: version?.rules ?? [],
  };
  rulesets.set(cacheKey, ruleset);
  return ruleset;
}

/** Core data only: what every standard army uses. */
export const CORE_RULESET = getRuleset();

/**
 * @param {import("../data/types").UnitEntry} entry
 * @returns {import("../data/types").UnitProfile[]}
 */
export function resolveUnitEntry(entry) {
  return Array.isArray(entry)
    ? entry
    : entry.stats.map(
        // shared + per-line fields together form a full profile
        // (checked by "every unit profile is complete" in data-validity.test.js)
        (s) =>
          /** @type {import("../data/types").UnitProfile} */ ({
            ...entry.shared,
            ...s,
          }),
      );
}

/** A unit's entry in the data, and its key there; variant: the list's unit
 * is a version of it
 * @typedef {{ key: string, entry: import("../data/types").UnitEntry, variant?: true }} Found */

/**
 * The data for a unit in a list
 * @param {string | null | undefined} id
 * @param {string | null | undefined} name
 * @param {Ruleset} [ruleset]
 * @returns {Found | null}
 */
export function findUnitEntry(id, name, ruleset = CORE_RULESET) {
  const baseId = (id || "").split(".")[0];
  const slug = name?.replace(/[{}]/g, "").toLowerCase().replace(/\s+/g, "-");
  const keys = [
    baseId,
    baseId.replace(/s$/, ""),
    baseId + "s",
    slug,
    slug?.replace(/s$/, ""),
  ].flatMap((k) => k || []);
  // and the entries they're another name for ("vampire-lord-renegade" is the
  // Vampire Count): looked up like the rest, so a supplement version's own
  // entry ("vampire-count-renegade") wins over the core one
  keys.push(...keys.flatMap((k) => UNIT_ALIASES[k] ?? []));
  /** @param {string[]} among @param {Record<string, any> | null | undefined} units */
  const first = (among, units) => {
    const key = units && among.find((k) => units[k]);
    return key ? { key, entry: units[key] } : null;
  };
  // The supplement version's own unit entries come first ("war-hydra" →
  // "war-hydra-renegade"), then the core units.
  const own = keys.flatMap((k) => [k, k + "-renegade"]);
  const found = first(own, ruleset.units) ?? first(keys, UNIT_STATS);
  if (found) return found;
  // Army lists sometimes give a Renegade unit its own id
  // ("repeater-crossbowmen-renegade") with no profile of its own: use the
  // version's entry or the plain unit.
  // e.g. "war-hydra-special-renegade" / "War Hydra {renegade}" → "war-hydra"
  for (const k of keys) {
    if (!k.endsWith("-renegade")) continue;
    const plain = findUnitEntry(k.replace(/-renegade$/, ""), null, ruleset);
    if (plain) return plain;
  }
  // a unit the chosen version has no profile for: another version's
  const fallback = first(own, ruleset.fallbackUnits);
  if (fallback) return fallback;
  // a variant the list gives its own id: the unit it's a version of, by
  // the longest known start of its id ("empire-knights-morr", Empire
  // Knights of a Knightly Order → "empire-knights")
  const parts = baseId.split("-");
  for (let n = parts.length - 1; n >= 2; n--) {
    const key = parts.slice(0, n).join("-");
    const entry = ruleset.units[key] ?? UNIT_STATS[key];
    if (entry) return { key, entry, variant: true };
  }
  return null;
}

/**
 * @param {string | null | undefined} id
 * @param {string | null | undefined} name
 * @param {Ruleset} [ruleset]
 * @returns {import("../data/types").UnitProfile[]}
 */
export function resolveStats(id, name, ruleset = CORE_RULESET) {
  const found = findUnitEntry(id, name, ruleset);
  if (!found) return [];
  const stats = resolveUnitEntry(found.entry);
  // marked, so the unit keeps the list's fuller name
  return found.variant ? Object.assign(stats, { variant: true }) : stats;
}

/** The bonus in a characteristic: "(+1)" → 1 @param {unknown} val */
export function parseBonusInt(val) {
  return parseInt(String(val ?? "").match(/\(\+(\d+)\)/)?.[1] ?? "0", 10);
}

/**
 * Whether an M value is a dice roll (Random Movement): "3D6", "2D6+1"
 * @param {unknown} m
 */
export function isDiceMovement(m) {
  return /^\d*D\d+(?:\s*[+-]\s*\d+)?$/i.test(String(m ?? "").trim());
}

/**
 * Normalize an item name for lookup in MAGIC_ITEM_MAP
 * @param {string} name
 */
export function normaliseItemName(name) {
  return itemKey(withoutFootnote(name.replace(/\s*\(.*$/, "")));
}

/**
 * @param {string} name
 * @param {Ruleset} ruleset
 */
export function lookupItem(name, ruleset) {
  return ruleset.items[normaliseItemName(name)] ?? null;
}

/**
 * Resolve magic items by name
 * @param {string[]} itemNames - magic item names
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedMagicItem[]} - full magic item objects
 */
export function resolveMagicItems(itemNames, ruleset = CORE_RULESET) {
  const items = [];

  for (const name of itemNames) {
    const mi = lookupItem(name, ruleset);
    if (mi) {
      items.push(mi);
    }
  }

  return items;
}

/**
 * Resolve special rules from a comma-separated rules string
 * @param {string} rulesString - e.g. "Killing Blow, Hatred (Elves), Armoured Hide (1)"
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedRule[]} - resolved rule objects
 */
export function resolveSpecialRules(rulesString, ruleset = CORE_RULESET) {
  if (!rulesString || !rulesString.trim()) return [];

  const index = ruleset.ruleIndex;
  const rules = [];
  // commas inside brackets belong to the rule: "Hatred (enemy Wizards, Orcs
  // & Goblins)" is one rule
  const parts = rulesString.split(/,(?![^()]*\))/).map((s) => s.trim());

  for (const rawPart of parts) {
    // Strip * or ** before or after ("*Giant Attacks", "Aquatic**"): OWB's
    // footnote markers for conditional rules
    // and quotes round a rule's name ("“Hold the Line!”")
    const part = withoutFootnote(rawPart)
      .replace(/^[\u201C"]+|[\u201D"]+$/g, "")
      // and before a bracket: '"Fight Me!" (Giant Slayer)', its opening
      // quote already gone
      .replace(/[\u201D"]+(?=\s*\()/g, "")
      // and a curly apostrophe is a straight one ("Sorcerer’s Curse")
      .replace(/\u2019/g, "'")
      .trim();
    // Strip {annotation} (e.g. "{renegade}", "{dark elves}") for fallback lookup
    const cleanPart = withoutArmyTag(part);

    // Look up in rule index. Check annotated form first (so variant-specific
    // aliases like "Murderous {renegade}" resolve before falling back to the standard
    // "Murderous" entry), then clean form.
    // and an ellipsis however it's spaced ("If One Head is Severed …
    // Another Takes Its Place")
    const ellipses = (/** @type {string} */ n) => {
      const bare = n.replace(/\s*(?:\u2026|\.\.\.)\s*/g, "\u2026");
      return bare === n
        ? []
        : [
            bare,
            bare.replace(/\u2026/g, "... "),
            bare.replace(/\u2026/g, "..."),
          ];
    };
    const found =
      [part, cleanPart, ...ellipses(cleanPart)]
        .map((n) => index.get(n.toLowerCase()))
        .find(Boolean) ?? null;

    if (found) {
      rules.push(found);
    } else {
      // Keep unrecognised rules as bare entries (use clean name for display)
      rules.push({
        id: null,
        displayName: cleanPart || part,
        phases: [],
      });
    }
  }

  return rules;
}
