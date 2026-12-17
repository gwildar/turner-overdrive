/**
 * Who shoots and with what: each unit's (and joined character's) shooting weapons at their BS and Strength, grouped as the panel shows them; which weapon rules a unit's weapons share; Cumbersome and Breath Weapon
 */
import { currentGame } from "../../state.js";
import {
  hasWeaponRule,
  canShoot,
  normaliseRuleName,
} from "../../utils/rules.js";
import { mergeDuplicates } from "../../utils/merge-duplicates.js";
import { RANGED_WEAPONS, getWeapon } from "../../data/weapons.js";
import { plainChip } from "../../core/rules/step-chips.js";
import { joinedCharacters } from "../../core/rules/characters.js";

/**
 * A unit's card on the shooting panel: its weapon rows, and the weapon
 * rules shown with its name (set when rendered). host: a unit with
 * characters who have joined it, its card theirs too (they shoot at one
 * target); others: its firers with no weapon the app knows
 * @typedef {{ name: string, unitIds: string[], strength: number, merged?: boolean,
 *   customName?: boolean, championBS: string | null, host?: boolean,
 *   weapons: WeaponRow[], others?: import("../types").ShootingRow[],
 *   sharedRules?: Set<string>, specificRules?: Set<string> }} ShootingGroup
 */

/**
 * A shooting row with a weapon the app knows
 * @typedef {import("../types").ShootingRow & { weapon: NonNullable<import("../types").ShootingRow["weapon"]> }} WeaponRow
 */

/**
 * @template {import("../types").ShootingRow} R
 * @param {R} r
 * @returns {r is R & WeaponRow}
 */
const hasWeapon = (r) => r.weapon != null;

/** @param {import("../../types").Unit} unit */
function getBS(unit) {
  if (!unit.stats || unit.stats.length === 0) return null;
  for (const profile of unit.stats) {
    if (profile.BS && profile.BS !== "-") return profile.BS;
  }
  return null;
}

/** @param {import("../../types").Unit} unit */
function getS(unit) {
  if (!unit.stats || unit.stats.length === 0) return null;
  for (const profile of unit.stats) {
    if (profile.S && profile.S !== "-") return profile.S;
  }
  return null;
}

/** @param {import("../../types").Unit} unit */
function getChampionBS(unit) {
  if (unit.category === "characters") return null;
  if (!unit.hasChampion) return null;
  if (!unit.stats || unit.stats.length < 2) return null;
  for (let idx = 1; idx < unit.stats.length; idx++) {
    const s = unit.stats[idx];
    if (s.Ld !== "-" && s.T !== "-" && !s.T?.startsWith("(+")) {
      return s.BS && s.BS !== "-" ? s.BS : null;
    }
  }
  return null;
}

/**
 * @param {string} weaponS
 * @param {string | null} unitS
 * @returns {string}
 */
export function resolveStrength(weaponS, unitS) {
  if (!weaponS || !unitS) return weaponS;
  if (weaponS === "S") return unitS;
  const mod = weaponS.match(/^S([+-]\d+)$/);
  if (mod) {
    const base = parseInt(unitS, 10);
    return isNaN(base) ? weaponS : `${base + parseInt(mod[1], 10)}`;
  }
  return weaponS;
}

/**
 * One unit's shooting: its mount's breath weapon, its weapons (with any
 * alternative profiles, e.g. grapeshot), or a weaponless "other" row.
 * Weapons are resolved at import, supplement versions included.
 * @param {import("../../types").Unit} u
 * @returns {import("../types").ShootingRow[]}
 */
function unitShootingEntries(u) {
  const bs = getBS(u);
  const champBS = getChampionBS(u);
  const base = {
    unitName: u.name,
    customName: u.customName,
    strength: u.strength,
    unitS: getS(u),
    championBS: champBS && champBS !== bs ? champBS : null,
    hasArrowsOfIsha: (u.specialRules || [])
      .map((r) => r.displayName || "")
      .join(" ")
      .toLowerCase()
      .includes("arrows of isha"),
  };
  const entries = [];

  const breath = u.mount?.breath
    ? getWeapon(RANGED_WEAPONS, u.mount.breath.toLowerCase())
    : null;
  if (breath) entries.push({ ...base, bs: null, weapon: breath });

  const seen = new Set();
  for (const weapon of u.shootingWeapons || []) {
    if (seen.has(weapon.name)) continue;
    seen.add(weapon.name);
    // a crew's weapon uses the crew's BS, and its champion doesn't apply
    /** @param {import("../types").ShootingRow["weapon"]} w */
    const entryFor = (w) => ({
      ...base,
      bs: weapon.crewBS || bs,
      championBS: weapon.crewName ? null : base.championBS,
      weapon: w,
      crewName: weapon.crewName || null,
    });
    entries.push(entryFor(weapon));
    for (const altKey of weapon.altProfiles || []) {
      const alt = getWeapon(RANGED_WEAPONS, altKey);
      if (alt && !seen.has(alt.name)) {
        seen.add(alt.name);
        entries.push(entryFor(alt));
      }
    }
  }

  return entries.length > 0 ? entries : [{ ...base, bs, weapon: null }];
}

/** @param {import("../types").ShootingRow} e */
const rowKey = (e) =>
  `${e.unitName}||${e.crewName ?? ""}||${e.weapon?.name || "other"}||${e.bs}`;

/**
 * Every unit a card stands for, by name (identical units share one)
 * @param {import("../../types").Unit[]} units
 * @returns {Map<string, string[]>}
 */
function idsByNameOf(units) {
  const idsByName = new Map();
  for (const u of units) {
    let ids = idsByName.get(u.name);
    if (!ids) idsByName.set(u.name, (ids = []));
    ids.push(u.id);
  }
  return idsByName;
}

/**
 * A unit with shooting characters joined: one card, the characters' names
 * with their weapons, as a crew's are
 * @param {import("../../types").Unit} host
 * @param {import("../../types").Unit[]} chars - its characters who shoot
 * @param {boolean} hostShoots - its weapon rows' type is inferred: merged rows
 */
function hostGroup(host, chars, hostShoots) {
  const hostRows = mergeDuplicates(
    [
      ...(hostShoots ? unitShootingEntries(host) : []),
      ...chars.flatMap((c) =>
        unitShootingEntries(c).map((r) => ({
          ...r,
          unitName: host.name,
          championBS: null,
          crewName: r.crewName ? `${c.name}, ${r.crewName}` : c.name,
        })),
      ),
    ],
    rowKey,
  );
  return {
    name: host.name,
    unitIds: [host.id, ...chars.map((c) => c.id)],
    strength: host.strength,
    customName: host.customName,
    championBS: getChampionBS(host),
    host: true,
    weapons: hostRows.filter(hasWeapon),
    others: hostRows.filter((r) => !r.weapon),
  };
}

/**
 * The army's shooting rows: weapon rows grouped by unit, and units that
 * shoot without a weapon the app knows ("other"). A character who has
 * joined a unit shoots with it: their weapons go on its card, named.
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function shootingRows(army, game = currentGame()) {
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);
  const shooters = army.units.filter(canShoot);
  const shooterIds = new Set(shooters.map((u) => u.id));
  const shootingChars = (/** @type {string} */ id) =>
    joinedTo(id).filter((c) => shooterIds.has(c.id));
  const hosts = army.units.filter(
    (u) => !isJoined(u.id) && shootingChars(u.id).length > 0,
  );
  const alone = shooters.filter((u) => !isJoined(u.id) && !hosts.includes(u));
  const rows = mergeDuplicates(alone.flatMap(unitShootingEntries), rowKey);
  const weaponRows = rows.filter(hasWeapon);
  const idsByName = idsByNameOf(alone);
  /** @type {Map<string, ShootingGroup>} */
  const groups = new Map();
  for (const r of weaponRows) {
    let group = groups.get(r.unitName);
    if (!group)
      groups.set(
        r.unitName,
        (group = {
          name: r.unitName,
          unitIds: idsByName.get(r.unitName) ?? [],
          strength: r.strength,
          merged: r.merged,
          customName: r.customName,
          championBS: r.championBS,
          weapons: [],
        }),
      );
    group.weapons.push(r);
  }
  for (const host of hosts) {
    const group = hostGroup(
      host,
      shootingChars(host.id),
      shooterIds.has(host.id),
    );
    weaponRows.push(...group.weapons);
    groups.set(`id:${host.id}`, group);
  }
  return { groups, weaponRows, otherRows: rows.filter((r) => !r.weapon) };
}

/**
 * How a unit's weapon rules are split: those every weapon has (the Peasant
 * Bowmen's Volley Fire) go with its name; those only some weapons have
 * (the Bombard's Needs More Nails, for grapeshot) stay on those weapons
 * and out of its chips; a rule the unit already has as a chip isn't
 * repeated on a weapon
 * @param {{ weapon: any }[]} weaponRows
 * @param {string[]} unitChipNames - its rules at this step
 */
export function splitWeaponRules(weaponRows, unitChipNames) {
  const lists = weaponRows.map((r) => r.weapon?.rules ?? []);
  /** @param {string} rule */
  const base = (rule) => normaliseRuleName(rule).toLowerCase();
  const all = new Set(lists.flat());
  // only rules move up to the unit's name; a weapon's notes ("No armour
  // saves…") stay on its line
  const shared = new Set(
    [...all].filter(
      (rule) => lists.every((l) => l.includes(rule)) && plainChip(rule, ""),
    ),
  );
  const specific = new Set(
    [...all].filter((rule) => !shared.has(rule) && plainChip(rule, "")),
  );
  // the unit's own chip covers a shared one already
  for (const rule of all)
    if (
      !specific.has(rule) &&
      unitChipNames.some((n) => n.toLowerCase() === base(rule))
    )
      shared.add(rule);
  return { shared, specific: new Set([...specific].map(base)) };
}

/**
 * A weapon that can't be used to Stand & Shoot
 * @param {{ rules?: string[] } | null} weapon
 */
export const isCumbersome = (weapon) => hasWeaponRule(weapon, "cumbersome");

/** A breath weapon (Flaming Breath…): never a Stand & Shoot weapon */
export const isBreath = (/** @type {{ rules?: string[] } | null} */ w) =>
  hasWeaponRule(w, "breath weapon");
