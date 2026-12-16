/**
 * Which magic items matter at a step of your turn, or a phase of your
 * opponent's
 */
import { MAGIC_STEPS } from "../context/special-rules-context.js";
import { itemTypeEntry } from "../data/item-types.js";

/**
 * Whether an item matters at a step of your turn (subPhaseId), or in a
 * phase of your opponent's (subPhaseId null)
 * @param {any} item
 * @param {import("../types").PhaseId} phaseId
 * @param {string | null} subPhaseId
 */
export function itemShownAt(item, phaseId, subPhaseId) {
  if (!item.phases?.includes(phaseId)) return false;
  if (
    subPhaseId &&
    item.subPhases &&
    !item.subPhases.includes(/** @type {any} */ (subPhaseId))
  )
    return false;
  if (subPhaseId && item.opponentOnly) return false;
  if (!subPhaseId && item.yourTurnOnly) return false;
  // your casting steps list a caster's arcane items with its spells
  if (
    subPhaseId &&
    itemTypeEntry(item.type)?.withSpells &&
    [.../** @type {string[]} */ (MAGIC_STEPS), "choose-fight"].includes(
      subPhaseId,
    )
  )
    return false;
  // e.g. a charge item that also fights: not in the opponent's Movement
  if (!subPhaseId && item.yourTurnPhases?.includes(phaseId)) return false;
  if (phaseId === "shooting" && !relevantToShooting(item, subPhaseId))
    return false;
  return true;
}

/**
 * Which items to show in a Shooting phase: in yours, weapons, banners and
 * bound spells; in the opponent's, defensive items only (no weapons or
 * poison, unless they also give Magic Resistance).
 * @param {import("../types").ResolvedMagicItem} item
 * @param {string | null} subPhaseId
 * @returns {boolean}
 */
function relevantToShooting(item, subPhaseId) {
  const effect = item.effect?.toLowerCase() ?? "";
  if (!subPhaseId)
    return !(
      (item.type === "weapon" || effect.includes("poisoned attacks")) &&
      !item.mr
    );
  return (
    item.type === "weapon" || item.type === "banner" || Boolean(item.boundSpell)
  );
}
