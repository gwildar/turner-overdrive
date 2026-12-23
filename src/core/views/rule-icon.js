/**
 * An icon that opens a rule in the info sheet (the 🎺 for a musician's rule)
 */
import { escapeAttr, registerChip } from "../../widgets/chip.js";
import { plainChip } from "../rules/step-chips.js";

/** @typedef {import("../../widgets/types").Chip} Chip */

/**
 * An icon that opens a rule in the sheet (the 🎺 opens the musician's rule
 * for the step)
 * @param {string} ruleName - a rule the app knows ("Quick Time")
 * @param {string} icon
 * @param {string} title - the tooltip and accessible name
 * @param {{ owner: string, version: string | null | undefined }} of - who has
 *   it, for the sheet, and their rulesVersion
 */
export function ruleIcon(ruleName, icon, title, of) {
  const chip = plainChip(ruleName, of);
  if (!chip)
    return `<span title="${title}" aria-label="${title}">${icon}</span>`;
  registerChip(chip);
  return `<button type="button" data-info="${escapeAttr(chip.key)}" title="${title}" aria-label="${title}" class="hover:brightness-125">${icon}</button>`;
}
