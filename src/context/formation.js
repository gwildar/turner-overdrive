/**
 * A unit's formation now: its width (Formations screen), the characters in
 * its ranks, casualties and disruption this game, and the Rank Bonus that
 * gives. Also the combat card's casualty and Disrupted controls.
 */
import {
  getFormations,
  getCasualties,
  getDisruptedUnits,
  saveCasualties,
  saveDisrupted,
} from "../state.js";
import {
  rankRules,
  rankBonus,
  joinsRanks,
  casualtiesBeforeBonusDrops,
  widestAtBestBonus,
} from "../utils/ranks.js";

/**
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} [joined] - characters with the unit
 * @param {{ atStart?: boolean }} [opts] - atStart: as deployed, before any
 *   casualties or disruption (the Formations screen)
 * @returns {import("../types").Formation | null} null for units that can't
 *   claim a Rank Bonus (monsters, war machines, skirmishers, characters)
 */
export function formationOf(unit, joined = [], { atStart = false } = {}) {
  const rules = rankRules(unit);
  if (!rules) return null;
  const charactersInRanks = joined.filter((c) => joinsRanks(c, unit)).length;
  const startModels = (unit.strength ?? 1) + charactersInRanks;
  // casualties come from the rank and file; characters aren't tracked
  const lost = atStart
    ? 0
    : Math.min(getCasualties()[unit.id] ?? 0, unit.strength ?? 1);
  const models = startModels - lost;
  const width = getFormations()[unit.id] ?? rules.perRank;
  const disrupted = !atStart && getDisruptedUnits().has(unit.id);
  const { ranks, counting, bonus } = rankBonus(models, width, rules);
  return {
    ...rules,
    width,
    startModels,
    models,
    lost,
    charactersInRanks,
    ranks,
    countingRanks: counting,
    disrupted,
    bonus: disrupted ? 0 : bonus,
    casualtiesBeforeDrop: casualtiesBeforeBonusDrops(models, width, rules),
    widestAtBest: widestAtBestBonus(models, rules),
  };
}

/**
 * Casualty steppers and Disrupted toggles on combat cards
 * @param {import("../types").Army} army
 * @param {(army: import("../types").Army) => void} rerender
 */
export function bindFormationControls(army, rerender) {
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-casualty-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const unit = army.units.find((u) => u.id === btn.dataset.casualtyUnit);
      if (!unit) return;
      const lost = getCasualties()[unit.id] ?? 0;
      const next = lost + Number(btn.dataset.delta);
      saveCasualties(unit.id, Math.max(0, Math.min(next, unit.strength ?? 1)));
      rerender(army);
    });
  });
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-disrupted-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveDisrupted(
        btn.dataset.disruptedUnit,
        btn.getAttribute("aria-pressed") !== "true",
      );
      rerender(army);
    });
  });
}
