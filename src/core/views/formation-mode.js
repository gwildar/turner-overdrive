/**
 * The formation-mode buttons (Open Order, Skirmish…): on the Formations
 * screen and on each unit's card in the game
 */
import { saveFormationMode } from "../../state.js";
import { dataOf } from "../../dom.js";

/**
 * Tapping one saves the unit's formation, then redraws
 * @param {() => void} rerender
 */
export function bindFormationModeButtons(rerender) {
  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-formation-mode]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveFormationMode(dataOf(btn, "unit"), dataOf(btn, "formationMode"));
      rerender();
    });
  });
}
