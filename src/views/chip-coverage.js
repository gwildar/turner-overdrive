/**
 * The step being drawn: its chips, and which units' and which chips each panel has shown, so the Units panel shows only the rest
 */
/**
 * Rules and items as chips on the units they belong to, each opening a
 * bottom-sheet modal with what it does at this step. A few rules players
 * must not miss (Impetuous, Terror…) also show their text under the chips.
 *
 *   const info = stepInfo(army, "declare-charges", "movement");
 *   html += unitChips(info, unit.id);        // under a unit in a panel
 *   html += renderUnitsPanel(army, info);    // units no panel showed
 *
 * The modal is installed once (installInfoModal, in main.js) and opens any
 * [data-info] chip from what renderChip registered for it.
 */
import { clearChipRegistry } from "../widgets/chip.js";

/** @typedef {import("../types").Chip} Chip */

/** The step being rendered (your turn, a chip step), for its panels */
/** @type {Map<string, Chip[]> | null} */
let current = null;

/** @param {Map<string, Chip[]> | null} info */
export function setStepInfo(info) {
  current = info;
}

/** The chips for the step being rendered, or null (show text as before) */
export function getStepInfo() {
  return current;
}

/** Units whose chips some panel has shown this render */
export const covered = new Set();

/**
 * A panel showed this unit's chips its own way (a combat card)
 * @param {string} hostId
 */
export function cover(hostId) {
  covered.add(hostId);
}

/** Chips a panel showed on their own (the Magic panel), as host|key */
const shownChips = new Set();

/**
 * A panel showed this chip of the unit's (the Magic panel): the unit's
 * other panels leave it out
 * @param {string} hostId
 * @param {string} key
 */
export function markShown(hostId, key) {
  shownChips.add(`${hostId}|${key}`);
}

/**
 * A panel shows this rule or item of the unit's its own way (a toggle on
 * Start of Turn Rolls or Command Abilities): the step's chip for it,
 * marked shown so the Units panel leaves it out; null off a chip step or
 * if the step has no chip of that name
 * @param {string} hostId - the unit it shows on (a joined character's
 *   unit)
 * @param {string} name - the rule's or item's name
 * @returns {Chip | null}
 */
export function claimChip(hostId, name) {
  const info = getStepInfo();
  if (!info) return null;
  const want = name.toLowerCase();
  const chip = (info.get(hostId) ?? []).find(
    (c) =>
      c.name.toLowerCase() === want ||
      c.name.replace(/\s*\(.*\)$/, "").toLowerCase() === want,
  );
  if (!chip) return null;
  markShown(hostId, chip.key);
  return chip;
}

/**
 * The unit's chips no panel has shown on their own yet
 * @param {Map<string, Chip[]>} info
 * @param {string} hostId
 */
export function remainingChips(info, hostId) {
  return (info.get(hostId) ?? []).filter(
    (c) => !shownChips.has(`${hostId}|${c.key}`),
  );
}

/** Start a render: no units covered yet */
export function resetCoverage() {
  covered.clear();
  clearChipRegistry();
  shownChips.clear();
}

/**
 * A unit's chips no panel has shown yet (from this step's info); the unit
 * is covered
 * @param {Map<string, Chip[]>} info
 * @param {string} hostId
 * @returns {Chip[]}
 */
export function unitChipList(info, hostId) {
  covered.add(hostId);
  return remainingChips(info, hostId);
}

/**
 * A unit's chips no panel has shown yet, as data; the unit is covered.
 * None off a chip step.
 * @param {string} hostId
 * @param {{ skip?: (chip: Chip) => boolean }} [opts] - chips the panel
 *   already shows another way
 * @returns {Chip[]}
 */
export function takeUnitChips(hostId, { skip = () => false } = {}) {
  const info = getStepInfo();
  if (!info) return [];
  covered.add(hostId);
  return remainingChips(info, hostId).filter((c) => !skip(c));
}
