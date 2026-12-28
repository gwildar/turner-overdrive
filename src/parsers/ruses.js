/**
 * Sorcerous Ruses: which Wizards can have one, and those rolled this game,
 * each an item its Wizard then has
 */
import { derive } from "./derive.js";
import { RUSES, RUSE_BOUGHT } from "../data/magic-items/ruses.js";

/** Whether its list bought it one (only Battle Builder's can say)
 * @param {import("../types").Unit} unit */
export const boughtRuse = (unit) =>
  (unit.magicItems ?? []).some((i) => i.name === RUSE_BOUGHT);

/**
 * The army with the ruses rolled this game, in place
 * @param {import("../types").Army} army
 * @param {Record<string, number>} rolls - by unit id
 */
export function applyRuses(army, rolls) {
  for (const unit of army.units) {
    const ruse = RUSES[(rolls[unit.id] ?? 0) - 1];
    if (!ruse) continue;
    unit.magicItems = [
      ...unit.magicItems.filter((i) => i.name !== RUSE_BOUGHT),
      ruse,
    ];
    derive(unit);
  }
}
