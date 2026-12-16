import { testArmy } from "../typed.js";
import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as Nav from "../../navigate.js";
import { renderOpponentTurnScreen } from "../../screens/opponent-turn.js";
import { loadArmy, startGame, getApp } from "../helpers.js";
import { saveIsOpponentTurn, savePhaseIndex } from "../../state.js";

describe("Opponent Turn Screen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
    saveIsOpponentTurn(true);
    savePhaseIndex(0);
  });

  it("shows Opponent badge", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().textContent).toContain("Opponent");
  });

  it('shows "Opponent\'s Turn" label', () => {
    renderOpponentTurnScreen(army);
    expect(getApp().textContent).toContain("Opponent's Turn");
  });

  it("shows round counter", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().textContent).toContain("Round 1");
  });

  it("shows Strategy Phase as first phase", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().textContent).toContain("Strategy Phase");
  });

  it("shows phase count", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().textContent).toContain("Phase 1 of 5");
  });

  it("shows Previous and Next buttons", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().querySelector("#prev-btn")).toBeTruthy();
    expect(getApp().querySelector("#next-btn")).toBeTruthy();
  });

  it("shows End Turn on last phase", () => {
    savePhaseIndex(4); // Scoring phase (last)
    renderOpponentTurnScreen(army);
    expect(find(getApp(), "#next-btn").textContent).toContain("End Turn");
  });

  it("puts the Opp badge after the round, on the left", () => {
    renderOpponentTurnScreen(army);
    const badge = [...getApp().querySelectorAll("header span")].find(
      (el) => el.textContent === "Opp",
    );
    expect(badge?.previousElementSibling?.textContent).toBe("Round 1");
    expect(badge?.parentElement?.querySelector("#new-game-btn")).toBeNull();
  });

  it("shows New Game button", () => {
    renderOpponentTurnScreen(army);
    expect(getApp().querySelector("#new-game-btn")).toBeTruthy();
  });

  it("has no Old World Builder link", () => {
    renderOpponentTurnScreen(army);
    expect(
      getApp().querySelector('a[href*="old-world-builder.com"]'),
    ).toBeNull();
  });

  it("does not show Arch-Lightning Rod during opponent strategy phase", () => {
    const lizardArmy = loadArmy("lizardmen");
    startGame(lizardArmy);
    saveIsOpponentTurn(true);
    savePhaseIndex(0); // strategy phase
    renderOpponentTurnScreen(lizardArmy);
    expect(getApp().textContent).not.toContain("Arch-Lightning Rod");
  });

  it("does not show Invocation of Nehek during opponent strategy phase", () => {
    const vcArmy = loadArmy("vampire-counts");
    startGame(vcArmy);
    saveIsOpponentTurn(true);
    savePhaseIndex(0); // strategy phase
    renderOpponentTurnScreen(vcArmy);
    expect(getApp().textContent).not.toContain("Invocation of Nehek");
  });

  it("tapping a phase in the bar goes to that phase of their turn", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderOpponentTurnScreen(army);
    find(getApp(), 'button[data-phase="3"]').click();
    expect(Nav.navigate).toHaveBeenCalledWith("/opponent/1/combat");
  });
});

describe("Opponent Turn Screen — ending the turn", () => {
  afterEach(() => vi.restoreAllMocks());

  it("moves to your first visible sub-phase, skipping hidden Start of Turn and Command", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const emptyArmy = testArmy({ name: "Empty", units: [], skipPhases: [] });
    startGame(emptyArmy, "opponent");
    saveIsOpponentTurn(true);
    savePhaseIndex(4); // Scoring (last opponent phase)
    renderOpponentTurnScreen(emptyArmy);
    find(getApp(), "#next-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/game/1/strategy/conjuration");
  });
});
