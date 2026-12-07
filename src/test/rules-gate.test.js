import { describe, it, expect } from "vitest";
import { flattenDifferences } from "../../scripts/rules-gate/flatten.mjs";

// A comparison.json as compare-tow-data.mjs writes it, cut down to one of each
export const result = {
  units: {
    units: [{ key: "k", changes: [{ kind: "stat", what: "M 4→5" }] }],
    missing: [{ slug: "s", name: "N" }],
    troopMap: { x: {} },
  },
  spells: { diffs: ["a"], missing: ["b"] },
  weapons: { diffs: ["c"], missing: ["d"] },
  items: { diffs: ["e"] },
  rules: {
    unknown: [{ rule: "R", count: 1, units: [] }],
    edited: [{ name: "x" }],
    created: [{ name: "y" }],
  },
};

describe("flattenDifferences", () => {
  it("flattens every app-dependent difference to a stable key", () => {
    expect(flattenDifferences(result).sort()).toEqual([
      "item:e",
      "rule-unknown:R",
      "spell-missing:b",
      "spell:a",
      "unit-missing:s",
      "unit:k:stat:M 4→5",
      "weapon-missing:d",
      "weapon:c",
    ]);
  });

  it("ignores rules edited/created on the site and the troop map", () => {
    expect(
      flattenDifferences(result).some(
        (k) => k.includes("x") || k.includes("y"),
      ),
    ).toBe(false);
  });
});
