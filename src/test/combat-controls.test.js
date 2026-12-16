/**
 * The combat card's controls, clicked in the rendered step: each reaches
 * the state it changes (the binders in steps/views/formation-controls.js)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { defined } from "./typed.js";
import { getApp, loadArmy, startGame } from "./helpers.js";
import { renderGameScreen } from "../screens/game.js";
import { getAllSubPhases } from "../phases.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  getCasualties,
  getUnitStatuses,
  getBlessingLost,
  getFormationModes,
  getDisruptedUnits,
} from "../state.js";

const KNIGHTS = "mounted-knights-of-the-realm.elpexdyx";
const DAMSEL = "damsel.edzqkjv";

/** The Choose & Fight step, the Damsel with the Knights of the Realm */
function fight() {
  localStorage.clear();
  const army = loadArmy("bretonnia");
  startGame(army);
  saveCharacterAssignments({ [DAMSEL]: KNIGHTS });
  savePhaseIndex(
    getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
  );
  renderGameScreen(army);
}

/**
 * A button in a card (re-found after each click: the step rerenders)
 * @param {string} card - the card's unit
 * @param {string} selector
 * @param {string} [text]
 */
const button = (card, selector, text) =>
  /** @type {HTMLElement} */ (
    defined(
      [
        ...getApp().querySelectorAll(
          `[data-card="${card}"] > :not([data-joined]) ${selector}, [data-card="${card}"] > ${selector}`,
        ),
      ].find((b) => !text || (b.textContent ?? "").includes(text)),
    )
  );

describe("combat card controls", () => {
  beforeEach(fight);

  it("a casualty: the unit's minus takes a model", () => {
    button(KNIGHTS, "[data-casualty-unit][data-delta='1']").click();
    expect(getCasualties()[KNIGHTS]).toBe(1);
  });

  it("a joined character's Wounds: its own minus", () => {
    button(DAMSEL, "[data-casualty-unit][data-delta='1']").click();
    expect(getCasualties()[DAMSEL]).toBe(1);
  });

  it("Fleeing, Destroyed and Standard lost", () => {
    for (const [label, flag] of [
      ["Fleeing", "fleeing"],
      ["Destroyed", "destroyed"],
      ["Standard lost", "standardLost"],
    ]) {
      button(KNIGHTS, "[data-status-unit]", label).click();
      expect(getUnitStatuses()[KNIGHTS]?.[flag]).toBe(true);
    }
  });

  it("a joined character's Slain", () => {
    button(DAMSEL, "[data-status-unit]", "Slain").click();
    expect(getUnitStatuses()[DAMSEL]?.destroyed).toBe(true);
  });

  it("the Blessing: lost, then undone", () => {
    button(KNIGHTS, "[data-blessing-action='lose']").click();
    expect(getBlessingLost().has(KNIGHTS)).toBe(true);
    button(KNIGHTS, "[data-blessing-action='restore']").click();
    expect(getBlessingLost().has(KNIGHTS)).toBe(false);
  });

  it("the formation switch", () => {
    button(KNIGHTS, "[data-formation-mode='close-order']").click();
    expect(getFormationModes()[KNIGHTS]).toBe("close-order");
  });

  it("Disrupted, on a unit in ranks", () => {
    const bowmen = defined(
      [...getApp().querySelectorAll("[data-disrupted-unit]")].at(0),
    );
    const id = defined(bowmen.getAttribute("data-disrupted-unit"));
    /** @type {HTMLElement} */ (bowmen).click();
    expect(getDisruptedUnits().has(id)).toBe(true);
  });
});
