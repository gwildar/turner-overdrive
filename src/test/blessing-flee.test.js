/**
 * Fleeing takes the Blessing of the Lady away: marking a unit Fleeing on
 * its combat card marks its Blessing lost (un-marking it doesn't give it
 * back; the Blessing toggle does)
 */
import { describe, it, expect } from "vitest";
import { defined } from "./typed.js";
import { getApp, loadArmy, startGame } from "./helpers.js";
import { renderGameScreen } from "../screens/game.js";
import { getAllSubPhases } from "../phases.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveBlessingGained,
  getBlessingLost,
  getBlessingGained,
} from "../state.js";

const KNIGHTS = "mounted-knights-of-the-realm.elpexdyx";
const GRAIL = "grail-knights.tzsbq";
const DAMSEL = "damsel.edzqkjv";

/**
 * The Choose & Fight step
 * @param {string} fixture
 * @param {(army: import("../types").Army) => void} [before]
 */
function fight(fixture, before = () => {}) {
  localStorage.clear();
  const army = loadArmy(fixture);
  startGame(army);
  before(army);
  savePhaseIndex(
    getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
  );
  renderGameScreen(army);
  return army;
}

/** @param {string} id @param {string} label - a unit's status toggle */
const toggle = (id, label) =>
  /** @type {HTMLElement} */ (
    defined(
      [...getApp().querySelectorAll(`[data-status-unit="${id}"]`)].find(
        (b) => b.textContent?.trim() === label,
      ),
    )
  ).click();

describe("fleeing takes the Blessing", () => {
  it("Bretonnia: Fleeing loses it; un-fleeing doesn't restore it; the toggle does", () => {
    fight("bretonnia");
    toggle(KNIGHTS, "Fleeing");
    expect(getBlessingLost().has(KNIGHTS)).toBe(true);
    toggle(KNIGHTS, "Fleeing");
    expect(getBlessingLost().has(KNIGHTS)).toBe(true);
    /** @type {HTMLElement} */ (
      defined(
        getApp().querySelector(
          `[data-blessing-unit="${KNIGHTS}"][data-blessing-action="restore"]`,
        ),
      )
    ).click();
    expect(getBlessingLost().has(KNIGHTS)).toBe(false);
  });

  it("a Grail Vow unit keeps it", () => {
    fight("bretonnia");
    toggle(GRAIL, "Fleeing");
    expect(getBlessingLost().has(GRAIL)).toBe(false);
  });

  it("a character joined to fleeing Knights keeps her own", () => {
    fight("bretonnia", () => saveCharacterAssignments({ [DAMSEL]: KNIGHTS }));
    toggle(KNIGHTS, "Fleeing");
    expect(getBlessingLost().has(DAMSEL)).toBe(false);
  });

  it("Exiles: not yet earned, nothing to lose, and still earnable; earned, lost", () => {
    /** @type {string[]} */
    let ids = [];
    fight("bretonnian-exiles", (army) => {
      ids = army.units
        .filter(
          (u) =>
            /Knight of the Realm/.test(u.name) || u.name.startsWith("Pegasus"),
        )
        .map((u) => u.id);
      saveBlessingGained(ids[1]);
    });
    const [unearned, earned] = ids;
    toggle(unearned, "Fleeing");
    expect(getBlessingLost().has(unearned)).toBe(false);
    saveBlessingGained(unearned);
    expect(getBlessingGained().has(unearned)).toBe(true);
    toggle(earned, "Fleeing");
    expect(getBlessingLost().has(earned)).toBe(true);
  });
});
