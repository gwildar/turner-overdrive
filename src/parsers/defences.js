/**
 * A model's defences: armour save, ward, regeneration and Magic Resistance, from its kit and rules
 */
import { ruleParamValues } from "../utils/rule-params.js";
import { findAnyRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";
import { mountKindOf } from "./mounts.js";

/**
 * Mundane armour's save, best match first: [words, save]
 * @type {[string[], number][]}
 */
const ARMOUR_BASES = [
  [["gromril"], 4],
  [["full plate", "chaos armour"], 4],
  [["heavy"], 5],
  [["light"], 6],
];

/**
 * The save of the first armour named (lower-case strings), or null
 * @param {string[]} armour
 * @param {{ gromril?: boolean }} [opts] - gromril: count Gromril armour
 * @returns {number | null}
 */
export function armourBaseOf(armour, { gromril = true } = {}) {
  for (const a of armour)
    for (const [words, save] of ARMOUR_BASES)
      if (
        (gromril || words[0] !== "gromril") &&
        words.some((w) => a.includes(w))
      )
        return save;
  return null;
}

/**
 * Whether an item adds to its bearer's armour value (a magic shield, the
 * Enchanted Shield)
 * @param {import("../types").ResolvedMagicItem} item
 */
export const improvesArmour = (item) =>
  isMagicShield(item) || (item.armourMod ?? 0) < 0;

/** @param {import("../types").ResolvedMagicItem} item */
const isMagicShield = (item) =>
  item.type === "armour" && Boolean(item.effect?.startsWith("Shield."));

/** An armour value as a save, 2+ at best and 6+ at worst @param {number} n */
export const clampSave = (n) => Math.max(2, Math.min(6, n));

/**
 * A shield's -1 (a magic shield, like the Charmed Shield, or a mundane one:
 * only one counts), and barding's -1
 * @param {string[]} kit - its list's equipment and armour, and its profile's
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").Mount | null | undefined} mount
 */
function shieldAndBarding(kit, magicItems, mount) {
  const hasMagicShield = magicItems.some(isMagicShield);
  /** @param {string} word */
  const kitHas = (word) => kit.some((k) => k.toLowerCase().includes(word));
  return (
    (hasMagicShield || kitHas("shield") ? -1 : 0) +
    (kitHas("barding") || mount?.weapons?.includes("barding") ? -1 : 0)
  );
}

/**
 * A ridden monster, chariot or howdah: the mount's armour value if it's
 * better than the rider's (with the rider's shield and the like), else
 * null. A cavalry mount uses the rider's; magic armour's save takes
 * precedence
 * @param {import("../types").Mount | null | undefined} mount
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {number | null} rider - the rider's save, or null with none
 * @returns {number | null}
 */
function mountSave(mount, magicItems, rider) {
  if (!mount?.as) return null;
  const kind = mount.kind ?? mountKindOf(mount.troopType, mount.rules);
  if (kind === "cavalry") return null;
  if (magicItems.some((item) => item.armourBase !== undefined)) return null;
  return rider === null || mount.as < rider ? mount.as : null;
}

/**
 * Compute armour save from equipment, armour, magic items, mount, special
 * rules, and stats
 * @param {object} kit
 * @param {string[]} kit.equipment
 * @param {string[]} kit.armour
 * @param {import("../types").ResolvedMagicItem[]} kit.magicItems
 * @param {boolean} [kit.bare] - with no armour, a shield or barding still
 *   improves it, to 6+ (false: null, for a caller with a better guess)
 * @param {import("../types").Mount | null | undefined} mount
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {import("../data/types").UnitProfile[] | null | undefined} stats
 * @returns {string | null} - "4+", or null with no armour
 */
export function computeArmourSave(
  {
    equipment: equipmentStrings,
    armour: armourStrings,
    magicItems,
    bare = true,
  },
  mount,
  specialRules,
  stats,
) {
  /** @type {number | null} */
  let baseAS = null;

  // Natural armour save from the unit's stat line — the "Armour Value" field for
  // vehicles, monsters, and crewed units (e.g. Thundertusk AS:"5", Bastiladon AS:"3").
  // This is distinct from lowercase `as` which stores the equipment-derived save
  // pre-computed by OWB (e.g. as:6 for light armour).
  if (stats && stats[0]?.AS) {
    baseAS = parseInt(stats[0].AS);
  }

  // Equipment from units.js stat profile — fallback source for armour/barding when OWB
  // export omits armor[] entries (e.g. Knights of the Realm on Foot have heavy armour in
  // units.js but no armor[] array in the OWB export).
  const statsEquipment = (stats?.[0]?.equipment ?? []).map((e) =>
    e.toLowerCase(),
  );

  // Check armour base from armour strings and units.js stat profile equipment
  const allArmourSources = [
    ...armourStrings.map((s) => s.toLowerCase()),
    ...statsEquipment,
  ];
  const worn = armourBaseOf(allArmourSources);
  if (worn !== null && (baseAS === null || worn < baseAS)) baseAS = worn;

  // Apply magic item modifiers
  let modifier = 0;
  for (const item of magicItems) {
    if (item.armourBase !== undefined) {
      if (baseAS === null || item.armourBase < baseAS) baseAS = item.armourBase;
    }
    if (item.armourMod) modifier += item.armourMod;
  }

  modifier += shieldAndBarding(
    [...equipmentStrings, ...armourStrings, ...statsEquipment],
    magicItems,
    mount,
  );

  // Rules that always change the armour value (e.g. the Chaos Dwarf draft's
  // Blackshard Armour: "improves their armour value by 1"). Conditional
  // bonuses (Lion Cloak vs shooting) stay in the rule text instead.
  for (const rule of specialRules) {
    if (rule.armourMod && baseAS !== null) modifier += rule.armourMod;
  }

  // Armoured Hide (X): no armour, a base save of 7-X; else X better
  for (const x of ruleParamValues(
    specialRules.map((r) => r.displayName || ""),
    "armouredHide",
  )) {
    if (baseAS === null) baseAS = 7 - x;
    else modifier -= x;
  }

  return finalSave(baseAS, modifier, { bare, mount, magicItems });
}

/**
 * The save from its armour value and what improves it; with no armour, a
 * shield or barding still gives 6+ (when bare). A mount's, if better
 * @param {number | null} baseAS
 * @param {number} modifier
 * @param {{ bare: boolean, mount: import("../types").Mount | null | undefined, magicItems: import("../types").ResolvedMagicItem[] }} of
 */
function finalSave(baseAS, modifier, { bare, mount, magicItems }) {
  // armour that can't be improved: its value, whatever else they carry
  const fixed = magicItems.find((item) => item.armourFixed);
  if (fixed?.armourBase) return `${fixed.armourBase}+`;
  const rider =
    baseAS === null
      ? bare && modifier < 0
        ? 7 + modifier
        : null
      : baseAS + modifier;
  const save = mountSave(mount, magicItems, rider) ?? rider;
  return save === null ? null : `${clampSave(save)}+`;
}

/**
 * Base value of a ward string: "5+" → 5, "5+ (4+ vs S5+)" → 5. Lower is better.
 * @param {unknown} ward
 */
function wardValue(ward) {
  const match = String(ward).match(/(\d)\+/);
  return match ? parseInt(match[1], 10) : Infinity;
}

/**
 * Compute ward save from magic items and special rules. Wards don't stack —
 * the model uses the single best one available.
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @returns {string | null}
 */
export function computeWard(magicItems, specialRules) {
  /** @type {string | null} */
  let best = null;
  for (const source of [...magicItems, ...specialRules]) {
    const ward =
      source.ward ??
      wardFromRuleName("displayName" in source ? source.displayName : null);
    if (ward && (best === null || wardValue(ward) < wardValue(best))) {
      best = ward;
    }
  }
  return best;
}

/**
 * A rule whose Ward save the army list gives in brackets ("Chaos Armour
 * (5+)", "Celestial Forged Armour (5+)": its data sets wardInBrackets).
 * These resolve as bare entries (the bracket isn't part of the rule id), so
 * the value is read from the name.
 * @param {string | null | undefined} name
 */
function wardFromRuleName(name) {
  if (!name || !findAnyRule(normaliseRuleName(name))?.wardInBrackets)
    return null;
  return name.match(/\((\d\+)\)/)?.[1] ?? null;
}

/**
 * Compute regeneration from magic items and special rules
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 */
export function computeRegen(magicItems, specialRules) {
  // Check magic items
  for (const item of magicItems) {
    if (item.regen) return item.regen;
  }

  // Check special rules
  for (const rule of specialRules) {
    const match = rule.displayName?.match(/Regeneration\s*\((\d\+)\)/i);
    if (match) return match[1];
  }

  return null;
}

/**
 * Compute magic resistance from stats, magic items, special rules, and mount.
 *
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {import("../types").Mount | null | undefined} mount
 * @returns {string|null} The strongest Magic Resistance, e.g. "-2", or null.
 */
export function computeMR(magicItems, specialRules, mount) {
  // Magic Resistance is negative: the most negative is the best. From
  // different sources it doesn't add up (the best counts), except items
  // that stack: two Obsidian Lodestones give -2, three -3.
  /** @type {number[]} */
  const values = [];

  // 1. From its mount's rules and its own ("Magic Resistance (-1)")
  values.push(
    ...ruleParamValues(
      [
        ...(mount?.rules ?? []).filter((r) => typeof r === "string"),
        ...(specialRules ?? []).map((r) => r.displayName || r.id || ""),
      ],
      "mr",
    ),
  );

  // 2. From magic items (stacking ones added together)
  let stacked = 0;
  for (const item of magicItems ?? []) {
    const val = parseInt(String(item?.mr), 10);
    if (isNaN(val)) continue;
    if (item.mrStacks) stacked += val * (item.count ?? 1);
    else values.push(val);
  }
  if (stacked) values.push(stacked);

  if (!values.length) return null;
  const better = (magicItems ?? []).reduce((n, i) => n + (i.mrBetter ?? 0), 0);
  return `${Math.min(...values) - better}`;
}
