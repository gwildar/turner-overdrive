import { testArmy } from "../typed.js";
import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderFirstTurnScreen } from "../../screens/first-turn.js";
import { loadArmy, getApp } from "../helpers.js";
import * as Nav from "../../navigate.js";

describe("First Turn Screen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  afterEach(() => vi.restoreAllMocks());

  it('shows "Who goes first?" heading', () => {
    renderFirstTurnScreen(army);
    expect(getApp().textContent).toContain("Who goes first?");
  });

  it("shows army name", () => {
    renderFirstTurnScreen(army);
    expect(getApp().textContent).toContain(army.name);
  });

  it("shows You and Opponent buttons", () => {
    renderFirstTurnScreen(army);
    expect(getApp().querySelector("#first-you-btn")).toBeTruthy();
    expect(getApp().querySelector("#first-opponent-btn")).toBeTruthy();
    expect(find(getApp(), "#first-you-btn").textContent.trim()).toBe("You");
    expect(find(getApp(), "#first-opponent-btn").textContent.trim()).toBe(
      "Opponent",
    );
  });

  it("shows Round 1", () => {
    renderFirstTurnScreen(army);
    expect(getApp().textContent).toContain("Round 1");
  });

  it("has a prev-btn that navigates back to deployment", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderFirstTurnScreen(army);
    expect(getApp().querySelector("#prev-btn")).toBeTruthy();
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/deployment");
  });
});

describe("First Turn Screen — starting sub-phase", () => {
  afterEach(() => vi.restoreAllMocks());

  // No units → no Start of Turn content and no Command content, so both
  // of the first two Strategy sub-phases are hidden.
  const emptyArmy = testArmy({ name: "Empty", units: [], skipPhases: [] });

  it("skips straight to the first visible sub-phase when Start of Turn and Command are hidden", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderFirstTurnScreen(emptyArmy);
    find(getApp(), "#first-you-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/game/1/strategy/conjuration");
  });

  it("starts at Start of Turn when the army has start-of-turn content", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const army = loadArmy("dark-elves");
    renderFirstTurnScreen(army);
    find(getApp(), "#first-you-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/game/1/strategy/start-of-turn");
  });
});
