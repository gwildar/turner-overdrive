/**
 * A model's weapons from the list: combat and shooting profiles, magic weapons, and Poisoned Attacks
 */
import { CORE_RULESET, lookupItem, normaliseItemName } from "./resolve.js";

/** @typedef {import("./resolve.js").Ruleset} Ruleset */

/**
 * @param {string} ap
 * @param {number} mod
 * @returns {string}
 */
export function applyApMod(ap, mod) {
  if (!mod) return ap;
  if (!ap || ap === "—") return `${mod}`;
  const result = parseInt(ap, 10) + mod;
  return result >= 0 ? "—" : `${result}`;
}

/**
 * The list's magic combat weapon, if it has one (not a champion's)
 * @param {string[]} magicItemNames
 * @param {Ruleset} ruleset
 * @returns {import("../types").ResolvedWeapon | null}
 */
function magicCombatWeapon(magicItemNames, ruleset) {
  for (const itemName of magicItemNames) {
    if (itemName.toLowerCase().includes("(champion)")) continue;
    const mi = lookupItem(itemName, ruleset);
    if (mi?.type === "weapon" && mi.s && mi.phases?.includes("combat"))
      return {
        name: mi.name,
        s: mi.s,
        ap: mi.ap || "—",
        rules: mi.rules ?? [],
        notes: mi.notes ?? [],
        magical: true,
        attacks: mi.attacks || null,
        reservedAttacks: mi.reservedAttacks || null,
        ...(mi.fight ? { fight: mi.fight } : {}),
      };
  }
  return null;
}

/**
 * A mundane weapon's rows
 * @param {any} weapon - a weapon of the table, with its army's changes
 * @returns {import("../types").ResolvedWeapon[]}
 */
function weaponRowsOf(weapon) {
  // a weapon with two profiles (a polearm): a row each, the unit
  // choosing one when its combat is chosen
  if (weapon.profiles)
    return weapon.profiles.map((/** @type {any} */ p) => ({
      name: p.name,
      s: p.s,
      ap: p.ap || "—",
      rules: [...(p.rules || []), ...(weapon.rules || [])],
      notes: [...(p.notes ?? []), ...(weapon.notes ?? [])],
      magical: false,
      attacks: p.attacks ?? null,
      reservedAttacks: null,
      choiceOf: weapon.name,
      ...(weapon.fight ? { fight: weapon.fight } : {}),
      ...(weapon.chargeOnly ? { chargeOnly: true } : {}),
    }));
  return [
    {
      name: weapon.name,
      s: weapon.s,
      ap: weapon.ap || "—",
      rules: weapon.rules || [],
      notes: weapon.notes ?? [],
      magical: false,
      attacks: weapon.attacks || null,
      reservedAttacks: weapon.reservedAttacks || null,
      ...(weapon.chargeOnly ? { chargeOnly: true } : {}),
      ...(weapon.attacksFrom ? { attacksFrom: weapon.attacksFrom } : {}),
      ...(weapon.bonusAttacks ? { bonusAttacks: weapon.bonusAttacks } : {}),
      ...(weapon.optionalAttacks
        ? { optionalAttacks: weapon.optionalAttacks }
        : {}),
      ...(weapon.autoHit ? { autoHit: true } : {}),
      ...(weapon.fight ? { fight: weapon.fight } : {}),
    },
  ];
}

/**
 * Resolve combat weapons from equipment strings
 * @param {string[]} equipmentStrings - e.g. ["Hand weapon", "Lance", "Shield"]
 * @param {string[]} magicItemNames - magic item names that may include weapons
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedWeapon[]} - resolved weapons
 */
export function resolveWeapons(
  equipmentStrings,
  magicItemNames,
  ruleset = CORE_RULESET,
  { army = "" } = {},
) {
  const weaponMap = ruleset.combatWeapons;
  /** @type {import("../types").ResolvedWeapon[]} */
  const weapons = [];
  const seen = new Set();

  // a magic weapon replaces mundane weapons
  const magic = magicCombatWeapon(magicItemNames, ruleset);
  if (magic) return [magic];

  // Then check equipment strings for mundane weapons
  for (const equipStr of equipmentStrings) {
    const lower = equipStr.toLowerCase();
    // A key inside a longer matching key is the same weapon named more
    // fully ("bloodflail" also contains "flail"): keep only the longest.
    const matched = Object.keys(weaponMap).filter((key) => lower.includes(key));
    const longest = matched.filter(
      (key) => !matched.some((other) => other !== key && other.includes(key)),
    );
    for (const key of longest) {
      // a weapon of the same name that's different in this army's list
      const weapon = {
        ...weaponMap[key],
        ...(weaponMap[key].byArmy?.[army] ?? {}),
      };
      if (seen.has(weapon.name)) continue;
      seen.add(weapon.name);
      weapons.push(...weaponRowsOf(weapon));
    }
  }

  // Default to hand weapon if nothing matched; and a model whose weapons
  // only work on the turn it charges (a lance) has its hand weapon for the
  // other rounds: Old World Builder lists some lords with just "Lance"
  /** @param {{ chargeOnly?: boolean }} w */
  const chargeOnly = (w) => Boolean(w.chargeOnly);
  if (weapons.length === 0 || weapons.every(chargeOnly)) {
    weapons.unshift({
      name: "Hand Weapon",
      s: "S",
      ap: "—",
      rules: [],
      notes: [],
      magical: false,
      attacks: null,
      reservedAttacks: null,
    });
  }

  return weapons;
}

/**
 * The longest key of a weapon table that the text contains ("" if none):
 * "repeater crossbow" is the repeater crossbow, not a crossbow
 * @param {string} text - lower-case
 * @param {Record<string, any>} table
 */
export function longestKeyIn(text, table) {
  let best = "";
  for (const key of Object.keys(table))
    if (key.length > best.length && text.includes(key)) best = key;
  return best;
}

/**
 * Resolve shooting weapons from equipment strings
 * @param {string[]} equipmentStrings
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedShootingWeapon[]} - resolved ranged weapons
 */
export function resolveShootingWeapons(
  equipmentStrings,
  ruleset = CORE_RULESET,
) {
  const weaponMap = ruleset.rangedWeapons;
  const weapons = [];
  const seen = new Set();

  for (const equipStr of equipmentStrings) {
    const parts = equipStr.split(",").map((s) => s.trim().toLowerCase());
    for (const part of parts) {
      // Use longest-key matching to avoid substring false positives
      // e.g. "repeater crossbow" must not also match "crossbow"
      const bestWeapon = weaponMap[longestKeyIn(part, weaponMap)];
      if (bestWeapon && !seen.has(bestWeapon.name)) {
        seen.add(bestWeapon.name);
        weapons.push({
          ...bestWeapon,
          ap: bestWeapon.ap || "—",
          rules: bestWeapon.rules || [],
          notes: bestWeapon.notes ?? [],
          magical: false,
          attacks: bestWeapon.attacks || null,
        });
      }
    }
  }

  return weapons;
}

/**
 * Shooting profiles for magic weapons used in the Shooting phase (e.g.
 * Hunter's Scorn, the Dragon Bow). Uses the weapon profile the app has for
 * the item where there is one, otherwise the item's own range, S and AP.
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {Ruleset} [ruleset]
 */
export function resolveMagicShootingWeapons(
  magicItems,
  ruleset = CORE_RULESET,
) {
  const weapons = [];
  for (const item of magicItems) {
    if (item.type !== "weapon" || !item.phases?.includes("shooting")) continue;
    // listed for the Shooting phase for another reason (the Spelleater
    // Axe's Magic Resistance) but only used in combat
    if (item.subPhases && !item.subPhases.includes("shoot")) continue;
    // a rune is inscribed on a weapon, not one (parsers/runes.js), unless
    // it's thrown (the Master Rune of Flight)
    if (item.rune && !item.ranged) continue;
    const profile =
      ruleset.rangedWeapons[item.name.toLowerCase()] ??
      ruleset.rangedWeapons[normaliseItemName(item.name)];
    weapons.push({
      ...(profile ?? {}),
      name: item.name,
      // its own ranged profile, if its data has one (a combat weapon's s
      // and ap are for combat: the Staff of the Lost Sun)
      range: profile?.range ?? item.ranged?.range ?? item.range ?? "—",
      s: profile?.s ?? item.ranged?.s ?? item.s ?? "S",
      ap: profile?.ap ?? item.ranged?.ap ?? item.ap ?? "—",
      // its shot's rules: the ranged weapon table's, else its own shot's,
      // else the item's (a bow with no combat use)
      rules: profile
        ? (profile.rules ?? [])
        : item.ranged
          ? (item.ranged.rules ?? [])
          : (item.rules ?? []),
      notes: profile
        ? [...(profile.notes ?? []), ...(item.notes ?? [])]
        : item.ranged
          ? (item.ranged.notes ?? [])
          : (item.notes ?? []),
      magical: true,
      attacks: profile?.attacks ?? null,
    });
  }
  return weapons;
}

/**
 * Whether a weapon name ("javelins", "shortbows") is a ranged weapon,
 * judged by the ruleset's own weapon tables: the longest key it contains,
 * across ranged and combat weapons, decides (as in resolveShootingWeapons,
 * so "throwing spear" counts as combat and "great throwing spear" as ranged).
 * @param {string} part - lower-case
 * @param {Ruleset} ruleset
 */
function isRangedWeaponName(part, ruleset) {
  const ranged = longestKeyIn(part, ruleset.rangedWeapons);
  return (
    ranged !== "" &&
    ranged.length >= longestKeyIn(part, ruleset.combatWeapons).length
  );
}

/**
 * Whether a unit has Poisoned Attacks in combat. A qualifier naming only
 * ranged weapons — "Poisoned Attacks (javelins and shortbows only)" — means
 * it doesn't; one naming models ("Necroserpent only") still counts.
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {Ruleset} [ruleset]
 */
export function computePoisonedAttacks(specialRules, ruleset = CORE_RULESET) {
  for (const rule of specialRules) {
    const match = rule.displayName?.match(
      /Poisoned Attacks(?:\s*\(([^)]+)\))?/i,
    );
    if (!match) continue;
    if (!match[1]) return true;
    const parts = match[1]
      .toLowerCase()
      .replace(/\s+only$/, "")
      .split(/,|\band\b/)
      .map((p) => p.trim())
      .filter(Boolean);
    return !parts.every((p) => isRangedWeaponName(p, ruleset));
  }
  return false;
}
