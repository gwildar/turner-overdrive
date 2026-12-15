import { renderPanel } from "../widgets/render.js";
import { MAGIC_STEPS } from "./special-rules-context.js";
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

/**
 * Bretonnian Pledges of Honour sworn in this army, for the Scoring step:
 * most win or lose Victory Points at the end of the battle.
 * @param {import("../types").Army} army
 * @returns {import("../types").PanelView | null}
 */
export function pledgesView(army) {
  /** @type {Map<string, { item: import("../types").ResolvedMagicItem, units: string[] }>} */
  const sworn = new Map();
  for (const unit of army.units)
    for (const item of unit.magicItems || []) {
      if (item?.type !== "pledge") continue;
      let pledge = sworn.get(item.name);
      if (!pledge) sworn.set(item.name, (pledge = { item, units: [] }));
      pledge.units.push(unit.name);
    }
  if (sworn.size === 0) return null;
  return {
    colour: "rules",
    title: "Pledges of Honour",
    rows: [...sworn.values()].map(({ item, units }) => ({
      unitId: `pledge:${item.name}`,
      name: item.name,
      icons: "",
      pills: [],
      lines: [
        { text: item.effect, tint: /** @type {const} */ ("muted") },
        { text: units.join(", ") },
      ],
      chips: [],
      bands: [],
      joined: [],
    })),
  };
}

/** @param {import("../types").Army} army */
export const renderPledgesContext = (army) => renderPanel(pledgesView(army));
