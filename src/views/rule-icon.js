/**
 * An icon that opens a rule in the info sheet (the 🎺 for a musician's rule)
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
import { escapeAttr, registerChip } from "../widgets/chip.js";
import { plainChip } from "../rules/step-chips.js";

/** @typedef {import("../types").Chip} Chip */

/**
 * An icon that opens a rule in the sheet (the 🎺 opens the musician's rule
 * for the step)
 * @param {string} ruleName - a rule the app knows ("Quick Time")
 * @param {string} icon
 * @param {string} title - the tooltip and accessible name
 * @param {string} [owner] - who has it, for the sheet
 */
export function ruleIcon(ruleName, icon, title, owner = "") {
  const chip = plainChip(ruleName, owner);
  if (!chip)
    return `<span title="${title}" aria-label="${title}">${icon}</span>`;
  registerChip(chip);
  return `<button type="button" data-info="${escapeAttr(chip.key)}" title="${title}" aria-label="${title}" class="hover:brightness-125">${icon}</button>`;
}
