/**
 * Weapons whose bearer rolls on their table before the first turn (a
 * Darkforged weapon), and the rolls applied to them for the game
 */
import { COMBAT_WEAPONS, getWeapon } from "../data/weapons.js";
import { rederive } from "./army-from-list.js";
import { applyApMod } from "./weapons.js";
import { resolveSpecialRules, CORE_RULESET } from "./resolve.js";

/**
 * The weapons the unit rolls for, each with its table
 * @param {import("../types").Unit} unit
 * @returns {{ weapon: string, rows: import("../data/types").WeaponRoll[] }[]}
 */
export function weaponRollsOf(unit) {
  return unit.weapons.flatMap((w) => {
    const rows = getWeapon(COMBAT_WEAPONS, w.name.toLowerCase())?.rollTable;
    return rows ? [{ weapon: w.name, rows }] : [];
  });
}

/**
 * The row a roll gave, as it is for this bearer (a Wizard's Spell-wrought)
 * @param {import("../data/types").WeaponRoll[]} rows
 * @param {number} roll
 * @param {import("../types").Unit} unit
 * @returns {import("../data/types").WeaponRoll | null}
 */
export function weaponRollRow(rows, roll, unit) {
  const row = rows.find((r) => r.roll === roll);
  if (!row) return null;
  return unit.isCaster && row.wizard
    ? {
        roll,
        name: row.name,
        ...row.wizard,
        effect: row.wizard.effect ?? row.effect,
      }
    : row;
}

/**
 * The army with the weapon rolls taken this game applied, in place: the
 * weapon's rules, Strength and AP, and its bearer's rules
 * @param {import("../types").Army} army
 * @param {Record<string, number>} rolls - by unit id
 */
export function applyWeaponRolls(army, rolls) {
  for (const unit of army.units) {
    const roll = rolls[unit.id];
    if (!roll) continue;
    for (const { weapon, rows } of weaponRollsOf(unit)) {
      const row = weaponRollRow(rows, roll, unit);
      if (!row) continue;
      unit.weapons = unit.weapons.map((w) =>
        w.name === weapon
          ? {
              ...w,
              s: row.s ?? w.s,
              ap: applyApMod(w.ap, row.apMod ?? 0),
              rules: [...w.rules, ...(row.weaponRules ?? [])],
            }
          : w,
      );
      for (const name of row.bearerRules ?? [])
        unit.specialRules.push(...resolveSpecialRules(name, CORE_RULESET));
    }
    rederive(unit);
  }
  return army;
}
