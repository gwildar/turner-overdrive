/**
 * Each step of your turn declares its panels and when it shows
 * (phases.js); game.js names no step
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { loadArmy } from "./helpers.js";
import { getAllSubPhases } from "../phases.js";
import { stepShown, PANELS } from "../steps/views/panels.js";
import { saveRound } from "../state.js";

beforeEach(() => localStorage.clear());

/** @param {import("../types").Army} army */
const visible = (army) =>
  getAllSubPhases()
    .filter(({ subPhase }) => stepShown(army, subPhase))
    .map(({ subPhase }) => subPhase.id);

const ALL = [
  "start-of-turn",
  "command",
  "conjuration",
  "rally",
  "declare-charges",
  "compulsory-moves",
  "remaining-moves",
  "shoot",
  "reserve-moves",
  "choose-fight",
  "scoring",
];
/** @param {string[]} out */
const without = (...out) => ALL.filter((id) => !out.includes(id));

describe("the steps an army shows", () => {
  it.each([
    [1, "trolls", without("reserve-moves")],
    [1, "bretonnian-exiles", ALL],
    [1, "lizardmen", without("start-of-turn", "reserve-moves")],
    [1, "wood-elves", without("start-of-turn")],
    [1, "grand-cathay", without("start-of-turn")],
    [1, "vampire-counts", without("start-of-turn", "rally")],
    [2, "trolls", without("reserve-moves")],
    [2, "lizardmen", without("start-of-turn", "reserve-moves")],
    [2, "wood-elves", ALL],
    [2, "grand-cathay", ALL],
    [2, "vampire-counts", without("start-of-turn", "rally")],
  ])("round %i, %s", (round, name, steps) => {
    saveRound(round);
    expect(visible(loadArmy(name))).toEqual(steps);
  });
});

describe("steps declare their panels", () => {
  it("every panel a step names exists", () => {
    const missing = getAllSubPhases().flatMap(({ subPhase }) =>
      (subPhase.panels ?? [])
        .filter((p) => !PANELS[p.id])
        .map((p) => `${subPhase.id}: ${p.id}`),
    );
    expect(missing).toEqual([]);
  });

  it("game.js names no step", () => {
    const game = fs.readFileSync("src/screens/game.js", "utf8");
    expect(game).not.toMatch(
      /"(start-of-turn|command|conjuration|rally|declare-charges|compulsory-moves|remaining-moves|shoot|reserve-moves|choose-fight|scoring)"/,
    );
  });
});
