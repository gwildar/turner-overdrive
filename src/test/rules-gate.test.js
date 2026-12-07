import { describe, it, expect } from "vitest";
import { flattenDifferences } from "../../scripts/rules-gate/flatten.mjs";
import { newDifferences } from "../../scripts/rules-gate/new-differences.mjs";

// A comparison.json as compare-tow-data.mjs writes it, cut down to one of each
const result = {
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

describe("newDifferences", () => {
  it("only differences the head adds count", () => {
    const base = { ...result, items: { diffs: ["e"] } };
    const head = { ...result, items: { diffs: ["e", "f"] } };
    expect(newDifferences(base, head)).toEqual(["item:f"]);
  });

  it("fixing a difference is not a new one", () => {
    const head = { ...result, items: { diffs: [] } };
    expect(newDifferences(result, head)).toEqual([]);
  });
});
