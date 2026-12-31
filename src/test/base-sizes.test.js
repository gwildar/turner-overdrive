/** The units' base sizes, and how the site's text for one is read */
import { describe, it, expect } from "vitest";
import { baseSizeOf } from "../../scripts/site-units.mjs";
import { BASE_SIZES } from "../data/base-sizes.js";
import { baseOf } from "../fight/rules/base.js";
import { UNIT_STATS } from "../data/units.js";
import { armyFrom, unitNamed } from "./fight/sides-from-lists.js";

describe("a base size on the site", () => {
  it.each([
    ["25 x 25 mm", [25, 25]],
    ["60 x 100mm", [60, 100]],
    ["50 x 50 mm (min), 100 x 150 mm (max)", [50, 50]],
    ["50 x 75 mm (war machine), 25 x 25 mm (crew)", [50, 75]],
    ["25 x 25 mm (Skink Handlers), 50 x 75 mm (Razordons)", [50, 75]],
    ["25 mm (round base)", [25, 25]],
    ["N/A", null],
    ["(as mount)", null],
    ['No more than 6" at its widest point', null],
    [undefined, null],
  ])("%s", (text, size) => {
    expect(baseSizeOf(text)).toEqual(size);
  });
});

describe("the table", () => {
  it("has the app's units, each with a front and a depth", () => {
    expect(BASE_SIZES["men-at-arms"]).toEqual([25, 25]);
    expect(Object.keys(BASE_SIZES).length).toBeGreaterThan(450);
    for (const [key, size] of Object.entries(BASE_SIZES)) {
      expect(UNIT_STATS, key).toHaveProperty([key]);
      expect(
        size.every((n) => n >= 20 && n <= 150),
        key,
      ).toBe(true);
    }
  });
});

describe("a unit's front", () => {
  it("is its own, or its mount's", async () => {
    const bretonnia = await armyFrom("bretonnia.owb.json");
    const chaos = await armyFrom("warriors-of-chaos.bb.json");
    expect(baseOf(unitNamed(bretonnia, "Grail Knight"))).toBe(30);
    expect(baseOf(unitNamed(chaos, "Chaos Marauder"))).toBe(30);
    const rider = bretonnia.units.find((u) => u.mount?.name === "Hippogryph");
    if (rider) expect(baseOf(rider)).toBe(50);
  });
});
