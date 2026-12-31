/** The fight's dice, its To Hit and To Wound charts, and models in contact */
import { describe, it, expect } from "vitest";
import {
  fixedDice,
  isDiceExpr,
  randomDice,
  rollExpr,
} from "../../fight/rules/dice.js";
import { toHit, toWound } from "../../fight/rules/charts.js";
import { inContact } from "../../fight/rules/contact.js";

describe("dice", () => {
  it.each([
    ["3", [], 3],
    ["D6+1", [4], 5],
    ["2D3", [1, 6], 4],
    ["2+1", [], 3],
    ["3+D3", [3], 5],
    ["3+2D3", [1, 1], 5],
    ["D3+3", [5], 6],
    ["-", [], 0],
    ["*", [], 0],
    [4, [], 4],
  ])("reads %s", (expr, rolls, total) => {
    expect(rollExpr(expr, fixedDice(rolls))).toBe(total);
  });

  it("knows what it can read", () => {
    for (const ok of ["3", "D6+1", "2D3", "2+D6"])
      expect(isDiceExpr(ok)).toBe(true);
    for (const no of ["*", "-", "?", "+remaining Wounds", ""])
      expect(isDiceExpr(no)).toBe(false);
  });

  it("fixed dice say when they run out; random dice are 1 to 6", () => {
    expect(() => fixedDice([])()).toThrow("out of dice");
    const d = randomDice();
    const seen = new Set(Array.from({ length: 500 }, d));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("charts", () => {
  it.each([
    [1, 3, 5],
    [2, 1, 3],
    [4, 4, 4],
    [4, 9, 5],
    [5, 2, 2],
    [7, 3, 2],
    [10, 10, 4],
    [3, 1, 2],
    [3, 6, 4],
    [0, 3, 7],
    [3, 0, 1],
    [12, 10, 4],
  ])("WS %i against WS %i hits on %i", (ws, target, needed) => {
    expect(toHit(ws, target)).toBe(needed);
  });

  it.each([
    [3, 3, 4],
    [4, 3, 3],
    [3, 4, 5],
    [3, 8, 6],
    [3, 9, 7],
    [1, 6, 6],
    [1, 7, 7],
    [10, 8, 2],
    [6, 6, 4],
  ])("S %i against T %i wounds on %i", (s, t, needed) => {
    expect(toWound(s, t)).toBe(needed);
  });
});

describe("models in contact", () => {
  it.each([
    [{ width: 6, base: 25 }, { width: 4, base: 25 }, 6],
    [{ width: 10, base: 25 }, { width: 2, base: 60 }, 6],
    [{ width: 3, base: 30 }, { width: 6, base: 25 }, 3],
    [{ width: 8, base: null }, { width: 4, base: 25 }, 6],
  ])("%o against %o", (a, b, n) => {
    expect(inContact(a, b)).toBe(n);
  });
});
