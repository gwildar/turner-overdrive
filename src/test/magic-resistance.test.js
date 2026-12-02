import { partial } from "./typed.js";
import { describe, it, expect } from "vitest";
import { computeMR, resolveMagicItems } from "../parsers/resolve.js";

const items = (...names) => resolveMagicItems(names);

describe("Magic Resistance", () => {
  it("Obsidian Lodestones add up: 1 → -1, 2 → -2, 3 → -3", () => {
    expect(computeMR(items("Obsidian Lodestone"), [], null)).toBe("-1");
    expect(
      computeMR(items("Obsidian Lodestone", "Obsidian Lodestone"), [], null),
    ).toBe("-2");
    expect(
      computeMR(
        items("Obsidian Lodestone", "Obsidian Lodestone", "Obsidian Lodestone"),
        [],
        null,
      ),
    ).toBe("-3");
  });

  it("different sources don't add up: the best (most negative) counts", () => {
    // Spelleater Axe -2 and one Lodestone -1: -2, not -1
    expect(
      computeMR(items("Spelleater Axe", "Obsidian Lodestone"), [], null),
    ).toBe("-2");
    /** @type {import("../types").ResolvedRule[]} */
    const rules = partial([{ displayName: "Magic Resistance (-3)" }]);
    expect(computeMR(items("Spelleater Axe"), rules, null)).toBe("-3");
    expect(
      computeMR([], [], partial({ rules: ["Magic Resistance (-1)"] })),
    ).toBe("-1");
    expect(computeMR([], [], null)).toBeNull();
  });
});
