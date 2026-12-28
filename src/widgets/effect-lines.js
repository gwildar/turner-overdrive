/**
 * The abilities and spells in effect on a unit, as reminder lines (each with ✕ to end it)
 */
import { escapeAttr } from "./chip.js";

/** @typedef {import("../state.js").ActiveEffect} ActiveEffect */

/** How long each kind of effect lasts, as the line says it */
const UNTIL = {
  turn: "until the end of the turn",
  "next-start": "until your next Start of Turn",
  "next-start-end": "until the end of your next Start of Turn",
  dispelled: "Remains in Play",
  moves: "until the unit moves",
  game: "for the rest of the game",
};

/**
 * Effects as reminder lines: ⚡ an ability, 🔮 a spell; ✕ ends one
 * @param {ActiveEffect[]} effects
 */
export function effectLines(effects) {
  if (effects.length === 0) return "";
  return `<div class="mt-1 space-y-0.5">${effects
    .map(
      (e) => `
    <div class="flex items-start gap-1.5 text-[11px] leading-snug rounded px-1.5 py-0.5 ${e.source === "spell" ? "bg-wh-magic/10 text-wh-magic" : "bg-wh-accent/10 text-wh-accent"}">
      <span aria-hidden="true">${e.source === "spell" ? "\u{1F52E}" : "⚡"}</span>
      <span class="flex-1"><span class="font-semibold">${e.name}:</span> <span class="text-wh-text">${e.effect}</span> <span class="text-wh-muted">· ${UNTIL[e.until]}</span></span>
      <button type="button" data-effect-end="${escapeAttr(e.id)}" class="text-wh-muted hover:text-wh-text" title="End ${escapeAttr(e.name)}" aria-label="End ${escapeAttr(e.name)}">✕</button>
    </div>`,
    )
    .join("")}</div>`;
}
