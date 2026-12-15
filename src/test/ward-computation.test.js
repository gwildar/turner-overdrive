import { partial } from "./typed.js";
import { describe, it, expect } from "vitest";
import { computeWard } from "../parsers/defences.js";
import { CORE_RULES } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import {
  SUPPLEMENT_RULES,
  SUPPLEMENT_ITEMS,
} from "../data/supplements/index.js";

describe("ward data", () => {
  const sources = [
    ...CORE_RULES,
    ...SUPPLEMENT_RULES,
    ...MAGIC_ITEMS,
    ...SUPPLEMENT_ITEMS,
  ].filter((s) => s.ward);

  it.each(
    sources.map((s) => ["displayName" in s ? s.displayName : s.name, s.ward]),
  )("%s ward %s starts with an N+ value", (_, ward) => {
    expect(ward).toMatch(/^[2-6]\+/);
  });
});

describe("computeWard", () => {
  it("returns null when no ward sources", () => {
    expect(computeWard([], [])).toBeNull();
  });

  it("returns ward from magic item", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "5+" }]);
    expect(computeWard(magicItems, [])).toBe("5+");
  });

  it("returns 4+ for Daughters of Eternity (Sisters of the Thorn)", () => {
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([
      {
        id: "daughters of eternity",
        displayName: "Daughters of Eternity",
        ward: "4+",
      },
    ]);
    expect(computeWard([], specialRules)).toBe("4+");
  });

  it("returns 4+ if rules are lower than magic item", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "5+" }]);
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([
      {
        id: "daughters of eternity",
        displayName: "Daughters of Eternity",
        ward: "4+",
      },
    ]);
    expect(computeWard(magicItems, specialRules)).toBe("4+");
  });

  it("prefers a better magic item ward over a worse rule ward", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "4+" }]);
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([{ id: "x", displayName: "X", ward: "6+" }]);
    expect(computeWard(magicItems, specialRules)).toBe("4+");
  });

  it("prefers a better rule ward over a worse magic item ward", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "6+" }]);
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([{ id: "x", displayName: "X", ward: "4+" }]);
    expect(computeWard(magicItems, specialRules)).toBe("4+");
  });

  it("picks the best ward across several magic items", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "4+" }, { ward: "6+" }]);
    expect(computeWard(magicItems, [])).toBe("4+");
  });

  it("compares conditional wards by their base value", () => {
    /** @type {import("../types").ResolvedMagicItem[]} */
    const magicItems = partial([{ ward: "5+ (4+ vs S5+)" }]);
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([{ id: "x", displayName: "X", ward: "6+" }]);
    expect(computeWard(magicItems, specialRules)).toBe("5+ (4+ vs S5+)");
  });

  it("ignores unrelated special rules", () => {
    /** @type {import("../types").ResolvedRule[]} */
    const specialRules = partial([
      { id: "hatred", displayName: "Hatred (Undead)" },
    ]);
    expect(computeWard([], specialRules)).toBeNull();
  });
});
