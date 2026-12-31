/** Many rounds, counted */
import { describe, it, expect } from "vitest";
import { oddsOf } from "../../fight/rules/odds.js";
import { side, squad, strike } from "./sides.js";

/** Dice that roll the same each time, so no test fails by luck
 * (mulberry32) */
function seeded(seed = 1) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) % 6) + 1;
  };
}

const lone = (/** @type {object} */ changes) =>
  side([squad({ models: 1, front: 1, contact: 1, w: 1, as: 7, ...changes })]);

describe("the odds of a charge", () => {
  it("a hit on 4+, a wound on 4+ and no save: a quarter of a Wound", () => {
    const attacker = lone({ strikes: [strike({ attacks: "1" })] });
    const harmless = lone({ strikes: [] });
    const { wounds, runs } = oddsOf([attacker, harmless], 20000, seeded());
    expect(runs).toBe(20000);
    expect(wounds[0]).toBeCloseTo(0.25, 1.7);
    expect(wounds[1]).toBe(0);
  });

  it("the three results add up to all of them", () => {
    const { win, draw, lose } = oddsOf([lone({}), lone({})], 1000, seeded());
    expect(win + draw + lose).toBeCloseTo(1, 10);
  });

  it("like against like: as good a chance each", () => {
    const unit = () => side([squad({ models: 20, front: 5, contact: 5 })]);
    const { win, lose, theyBreak, youBreak } = oddsOf(
      [unit(), unit()],
      10000,
      seeded(),
    );
    expect(Math.abs(win - lose)).toBeLessThan(0.02);
    expect(Math.abs(theyBreak - youBreak)).toBeLessThan(0.02);
    expect(theyBreak).toBeLessThan(win);
  });
});
