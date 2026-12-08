import { describe, it, expect, beforeEach } from "vitest";
import { resumeGamePath, savedStepIndex } from "../resume.js";
import { savePhaseIndex, saveRound, saveIsOpponentTurn } from "../state.js";
import { getAllSubPhases } from "../phases.js";

describe("resuming a saved game", () => {
  beforeEach(() => {
    localStorage.clear();
    saveRound(2);
    saveIsOpponentTurn(false);
  });

  it("returns to the saved step", () => {
    savePhaseIndex(9);
    expect(resumeGamePath()).toBe("/game/2/combat/choose-fight");
  });

  it("returns to the opponent's saved phase", () => {
    saveIsOpponentTurn(true);
    savePhaseIndex(2);
    expect(resumeGamePath()).toBe("/opponent/2/shooting");
  });

  it("never fails on a step the turn doesn't have", () => {
    savePhaseIndex(99);
    expect(savedStepIndex()).toBe(getAllSubPhases().length - 1);
    expect(() => resumeGamePath()).not.toThrow();
  });
});
