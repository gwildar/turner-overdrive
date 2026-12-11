import { describe, it, expect, vi } from "vitest";
import { playArmy } from "../../screens/library.js";
import { addArmy } from "../../library.js";
import { loadStoredArmy } from "../../army.js";
import {
  getActiveLibraryId,
  saveFirstTurn,
  getFirstTurn,
} from "../../state.js";
import woodElves from "../fixtures/wood-elves.owb.json";
import lizardmen from "../fixtures/lizardmen.owb.json";

const fail = vi.hoisted(() => ({ now: false }));
vi.mock("../../army-validation.js", async (importOriginal) => {
  /** @type {any} */
  const actual = await importOriginal();
  return {
    ...actual,
    validateArmy: (/** @type {any[]} */ ...args) => {
      if (fail.now) throw new Error("validation broke");
      return actual.validateArmy(...args);
    },
  };
});

describe("playing an army that fails partway", () => {
  it("leaves the army in play and its game as they were", async () => {
    const a = await addArmy(woodElves);
    await playArmy(a);
    saveFirstTurn("you");
    const b = await addArmy(lizardmen);
    fail.now = true;
    await expect(playArmy(b)).rejects.toThrow("validation broke");
    fail.now = false;
    expect(loadStoredArmy()?.name).toBe("SBC Wild Hunt");
    expect(getActiveLibraryId()).toBe(a.id);
    expect(getFirstTurn()).toBe("you");
  });
});
