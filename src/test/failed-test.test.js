/**
 * An ability with one Leadership test a game (Waaagh!): failing it uses it
 * up, with no effect
 */
import { beforeEach, describe, expect, it } from "vitest";
import { importArmy, loadStoredArmy } from "../army.js";
import { armySpendables } from "../core/rules/spendables.js";
import { currentGame, saveRound } from "../state.js";
import { renderCommandAbilities } from "../steps/views/effects-panels.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import { getApp } from "./helpers.js";
import { defined } from "./typed.js";
import orcs from "./fixtures/nomadic-waaagh.owb.json";

const army = () => defined(loadStoredArmy());
const draw = () => {
  getApp().innerHTML = renderCommandAbilities(army());
  bindFormationControls(army(), draw);
};
/** The first Waaagh! on the panel: its controls' text */
const row = () =>
  defined(
    [...document.querySelectorAll("[data-effect-toggle], [data-use-unit]")]
      .find((b) => b.outerHTML.includes("Waaagh!"))
      ?.closest("div"),
  );
const labels = () =>
  [...row().querySelectorAll("button")].map((b) => b.textContent);
const tap = (/** @type {string} */ label) =>
  defined(
    [...row().querySelectorAll("button")].find((b) => b.textContent === label),
  ).click();
const used = () =>
  armySpendables(army(), currentGame())
    .flatMap((g) => g.spendables)
    .filter((s) => s.name === "Waaagh!")
    .flatMap((s) => s.used);

beforeEach(() => {
  localStorage.clear();
  // no test list has a character with it
  const list = structuredClone(orcs);
  Object.assign(list.characters[0], {
    id: "black-orc-warboss.test",
    name_en: "Black Orc Warboss",
  });
  importArmy(list);
  saveRound(2);
  draw();
});

describe("a Leadership test taken once a game", () => {
  it("failed: used this round, with no effect; tapped again, taken back", () => {
    expect(labels()).toEqual(["Passed?", "Failed?"]);
    tap("Failed?");
    expect(labels()).toEqual(["Failed ✗"]);
    expect(used()).toEqual([2]);
    expect(currentGame().activeEffects).toEqual([]);
    tap("Failed ✗");
    expect(labels()).toEqual(["Passed?", "Failed?"]);
    expect(used()).toEqual([]);
  });

  it("passed: it can't have failed too", () => {
    tap("Passed?");
    expect(labels()).toEqual(["Passed ✓"]);
    expect(used()).toEqual([2]);
  });

  it("in a later round, it isn't offered again", () => {
    tap("Failed?");
    saveRound(3);
    draw();
    expect(labels()).not.toContain("Failed?");
    expect(document.body.textContent).toContain("used in round 2");
  });
});
