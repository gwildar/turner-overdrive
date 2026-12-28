/**
 * The combat card's casualty and Disrupted controls: tapped, they record
 * the change and redraw
 */
import {
  getCasualties,
  saveCasualties,
  saveDisrupted,
  saveBlunted,
  saveBlessingLost,
  saveBlessingGained,
  saveUnitStatus,
  saveTracked,
  saveActiveEffects,
} from "../../state.js";
import { loadStoredArmy } from "../../army.js";
import { bindLossFolds } from "../../scoring/views/losses.js";
import { bindEffectControls } from "./effects-panels.js";
import { dataOf } from "../../dom.js";
import { bindFormationModeButtons } from "../../core/views/formation-mode.js";
import { fleeingLosesBlessing } from "../../combat/rules/blessing.js";
import { withGazeRoll } from "../../core/rules/table-rolls.js";
import { recordUse } from "../../core/views/spend-control.js";
import { currentGame } from "../../state.js";

/**
 * Each button a selector finds: tapped, it acts, then the screen redraws
 * @param {string} selector
 * @param {(btn: HTMLButtonElement) => void} act
 * @param {() => void} redraw
 */
function onTap(selector, act, redraw) {
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll(selector)
  ).forEach((btn) =>
    btn.addEventListener("click", () => {
      act(btn);
      redraw();
    }),
  );
}

/**
 * A casualty stepper: models for a unit, Wounds for a single model
 * @param {HTMLButtonElement} btn
 */
function recordLoss(btn) {
  const id = dataOf(btn, "casualtyUnit");
  const max = Number(btn.dataset.max) || 1;
  const lost = getCasualties()[id] ?? 0;
  saveCasualties(
    id,
    Math.max(0, Math.min(lost + Number(btn.dataset.delta), max)),
  );
}

/**
 * A War Hydra's regrown Wounds: the Wounds it has now
 * @param {HTMLButtonElement} btn
 */
const regrow = (btn) =>
  saveCasualties(
    dataOf(btn, "regrowUnit"),
    Number(btn.dataset.max) - Number(btn.dataset.wounds),
  );

/**
 * Fleeing, Destroyed, Standard lost. A unit that flees loses the Blessing
 * of the Lady (un-fleeing doesn't give it back: its toggle does)
 * @param {import("../../types").Army} army
 * @param {HTMLButtonElement} btn
 */
function setStatus(army, btn) {
  const flag = /** @type {keyof import("../../types").UnitStatus} */ (
    btn.dataset.status
  );
  const id = dataOf(btn, "statusUnit");
  const on = btn.getAttribute("aria-pressed") !== "true";
  const unit = army.units.find((u) => u.id === id);
  if (
    flag === "fleeing" &&
    on &&
    unit &&
    fleeingLosesBlessing(army, unit, currentGame())
  )
    saveBlessingLost(id, true);
  saveUnitStatus(id, flag, on);
}

/** @param {HTMLButtonElement} btn */
function setBlessing(btn) {
  const id = dataOf(btn, "blessingUnit");
  const action = btn.dataset.blessingAction;
  if (action === "gain") saveBlessingGained(id);
  else saveBlessingLost(id, action === "lose");
}

/**
 * A blunted Lance reforms into Close Order, one model per complete rank
 * @param {HTMLButtonElement} btn
 */
const setBlunted = (btn) =>
  saveBlunted(
    dataOf(btn, "bluntedUnit"),
    btn.getAttribute("aria-pressed") === "true"
      ? null
      : Number(btn.dataset.reformWidth),
  );

/** @param {HTMLButtonElement} btn */
const setDisrupted = (btn) =>
  saveDisrupted(
    dataOf(btn, "disruptedUnit"),
    btn.getAttribute("aria-pressed") !== "true",
  );

/**
 * What changes a unit for the rest of the game: the count its button sets
 * @param {HTMLButtonElement} btn
 */
const setTracked = (btn) =>
  saveTracked(
    dataOf(btn, "trackedUnit"),
    dataOf(btn, "trackedKey"),
    Number(btn.dataset.count),
  );

/**
 * Casualty steppers, and Disrupted and Blunted toggles, on combat cards
 * @param {import("../../types").Army} army
 * @param {(army: import("../../types").Army) => void} rerender
 */
export function bindFormationControls(army, rerender) {
  const redraw = () => rerender(army);
  bindLossFolds();
  // the formation a unit is in (Open Order | Skirmish), from its card
  bindFormationModeButtons(redraw);
  // abilities and spells in effect: record, choose, target, end
  bindEffectControls(() => rerender(loadStoredArmy() ?? army));
  onTap("[data-casualty-unit]", recordLoss, redraw);
  // (the army read again: a unit may have gained a rule)
  const reread = () => rerender(loadStoredArmy() ?? army);
  onTap("[data-tracked-unit]", setTracked, reread);
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-gaze-unit]")
  ).forEach((sel) =>
    sel.addEventListener("change", () => {
      saveActiveEffects(
        withGazeRoll(dataOf(sel, "gazeUnit"), Number(sel.value), currentGame()),
      );
      reread();
    }),
  );
  onTap("[data-use-unit]", recordUse, redraw);
  onTap("[data-regrow-unit]", regrow, redraw);
  onTap("[data-status-unit]", (btn) => setStatus(army, btn), redraw);
  onTap("[data-blessing-unit]", setBlessing, redraw);
  onTap("[data-blunted-unit]", setBlunted, redraw);
  onTap("[data-disrupted-unit]", setDisrupted, redraw);
}
