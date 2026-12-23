/**
 * Which Lores of Magic a Wizard knows spells from: its lores to choose from,
 * how many it chooses, and those chosen (in the list or on Select Spells)
 */
import { LORES } from "../../data/spells.js";

/** @typedef {{ options: string[], count: number, chosen: string[] }} LoreChoice */

/**
 * @param {import("../../types").Unit} caster
 * @returns {LoreChoice}
 */
export function loreChoice(caster) {
  const options = caster.lores.filter((l) => LORES[l] && !LORES[l].bound);
  const count = Math.min(
    caster.spellSelectionMode?.loreCount ?? 1,
    options.length,
  );
  const picked = caster.chosenLores ?? [caster.activeLore ?? ""];
  const chosen =
    count === options.length
      ? options
      : picked.filter((l) => options.includes(l)).slice(0, count);
  return { options, count, chosen };
}

/**
 * The lores chosen once one is tapped: added, the oldest going when that's
 * too many. A Wizard of several lores takes a chosen one off by tapping it
 * @param {LoreChoice} choice
 * @param {string} lore
 * @returns {string[]}
 */
export function pickLore({ count, chosen }, lore) {
  const others = chosen.filter((l) => l !== lore);
  if (count > 1 && others.length < chosen.length) return others;
  return [...others, lore].slice(-count);
}
