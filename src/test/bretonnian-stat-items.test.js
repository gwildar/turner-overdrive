import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";

const B = "tow/kingdom-of-bretonnia";

/** @param {any[]} units */
const armyOf = (units) =>
  parseArmyList(bbToList({ factionId: B, units }, catalog));

describe("Bretonnian items that change characteristics", () => {
  it("Virtue of the Ideal: +1 WS, I, A and Ld on the bearer, to a maximum of 10", () => {
    const duke = (/** @type {string[]} */ traitIds) =>
      armyOf([{ unitEntryId: `${B}/duke`, traitIds }]).units[0];
    const plain = duke([]);
    const ideal = duke([`${B}/knightly-virtues/virtue-of-the-ideal`]);
    for (const stat of ["WS", "I", "A", "Ld"]) {
      const before = parseInt(plain.stats[0][stat], 10);
      expect(ideal.stats[0][stat], stat).toBe(`${Math.min(10, before + 1)}`);
    }
    expect(ideal.stats[0].S).toBe(plain.stats[0].S);
    // the mount's line is not the bearer's
    expect(ideal.stats.slice(1)).toEqual(plain.stats.slice(1));
  });

  it("Pledge of Annihilation: +1 WS on every model in the unit, champion included", () => {
    const knights = (/** @type {string[]} */ traitIds) =>
      armyOf([
        {
          unitEntryId: `${B}/mounted-knights-of-the-realm`,
          quantity: 5,
          traitIds,
        },
      ]).units[0];
    const without = knights([]);
    const withPledge = knights([
      `${B}/knightly-pledges-of-honour/pledge-of-annihilation`,
    ]);
    expect(withPledge.stats.length).toBeGreaterThan(0);
    withPledge.stats.forEach((line, i) => {
      const before = without.stats[i];
      if (line.Ld === "-") expect(line.WS).toBe(before.WS);
      else expect(line.WS).toBe(`${Math.min(10, parseInt(before.WS, 10) + 1)}`);
    });
  });
});
