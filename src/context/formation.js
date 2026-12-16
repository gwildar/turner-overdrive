/**
 * A unit's formation now: its width (Formations screen), the characters in
 * its ranks, casualties and disruption this game, and the Rank Bonus that
 * gives. Also the combat card's casualty and Disrupted controls.
 */
import {
  getFormations,
  getCasualties,
  getDisruptedUnits,
  getBlunted,
  saveCasualties,
  saveDisrupted,
  saveBlunted,
  saveFormationMode,
  saveBlessingLost,
  saveBlessingGained,
  saveUnitStatus,
} from "../state.js";
import {
  rankRules,
  blockRanks,
  lanceRanks,
  joinsRanks,
  casualtiesBefore,
  widestAtBestBonus,
} from "../utils/ranks.js";
import { bindLossFolds } from "./losses.js";
import { formationNow } from "../utils/formations.js";
import { bindEffectControls } from "../views/effects-panels.js";
import { dataOf } from "../dom.js";
import { fleeingLosesBlessing } from "./blessing.js";

/**
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} [joined] - characters with the unit
 * @param {{ atStart?: boolean }} [opts] - atStart: as deployed, before any
 *   casualties, disruption or blunting (the Formations screen)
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
  const disrupted = !atStart && getDisruptedUnits().has(unit.id);
  // the formation chosen: a unit that may form a Lance starts in one
  const formation = formationNow(unit);
  const chosen = formation === "lance" ? "lance" : "ranks";
  // a blunted Lance reformed into Close Order: that many wide from then on
  const bluntedWidth =
    !atStart && chosen === "lance" ? (getBlunted()[unit.id] ?? null) : null;
  const mode = chosen === "lance" && bluntedWidth == null ? "lance" : "ranks";
  // a big base in the middle (a Cauldron of Blood, a Screaming Bell): in
  // ranks only, and never wider than the unit
  const bigBase = joined.find((c) => c.mount?.footprint)?.mount;
  const block =
    mode === "ranks" && bigBase?.footprint
      ? { name: bigBase.name, ...bigBase.footprint }
      : null;
  const width = Math.max(
    bluntedWidth ?? getFormations()[unit.id] ?? rules.perRank,
    block?.files ?? 1,
  );

  /** @type {(n: number) => number} */
  const bonusAt =
    mode === "lance"
      ? (n) => lanceRanks(n, rules).bonus
      : (n) => blockRanks(n, width, rules, block).bonus;
  const shape =
    mode === "lance"
      ? lanceRanks(models, rules)
      : blockRanks(models, width, rules, block);
  // a Lance of Unit Strength 5+ claims +1 combat result
  const perModel = unit.strength ? (unit.unitStrength ?? 0) / unit.strength : 0;
  const lanceBonus = mode === "lance" && models * perModel >= 5 ? 1 : 0;
  return {
    ...rules,
    formation,
    mode,
    blunted: bluntedWidth != null,
    width,
    startModels,
    models,
    lost,
    charactersInRanks,
    ranks: shape.ranks,
    rankSizes: shape.sizes,
    countingRanks: shape.counting,
    // a Lance's complete ranks: how wide it reforms if blunted
    completeRanks:
      mode === "lance" ? lanceRanks(models, rules).complete : shape.ranks,
    disrupted,
    bonus: disrupted ? 0 : shape.bonus,
    lanceBonus,
    casualtiesBeforeDrop: casualtiesBefore(models, bonusAt),
    widestAtBest: widestAtBestBonus(models, rules, block),
    block,
  };
}

/**
 * Casualty steppers, and Disrupted and Blunted toggles, on combat cards
 * @param {import("../types").Army} army
 * @param {(army: import("../types").Army) => void} rerender
 */
export function bindFormationControls(army, rerender) {
  bindLossFolds();
  // the formation a unit is in (Open Order | Skirmish), from its card
  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-formation-mode]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveFormationMode(dataOf(btn, "unit"), dataOf(btn, "formationMode"));
      rerender(army);
    });
  });
  // abilities and spells in effect: record, choose, target, end
  bindEffectControls(() => rerender(army));
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-casualty-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = dataOf(btn, "casualtyUnit");
      // models for a unit, Wounds for a single model
      const max = Number(btn.dataset.max) || 1;
      const lost = getCasualties()[id] ?? 0;
      saveCasualties(
        id,
        Math.max(0, Math.min(lost + Number(btn.dataset.delta), max)),
      );
      rerender(army);
    });
  });

  // a War Hydra's regrown Wounds: the Wounds it has now
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-regrow-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveCasualties(
        dataOf(btn, "regrowUnit"),
        Number(btn.dataset.max) - Number(btn.dataset.wounds),
      );
      rerender(army);
    });
  });

  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-status-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const flag = /** @type {keyof import("../types").UnitStatus} */ (
        btn.dataset.status
      );
      const id = dataOf(btn, "statusUnit");
      const on = btn.getAttribute("aria-pressed") !== "true";
      // a unit that flees loses the Blessing of the Lady (un-fleeing
      // doesn't give it back: its toggle does)
      const unit = army.units.find((u) => u.id === id);
      if (flag === "fleeing" && on && unit && fleeingLosesBlessing(army, unit))
        saveBlessingLost(id, true);
      saveUnitStatus(id, flag, on);
      rerender(army);
    });
  });

  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-blessing-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = dataOf(btn, "blessingUnit");
      const action = btn.dataset.blessingAction;
      if (action === "gain") saveBlessingGained(id);
      else saveBlessingLost(id, action === "lose");
      rerender(army);
    });
  });

  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-blunted-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const blunted = btn.getAttribute("aria-pressed") === "true";
      // reforms into Close Order, one model per complete rank of the Lance
      saveBlunted(
        dataOf(btn, "bluntedUnit"),
        blunted ? null : Number(btn.dataset.reformWidth),
      );
      rerender(army);
    });
  });
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-disrupted-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveDisrupted(
        dataOf(btn, "disruptedUnit"),
        btn.getAttribute("aria-pressed") !== "true",
      );
      rerender(army);
    });
  });
}
