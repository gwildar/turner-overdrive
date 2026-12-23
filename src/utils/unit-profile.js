/**
 * A unit's main profile, and what's read from it: the one place that
 * reaches into unit.stats (Hide Delegate). Its first profile is the
 * unit's own: the rank and file, the beast of a chariot, a war machine
 */
import { troopTypeIn } from "../data/troop-types.js";

/**
 * @param {{ stats?: import("../data/types").UnitProfile[] | null }} unit - a
 *   unit or a detachment
 * @returns {import("../data/types").UnitProfile | undefined}
 */
export const mainProfile = (unit) => unit.stats?.[0];

/**
 * Its troop types ("RI", "WM"…), as its main profile gives them
 * @param {{ stats?: import("../data/types").UnitProfile[] | null }} unit
 * @returns {import("../types").TroopType[]}
 */
export const troopTypesOf = (unit) => mainProfile(unit)?.troopType ?? [];

/**
 * A war machine (a cannon, a bolt thrower): it doesn't charge
 * @param {{ stats?: import("../data/types").UnitProfile[] | null }} unit
 */
export const isWarMachine = (unit) => troopTypesOf(unit).includes("WM");

/**
 * A model's troop type ("RI", "HC"…), ignoring the character marker
 * @param {import("../types").Unit} unit
 * @returns {string | null}
 */
export function troopTypeOf(unit) {
  return troopTypeIn(troopTypesOf(unit));
}

/** Army list categories that hold characters */
const CHARACTER_CATEGORIES = new Set(["characters", "lords", "heroes"]);

/** @param {import("../types").Unit} unit */
export function isCharacter(unit) {
  return CHARACTER_CATEGORIES.has(unit.category);
}
