/**
 * The combat card's casualty and Disrupted controls: tapped, they record
 * the change and redraw
 */
import {
  getCasualties,
  saveCasualties,
  saveDisrupted,
  saveBlunted,
  saveFormationMode,
  saveBlessingLost,
  saveBlessingGained,
  saveUnitStatus,
} from "../../state.js";
import { bindLossFolds } from "../../scoring/views/losses.js";
import { bindEffectControls } from "./effects-panels.js";
import { dataOf } from "../../dom.js";
import { fleeingLosesBlessing } from "../../combat/rules/blessing.js";

/**
 * Casualty steppers, and Disrupted and Blunted toggles, on combat cards
 * @param {import("../../types").Army} army
 * @param {(army: import("../../types").Army) => void} rerender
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
      const flag = /** @type {keyof import("../../types").UnitStatus} */ (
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
