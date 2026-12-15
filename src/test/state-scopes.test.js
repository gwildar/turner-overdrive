/**
 * Each saved key belongs to a scope, and the clear functions clear by
 * scope: a key added to a scope can't be left behind by New Game
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  KEY_SCOPES,
  clearArmy,
  resetGame,
  getFirstTurn,
  saveFirstTurn,
} from "../state.js";

const fill = () => {
  for (const keys of Object.values(KEY_SCOPES))
    for (const k of Object.values(keys)) localStorage.setItem(k, '"x"');
};
const left = (/** @type {Record<string, string>} */ keys) =>
  Object.values(keys).filter((k) => localStorage.getItem(k) != null);

beforeEach(() => {
  localStorage.clear();
  fill();
});

describe("saved state by scope", () => {
  it("names each key once", () => {
    const all = Object.values(KEY_SCOPES).flatMap((s) => Object.values(s));
    expect(new Set(all).size).toBe(all.length);
  });

  it("a new game clears the game and its units' state, not the army", () => {
    resetGame();
    expect(left(KEY_SCOPES.game)).toEqual([]);
    expect(left(KEY_SCOPES.units)).toEqual([]);
    expect(left(KEY_SCOPES.army)).toEqual(Object.values(KEY_SCOPES.army));
    expect(left(KEY_SCOPES.device)).toEqual(Object.values(KEY_SCOPES.device));
  });

  it("clearing the army clears it and its units' state, not the game", () => {
    clearArmy();
    expect(left(KEY_SCOPES.army)).toEqual([]);
    expect(left(KEY_SCOPES.units)).toEqual([]);
    expect(left(KEY_SCOPES.game)).toEqual(Object.values(KEY_SCOPES.game));
    expect(left(KEY_SCOPES.device)).toEqual(Object.values(KEY_SCOPES.device));
  });

  it("a new game forgets who went first", () => {
    saveFirstTurn("you");
    resetGame();
    expect(getFirstTurn()).toBe(null);
  });
});
