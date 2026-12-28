/**
 * Buttons that open in-game tools (open-tools.js has their click handler)
 */

/**
 * A button that opens the blast template tool.
 * @param {{ size?: 3 | 5 | null, label?: string, className?: string }} [opts]
 */
export function blastTemplateButton({ size = null, label, className } = {}) {
  const text = label ?? (size ? `&#9678; ${size}"` : "&#9678; Template");
  return `<button type="button" data-blast-template="${size ?? ""}"
    class="${className ?? "rounded border border-wh-phase-shooting/40 px-1.5 py-px font-mono text-[10px] text-wh-phase-shooting hover:bg-wh-phase-shooting/10"}"
    title="Blast template${size ? ` (${size}")` : ""}" aria-label="Open the blast template tool${size ? ` (${size}")` : ""}">${text}</button>`;
}

/**
 * A button that opens the army list: every unit's profile, kit and rules
 * @param {{ className?: string }} [opts]
 */
export function armyListButton({ className } = {}) {
  return `<button type="button" data-army-list
    class="${className ?? "text-base leading-none text-wh-muted hover:text-wh-accent border border-wh-border px-2 py-1 rounded transition-colors"}"
    title="Army list" aria-label="Open the army list">&#128220;</button>`;
}

/**
 * A button that opens what the army has left to spend: its Channelling
 * dice, else how many single-use items and once-per-game rules; "" if none
 * @param {{ dice: number | null, uses: number | null }} left - null: it has
 *   none to spend
 */
export function spendButton({ dice, uses }) {
  if (dice === null && uses === null) return "";
  const label =
    dice !== null
      ? `${dice} Channelling dice left`
      : `${uses} left of your single-use items and rules`;
  return `<button type="button" data-spend
    class="text-xs leading-6 font-mono text-wh-accent hover:text-wh-text border border-wh-accent-dim px-1.5 sm:px-2 rounded transition-colors whitespace-nowrap"
    title="${label}" aria-label="${label}. Open the list">${dice !== null ? `&#127922; ${dice}` : `&#10022; ${uses}`}</button>`;
}
