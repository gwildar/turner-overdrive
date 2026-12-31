/** The opponent's list: kept beside your army, and never part of your game */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { importArmy, loadStoredArmy } from "../../army.js";
import { loadOpponent, removeOpponent, saveOpponent } from "../../opponent.js";
import {
  clearArmy,
  getSupplementVersion,
  resetGame,
  saveSupplementVersion,
} from "../../state.js";
import { KEYS } from "../../state/storage.js";
import { built, unitNamed } from "./sides-from-lists.js";

/** @param {string} file */
const list = (file) =>
  JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));

/** Every saved key but the opponent's own */
const others = () =>
  Object.fromEntries(
    Object.entries(localStorage).filter(([k]) => k !== KEYS.opponentList),
  );

beforeEach(() => localStorage.clear());

describe("an opponent's list", () => {
  it("is saved, loaded and removed beside yours", async () => {
    importArmy(list("bretonnia.owb.json"));
    const before = others();
    const saved = await saveOpponent(list("dark-elves.owb.json"));
    expect(saved.units.length).toBeGreaterThan(3);
    expect(await loadOpponent()).toEqual(saved);
    expect(others()).toEqual(before);
    removeOpponent();
    expect(await loadOpponent()).toBeNull();
    expect(others()).toEqual(before);
  });

  it("may be a Battle Builder file", async () => {
    const saved = await saveOpponent(list("warriors-of-chaos.bb.json"));
    expect(await loadOpponent()).toEqual(saved);
  });

  it("keeps its own Renegade version", async () => {
    saveSupplementVersion("de-renegade", "v1.5");
    const file = list("dark-elves-monster-mash.bb.json");
    const army = await saveOpponent(file);
    expect(army.supplementVersion).not.toBe("v1.5");
    expect(getSupplementVersion("de-renegade")).toBe("v1.5");
  });

  it("has your version where its file names none", async () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const army = await saveOpponent(list("de-renegade-draft.owb.json"));
    expect(army.supplementVersion).toBe("v1.5.2.2");
  });

  it("a bad file says why, and the last list stays", async () => {
    const saved = await saveOpponent(list("dark-elves.owb.json"));
    await expect(saveOpponent({ hello: 1 })).rejects.toThrow(/Unrecognised/);
    expect(await loadOpponent()).toEqual(saved);
  });

  it("that no longer reads is none at all", async () => {
    localStorage.setItem(KEYS.opponentList, JSON.stringify({ file: 3 }));
    expect(await loadOpponent()).toBeNull();
    localStorage.setItem(KEYS.opponentList, "not JSON");
    expect(await loadOpponent()).toBeNull();
  });

  it("stays through a new game and another army", async () => {
    const saved = await saveOpponent(list("dark-elves.owb.json"));
    clearArmy();
    resetGame();
    expect(await loadOpponent()).toEqual(saved);
  });
});

describe("each side's own game", () => {
  it("the same list twice, each as wide as chosen", async () => {
    const army = await saveOpponent(list("warriors-of-chaos.bb.json"));
    const unit = unitNamed(army, "Chaos Marauder");
    expect(built(army, unit, { width: 5 }).width).toBe(5);
    expect(built(army, unit, { width: 8 }).width).toBe(8);
  });

  it("losses in your game aren't losses here", () => {
    importArmy(list("bretonnia.owb.json"));
    const before = loadStoredArmy();
    if (!before) throw new Error("no army");
    const unit = unitNamed(before, "Grail Knight");
    const fresh = built(before, unit);
    localStorage.setItem(KEYS.casualties, JSON.stringify({ [unit.id]: 4 }));
    const after = loadStoredArmy();
    if (!after) throw new Error("no army");
    expect(built(after, unitNamed(after, "Grail Knight"))).toEqual(fresh);
  });
});
