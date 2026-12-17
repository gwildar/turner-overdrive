/**
 * A unit's main profile, and what's read from it: the one place that
 * reaches into unit.stats (Hide Delegate). Its first profile is the
 * unit's own: the rank and file, the beast of a chariot, a war machine
 */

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
