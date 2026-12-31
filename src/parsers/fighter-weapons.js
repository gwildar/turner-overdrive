/**
 * Which weapons each fighter of a unit uses: its kit matched to its
 * profiles (rider, mount, crew, champion), magic weapons, and the hand
 * weapon when it has nothing else
 */

import { getWeapon } from "../data/weapons.js";
import { weaponTables } from "../data/version-weapons.js";
import { hasWeaponRule } from "../utils/rules.js";
import { present } from "../utils/present.js";
import { longestKeyIn } from "./weapons.js";
import { findRule } from "../data/special-rules.js";

export const HAND_WEAPON = {
  name: "Hand Weapon",
  s: "S",
  ap: "—",
  rules: /** @type {string[]} */ ([]),
  notes: /** @type {string[]} */ ([]),
  magicalAttacks: false,
  poisonedAttacks: false,
  lineRules: /** @type {string[]} */ ([]),
};

/**
 * A weapon with what its rules mean for the card: Magical and Poisoned
 * Attacks (shown as tags), and the rules its line shows (an Extra Attacks
 * rule its A already shows left out)
 * @template {{ rules?: string[], attacks?: any, bonusAttacks?: any }} W
 * @param {W} w
 * @returns {W & { magicalAttacks: boolean, poisonedAttacks: boolean, lineRules: string[] }}
 */
export function withRuleFlags(w) {
  const rules = w.rules ?? [];
  /** @param {string} r @param {string} id */
  const is = (r, id) => hasWeaponRule({ rules: [r] }, id);
  /** @param {string} r */
  const tag = (r) => is(r, "magical attacks") || is(r, "poisoned attacks");
  // shown by its A (a weapon's own extra, or bonus attacks)
  /** @param {string} r */
  const extra = (r) =>
    Boolean(w.attacks || w.bonusAttacks) && is(r, "extra attacks");
  return {
    ...w,
    magicalAttacks: hasWeaponRule(w, "magical attacks"),
    poisonedAttacks: hasWeaponRule(w, "poisoned attacks"),
    lineRules: rules.filter((r) => !tag(r) && !extra(r)),
  };
}

/** @param {import("../types").Unit} unit */
function findVirtueAttacks(unit) {
  for (const item of unit.magicItems || []) {
    if (
      item.type === "virtue" &&
      item.attacks &&
      item.phases?.includes("combat")
    ) {
      return item.attacks;
    }
  }
  return null;
}

/** @param {import("../types").Unit} unit */
export function findMagicWeapon(unit) {
  const virtueAttacks = findVirtueAttacks(unit);
  for (const item of unit.magicItems || []) {
    if (item.championOnly) continue;
    if (
      item.type === "weapon" &&
      (item.s || item.profiles) &&
      item.phases?.includes("combat")
    ) {
      return {
        name: item.name,
        // (none for a weapon with profiles, which are used instead)
        s: item.s ?? "S",
        ap: item.ap || "—",
        rules: item.rules ?? [],
        notes: item.notes ?? [],
        magical: true,
        attacks: item.attacks || virtueAttacks || null,
        reservedAttacks: null,
        // a row each, one chosen when the combat is
        // each with the item's notes too ("Choose a profile …")
        profiles:
          item.profiles?.map((p) => ({
            ...p,
            notes: [...(p.notes ?? []), ...(item.notes ?? [])],
            choiceOf: item.name,
            ...(item.fight ? { fight: item.fight } : {}),
          })) ?? null,
        chargeOnly: item.chargeOnly ?? false,
        ...(item.fight ? { fight: item.fight } : {}),
      };
    }
  }
  return null;
}

/** @param {import("../types").Unit} unit */
function matchRiderWeapons(unit) {
  const weapons = [];
  const matched = new Set();

  // Magic weapon replaces mundane weapons; multi-profile weapons expand into separate entries
  const magicWeapon = findMagicWeapon(unit);
  if (magicWeapon) {
    if (magicWeapon.profiles) {
      for (const p of magicWeapon.profiles) matched.add(p.name);
      return { weapons: magicWeapon.profiles, matched };
    }
    matched.add(magicWeapon.name);
    // a magic lance: the hand weapon on any other turn
    if (magicWeapon.chargeOnly)
      return {
        weapons: [
          {
            ...magicWeapon,
            notes: [...magicWeapon.notes, "Charge turn only."],
          },
          {
            name: "Hand Weapon",
            s: "S",
            ap: "—",
            rules: [],
            notes: [],
            magical: false,
            attacks: null,
            reservedAttacks: null,
          },
        ],
        matched,
      };
    return { weapons: [magicWeapon], matched };
  }

  // In canonical schema, weapons are already resolved
  if (Array.isArray(unit.weapons)) {
    for (const weapon of unit.weapons) {
      if (weapon && !matched.has(weapon.name)) {
        matched.add(weapon.name);
        // Convert resolved weapon to format expected by rest of code
        weapons.push({
          name: weapon.name,
          // the model's own S (as no S at all is read)
          s: weapon.s || "S",
          ap: weapon.ap || "—",
          rules: weapon.rules || [],
          notes: weapon.notes ?? [],
          attacks: weapon.attacks || null,
          reservedAttacks: weapon.reservedAttacks || null,
          ...(weapon.models ? { models: weapon.models } : {}),
          ...(weapon.optionalAttacks
            ? { optionalAttacks: weapon.optionalAttacks }
            : {}),
          ...(weapon.choiceOf ? { choiceOf: weapon.choiceOf } : {}),
          ...(weapon.bonusAttacks ? { bonusAttacks: weapon.bonusAttacks } : {}),
          ...(weapon.autoHit ? { autoHit: true } : {}),
          ...(weapon.chargeOnly ? { chargeOnly: true } : {}),
          ...(weapon.magical ? { magical: true } : {}),
          ...(weapon.fight ? { fight: weapon.fight } : {}),
          // a runic weapon's runes
          ...(weapon.items?.length ? { items: weapon.items } : {}),
        });
      }
    }
  }
  return { weapons, matched };
}

/**
 * The weapons named by these keys that aren't already matched (marking
 * them matched)
 * @param {string[]} keys
 * @param {Set<string>} matched
 * @param {string | null | undefined} version - the unit's rulesVersion
 */
function unmatchedWeapons(keys, matched, version) {
  return weaponsFromKeys(keys, version).filter((w) => {
    if (matched.has(w.name)) return false;
    matched.add(w.name);
    return true;
  });
}

/**
 * @param {import("../data/types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {boolean}
 */
export function isWeaponMagical(w) {
  return Boolean(/** @type {any} */ (w).magicalAttacks);
}

/** @param {import("../types").Unit} unit */
export function getChampionWeapons(unit) {
  // runes inscribed on the champion's weapon (parsers/runes.js)
  if (unit.championRunes?.weapons)
    return unit.championRunes.weapons.map(withRuleFlags);
  const item = (unit.magicItems || []).find(
    (i) => i.championOnly && i.type === "weapon" && !i.rune,
  );
  if (!item) return null;
  return [
    withRuleFlags({
      name: item.name,
      s: item.s || "S",
      ap: item.ap || "—",
      rules: item.rules ?? [],
      notes: item.notes ?? [],
      attacks: item.attacks || null,
      magical: true,
      ...(item.fight ? { fight: item.fight } : {}),
    }),
  ];
}

/**
 * Crew weapons from their equipment: one per equipment string, the longest
 * weapon name it contains ("two hand weapons", not "hand weapon")
 * @param {string[]} equipmentStrings
 * @param {string | null} [version] - the unit's rulesVersion
 */
export function resolveCrewWeapons(equipmentStrings, version) {
  const table = weaponTables(version).combat;
  const seen = new Set();
  return equipmentStrings
    .map((e) => table[longestKeyIn(e.toLowerCase(), table)])
    .filter((w) => w && !seen.has(w.name) && seen.add(w.name));
}

/**
 * Weapons from a list of weapon keys, skipping unknown ones
 * @param {string[]} keys
 * @param {string | null} [version] - the unit's rulesVersion
 */
export const weaponsFromKeys = (keys, version) =>
  keys
    .map((wKey) => getWeapon(weaponTables(version).combat, wKey))
    .filter(present);

/**
 * The weapons the unit's own models fight with (rider) and its mount's.
 * The mount's are matched first, so a weapon isn't listed twice; a unit
 * with an embedded mount line (Knights Errant) takes the mount's weapons
 * from the mount data when its kit names none.
 * @param {import("../types").Unit} unit
 * @param {import("../data/types").UnitProfile} stats
 * @param {import("../data/types").UnitProfile[]} crew
 * @param {any} embedded
 */
export function riderAndMountWeapons(unit, stats, crew, embedded) {
  const { weapons, matched } = matchRiderWeapons(unit);
  const version = unit.rulesVersion;
  let mountWeapons = unmatchedWeapons(
    unit.mount?.weapons ?? [],
    matched,
    version,
  );
  if (embedded && mountWeapons.length === 0 && embedded.mountData?.weapons)
    mountWeapons = unmatchedWeapons(
      embedded.mountData.weapons,
      matched,
      version,
    );
  return {
    riderWeapons: riderWeaponsOf(stats, weapons, crew, version),
    mountWeapons,
  };
}

/**
 * A rule that turns a hand weapon into another weapon (Ensorcelled
 * Weapons: AP -1 and Magical Attacks; Gromril Weapons: AP -1); a magic or
 * runic weapon isn't a hand weapon here. Not the mount's.
 * @param {import("../types").Unit} unit
 * @param {any[]} weapons - a fighter's
 */
export function handWeaponAs(unit, weapons) {
  const into = (unit.specialRules ?? [])
    .map(
      (r) =>
        r.handWeaponBecomes ??
        findRule(r.id ?? "", unit.rulesVersion)?.handWeaponBecomes,
    )
    .find(Boolean);
  const weapon =
    into && getWeapon(weaponTables(unit.rulesVersion).combat, into);
  if (!weapon) return weapons;
  return weapons.map((w) => (w.name === "Hand Weapon" ? { ...weapon } : w));
}

/**
 * Which matched weapons the unit's own models use:
 * - a crewed unit whose beast fights with its own weapons has no rider
 *   (the beast is listed with the crew), and a war machine body (A "-")
 *   doesn't fight: none;
 * - other crewed units: not the weapons the crew carry;
 * - anything else with attacks falls back to a hand weapon.
 * @param {import("../data/types").UnitProfile} stats
 * @param {(import("../data/types").CombatWeapon | import("../types").ResolvedWeapon)[]} weapons
 * @param {import("../data/types").UnitProfile[]} crew
 * @param {string | null | undefined} version - the unit's rulesVersion
 */
function riderWeaponsOf(stats, weapons, crew, version) {
  if (stats.crewed && (stats.weapons || stats.equipment || stats.A === "-"))
    return [];
  let own = weapons;
  if (stats.crewed) {
    const crewWeapons = new Set(
      crew
        .flatMap((c) => weaponsFromKeys(c.weapons || [], version))
        .map((w) => w.name),
    );
    own = weapons.filter((w) => !crewWeapons.has(w.name));
  }
  if (own.length === 0 && stats.A !== "-") return [HAND_WEAPON];
  return own;
}
