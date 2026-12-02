import { panel } from "./panel.js";
import { MAGIC_STEPS } from "./special-rules-context.js";
import { subPhaseIdsFor } from "../phases.js";
import { TEMPLATE_SPELL_NAMES, spellTemplateSize } from "../data/spells.js";
import { blastTemplateButton } from "../tools/launchers.js";

/**
 * Template shortcuts for a bound spell that uses one (Ring of Doom → Doombolt)
 * @param {import("../types").ResolvedMagicItem} item
 * @returns {string}
 */
function boundSpellTemplateButtons(item) {
  if (!/bound spell/i.test(item.effect ?? "")) return "";
  return TEMPLATE_SPELL_NAMES.filter((name) => item.effect.includes(name))
    .map((name) => blastTemplateButton({ size: spellTemplateSize(name) }))
    .join("");
}

/**
 * The army's items that matter now, each with the units that carry it.
 * `subPhaseId` is your step, or null in the opponent's turn. Items say when
 * they apply (phases, steps, your turn or theirs); `include` narrows further.
 * @param {import("../types").Army} army
 * @param {import("../types").PhaseId} phaseId
 * @param {string | null} subPhaseId
 * @param {(item: any) => boolean} include
 * @returns {{ item: any, units: string[] }[]}
 */
function itemsInPlay(army, phaseId, subPhaseId, include) {
  const grouped = new Map();
  for (const unit of army.units) {
    for (const item of unit.magicItems || []) {
      if (!item || !include(item)) continue;
      if (!itemShownAt(item, phaseId, subPhaseId)) continue;
      if (!grouped.has(item.name)) grouped.set(item.name, { item, units: [] });
      const { units } = grouped.get(item.name);
      if (!units.includes(unit.name)) units.push(unit.name);
    }
  }
  return [...grouped.values()];
}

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
    !subPhaseIdsFor(/** @type {any} */ (subPhaseId)).some((id) =>
      item.subPhases.includes(id),
    )
  )
    return false;
  if (subPhaseId && item.opponentOnly) return false;
  if (!subPhaseId && item.yourTurnOnly) return false;
  // your casting steps list a caster's arcane items with its spells
  if (
    subPhaseId &&
    item.type === "arcane-item" &&
    [.../** @type {string[]} */ (MAGIC_STEPS), "choose-fight"].some((id) =>
      subPhaseIdsFor(/** @type {any} */ (subPhaseId)).includes(
        /** @type {any} */ (id),
      ),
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
    item.type === "weapon" ||
    item.type === "banner" ||
    effect.includes("bound spell")
  );
}

/**
 * @param {import("../types").Army} army
 * @param {import("../types").PhaseId} phaseId
 * @param {string | null} subPhaseId
 * @returns {string}
 */
export function renderMagicItemsContext(army, phaseId, subPhaseId) {
  const entries = itemsInPlay(
    army,
    phaseId,
    subPhaseId,
    (item) =>
      item.type !== "virtue" &&
      (phaseId !== "shooting" || relevantToShooting(item, subPhaseId)),
  );
  if (entries.length === 0) return "";
  return panel(
    "magic",
    "Magic Items",
    `<div class="space-y-2">
      ${entries
        .map(
          ({ item, units }) => `
        <div class="p-2 rounded bg-wh-card text-sm">
          <span class="text-wh-accent font-semibold">${item.name}</span>
          <span class="text-xs text-wh-muted ml-1">${item.type}</span>
          ${boundSpellTemplateButtons(item)}
          <p class="text-wh-muted text-xs mt-1">${item.effect}</p>
          <p class="text-wh-text text-xs mt-1">${units.join(", ")}</p>
        </div>`,
        )
        .join("")}
    </div>`,
  );
}

/**
 * Bretonnian Virtues (kept apart from magic items)
 * @param {import("../types").Army} army
 * @param {import("../types").PhaseId} phaseId
 * @param {string | null} subPhaseId
 * @returns {string}
 */
export function renderVirtuesContext(army, phaseId, subPhaseId) {
  const entries = itemsInPlay(
    army,
    phaseId,
    subPhaseId,
    (item) => item.type === "virtue",
  );
  if (entries.length === 0) return "";
  return panel(
    "virtues",
    "Virtues",
    `<div class="space-y-2">
      ${entries
        .map(
          ({ item, units }) => `
        <div class="p-2 rounded bg-wh-card text-sm">
          <span class="text-wh-accent font-semibold">${item.name}</span>
          <p class="text-wh-muted text-xs mt-1">${item.effect}</p>
          <p class="text-wh-text text-xs mt-1">${units.join(", ")}</p>
        </div>`,
        )
        .join("")}
    </div>`,
  );
}

/**
 * Bretonnian Pledges of Honour sworn in this army, for the Scoring step:
 * most win or lose Victory Points at the end of the battle.
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderPledgesContext(army) {
  /** @type {Map<string, { item: import("../types").ResolvedMagicItem, units: string[] }>} */
  const sworn = new Map();
  for (const unit of army.units)
    for (const item of unit.magicItems || []) {
      if (item?.type !== "pledge") continue;
      let pledge = sworn.get(item.name);
      if (!pledge) sworn.set(item.name, (pledge = { item, units: [] }));
      pledge.units.push(unit.name);
    }
  if (sworn.size === 0) return "";
  return panel(
    "rules",
    "Pledges of Honour",
    `<div class="space-y-2">
      ${[...sworn.values()]
        .map(
          ({ item, units }) => `
        <div class="p-2 rounded bg-wh-card text-sm">
          <span class="text-wh-accent font-semibold">${item.name}</span>
          <p class="text-wh-muted text-xs mt-1">${item.effect}</p>
          <p class="text-wh-text text-xs mt-1">${units.join(", ")}</p>
        </div>`,
        )
        .join("")}
    </div>`,
  );
}
