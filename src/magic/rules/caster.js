import { LORES } from "../../data/spells.js";
import { currentGame } from "../../state.js";

/**
 * @param {import("../../types").Unit} caster
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function getKnownSpells(caster, game = currentGame()) {
  const selections = game.spellSelections;
  const unitSel = selections[caster.id] || {};
  const spells = [];

  // Auto-include all spells from bound lores (no selection needed)
  for (const loreKey of caster.lores || []) {
    const lore = LORES[loreKey];
    if (lore?.bound) {
      for (const spell of lore.spells) {
        spells.push({ ...spell, loreKey, loreName: lore.name });
      }
    }
  }

  // Include selected spells from non-bound lores
  for (const [key, selected] of Object.entries(unitSel)) {
    if (!selected) continue;
    const parts = key.split(":");
    if (parts.length < 3) continue;
    const loreKey = parts[0];
    const num = parts[1];
    const name = parts.slice(2).join(":");
    const lore = LORES[loreKey];
    if (!lore || lore.bound) continue;
    const spell = lore.spells.find(
      (s) => String(s.num) === num && s.name === name,
    );
    if (spell) spells.push({ ...spell, loreKey, loreName: lore.name });
  }

  return spells;
}
