import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { hasRule } from "../utils/rules.js";
import seaGuard from "./fixtures/sea-guard-garrison.owb.json";
import windAndField from "./fixtures/warriors-of-wind-and-field.owb.json";
import jadeFleet from "./fixtures/jade-fleet.owb.json";

/**
 * The units of a list whose key (the id before the dot) is one of keys
 * @param {any} list - an Old World Builder list
 * @param {string[]} keys
 */
const unitsOf = (list, keys) =>
  parseArmyList(list).units.filter((u) => keys.includes(u.id.split(".")[0]));

// Old World Builder's lists don't name the rules an Army of Infamy gives:
// the composition does
describe("a composition's rules, on lists that don't name them", () => {
  it("Sea Guard Garrison: Sea Guard are Regimental Units (Pride of the Fleet)", () => {
    const units = unitsOf(seaGuard, ["lothern-sea-guard"]);
    expect(units.length).toBeGreaterThan(0);
    for (const u of units) expect(hasRule(u, "regimental unit")).toBe(true);
  });

  it("Warriors of Wind & Field: Warriors of the Field and of the Land on Peasant Levy", () => {
    const units = unitsOf(windAndField, ["peasant-levy"]);
    expect(units.length).toBe(2);
    for (const u of units) {
      expect(hasRule(u, "warriors of the field")).toBe(true);
      expect(hasRule(u, "warriors of the land")).toBe(true);
    }
  });

  it("Jade Fleet: Unity & Harmony on Jade Warriors and Jade Lancers, Core or Special", () => {
    const units = unitsOf(jadeFleet, [
      "jade-warriors",
      "jade-lancers",
      "jade-lancers-core",
    ]);
    expect(units.length).toBe(3);
    for (const u of units) expect(hasRule(u, "unity and harmony")).toBe(true);
    const [sentinel] = unitsOf(jadeFleet, ["cathayan-sentinel"]);
    expect(hasRule(sentinel, "unity and harmony")).toBe(false);
  });
});
