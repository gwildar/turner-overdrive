/**
 * The Winds of Magic step of the setup, and the ploys in the game
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { find } from "../../dom.js";
import * as Nav from "../../navigate.js";
import { renderDeploymentScreen } from "../../screens/deployment.js";
import { renderScenarioSetupScreen } from "../../screens/scenario-setup.js";
import { renderWindsSetupScreen } from "../../screens/winds-setup.js";
import { renderSpellSelectionScreen } from "../../screens/spell-selection-screen.js";
import {
  currentGame,
  getPloys,
  getScenarioOptions,
  resetGame,
  savePhaseIndex,
  savePloys,
  saveScenarioOptions,
} from "../../state.js";
import { PLOYS } from "../../data/ploys.js";
import { leftToSpend } from "../../core/rules/spendables.js";
import { ploysToDraw, ployUsedNow } from "../../core/rules/ploys.js";
import { openSpendSheet } from "../../tools/spend-sheet.js";
import { getApp, loadArmy } from "../helpers.js";

/** @type {import("../../types").Army} */
let army;
const choose = (
  /** @type {import("../../state/types").ScenarioOptions["winds"]} */ winds,
) => saveScenarioOptions({ ...getScenarioOptions(), winds });
/** @param {number} roll */
const draw = (roll) => {
  const list = /** @type {HTMLSelectElement} */ (
    find(getApp(), "[data-ploy-draw]")
  );
  list.value = `${roll}`;
  list.dispatchEvent(new Event("change", { bubbles: true }));
};
/** @param {number} i @param {string} what @param {ParentNode} root */
const tapPloy = (i, what, root = getApp()) =>
  find(root, `[data-ploy="${i}"][data-ploy-do=${what}]`).click();

beforeEach(() => {
  localStorage.clear();
  army = loadArmy("dark-elves");
  vi.spyOn(Nav, "navigate").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  document.getElementById("spend-sheet")?.remove();
});

describe("the step", () => {
  it.each([
    // the dice before spells, ploys after
    ["none", "/spell-selection", "/spell-selection"],
    ["channelling", "/winds-of-magic", "/spell-selection"],
    ["ploys", "/spell-selection", "/winds-of-magic"],
  ])("with %s: Next goes to %s, and Back to %s", (winds, next, back) => {
    renderScenarioSetupScreen(army);
    find(getApp(), `[name=winds][value=${winds}]`).click();
    find(getApp(), "#next-btn").click();
    expect(Nav.navigate).toHaveBeenLastCalledWith(next);
    renderDeploymentScreen(army);
    expect(find(getApp(), "header").textContent.includes("Magic")).toBe(
      winds !== "none",
    );
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenLastCalledWith(back);
  });

  it("is skipped with Channelling and no Wizard", () => {
    choose("channelling");
    army.units.forEach((u) => {
      u.wizardLevel = undefined;
      u.isCaster = false;
    });
    renderDeploymentScreen(army);
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenLastCalledWith("/scenario-setup");
  });

  it("enters a Wizard's dice", () => {
    choose("channelling");
    renderWindsSetupScreen(army);
    find(getApp(), '[data-by="1"]').click();
    find(getApp(), '[data-by="1"]').click();
    find(getApp(), '[data-by="-1"]').click();
    expect(find(getApp(), "[data-counter-value]").textContent).toBe("1");
    expect(leftToSpend(army, currentGame()).dice).toBe(1);
  });

  it("adds ploys up to six, within each one's limit, and removes one", () => {
    choose("ploys");
    renderWindsSetupScreen(army);
    draw(2);
    expect(ploysToDraw(currentGame()).map((p) => p.roll)).not.toContain(2);
    for (let i = 0; i < 5; i++) draw(7);
    expect(getApp().querySelector("[data-ploy-draw]")).toBeNull();
    expect(getApp().querySelector("[data-ploy-do=use]")).toBeNull();
    tapPloy(0, "remove");
    expect(getPloys().map((p) => p.roll)).toEqual([7, 7, 7, 7, 7]);
    expect(getApp().querySelector("[data-ploy-draw]")).not.toBeNull();
  });
});

describe("in the game", () => {
  beforeEach(() => {
    choose("ploys");
    savePloys([{ roll: 5 }, { roll: 11 }]);
  });
  const sheet = () => find(document, "#spend-sheet");

  it("uses a ploy, says so for that phase alone, and takes it back", () => {
    openSpendSheet();
    tapPloy(1, "use", sheet());
    expect(leftToSpend(army, currentGame()).ploys).toBe(1);
    expect(sheet().textContent).toContain("You've used your ploy");
    savePhaseIndex(12);
    expect(ployUsedNow(currentGame())).toBe(false);
    tapPloy(1, "use", sheet());
    expect(getPloys()).toEqual([{ roll: 5 }, { roll: 11 }]);
  });

  it("a new game clears them", () => {
    resetGame();
    expect(getPloys()).toEqual([]);
  });

  it("has a ploy for each 2D6 roll", () => {
    expect(PLOYS.map((p) => p.roll)).toEqual([
      2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });
});

it("a Wizard can spend a die while its spells are chosen", () => {
  choose("channelling");
  renderSpellSelectionScreen(army);
  expect(find(getApp(), "header [data-spend]").textContent).toContain("0");
  choose("ploys");
  renderSpellSelectionScreen(army);
  expect(getApp().querySelector("header [data-spend]")).toBeNull();
});
