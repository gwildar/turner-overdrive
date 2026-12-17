import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as Nav from "../../navigate.js";
import { renderGameScreen } from "../../screens/game.js";
import { renderOpponentTurnScreen } from "../../screens/opponent-turn.js";
import { loadArmy, startGame, getApp } from "../helpers.js";
import {
  saveFirstTurn,
  saveIsOpponentTurn,
  savePhaseIndex,
  saveRound,
} from "../../state.js";
import { getAllSubPhases, PHASES } from "../../phases.js";

// Crossing between your turn and your opponent's: the round goes up when
// the player who went first starts again, and down going back past it
describe("turn boundaries", () => {
  let army;
  let navigate;
  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
    saveRound(2);
    navigate = vi.spyOn(Nav, "navigate").mockImplementation(() => {});
  });
  afterEach(() => navigate.mockRestore());

  const lastYour = getAllSubPhases().length - 1;
  const click = (id) => find(getApp(), `#${id}`).click();
  const yourTurnAt = (idx) => {
    saveIsOpponentTurn(false);
    savePhaseIndex(idx);
    renderGameScreen(army);
  };
  const theirTurnAt = (idx) => {
    saveIsOpponentTurn(true);
    savePhaseIndex(idx);
    renderOpponentTurnScreen(army);
  };

  it.each(
    /** @type {[import("../../state/types").FirstTurn, string][]} */ ([
      ["you", "/opponent/2/strategy"],
      ["opponent", "/opponent/3/strategy"],
    ]),
  )("end of your turn, %s first", (first, path) => {
    saveFirstTurn(first);
    yourTurnAt(lastYour);
    click("next-btn");
    expect(navigate).toHaveBeenCalledWith(path);
  });

  it.each(
    /** @type {[import("../../state/types").FirstTurn, number][]} */ ([
      ["you", 3],
      ["opponent", 2],
    ]),
  )("end of their turn, %s first: round %i", (first, round) => {
    saveFirstTurn(first);
    theirTurnAt(PHASES.length - 1);
    click("next-btn");
    expect(navigate.mock.calls[0][0]).toMatch(new RegExp(`^/game/${round}/`));
  });

  it.each(
    /** @type {[import("../../state/types").FirstTurn, string][]} */ ([
      ["you", "/opponent/1/scoring"],
      ["opponent", "/opponent/2/scoring"],
    ]),
  )("back from the start of your turn, %s first", (first, path) => {
    saveFirstTurn(first);
    yourTurnAt(0);
    click("prev-btn");
    expect(navigate).toHaveBeenCalledWith(path);
  });

  it.each(
    /** @type {[import("../../state/types").FirstTurn, number][]} */ ([
      ["you", 2],
      ["opponent", 1],
    ]),
  )("back from the start of their turn, %s first: round %i", (first, round) => {
    saveFirstTurn(first);
    theirTurnAt(0);
    click("prev-btn");
    expect(navigate.mock.calls[0][0]).toMatch(new RegExp(`^/game/${round}/`));
  });

  it("within a turn the round stays", () => {
    saveFirstTurn("you");
    yourTurnAt(1);
    click("next-btn");
    expect(navigate.mock.calls[0][0]).toMatch(/^\/game\/2\//);
    navigate.mockClear();
    theirTurnAt(1);
    click("next-btn");
    expect(navigate.mock.calls[0][0]).toMatch(/^\/opponent\/2\//);
  });
});
