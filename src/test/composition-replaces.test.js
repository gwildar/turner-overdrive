import { describe, it, expect } from "vitest";
import { armyFromList } from "../parsers/army-from-list.js";

/**
 * A one-unit list in an Army of Infamy, with the rules the list gives it
 * @param {string} army
 * @param {string} composition
 * @param {string} id - its unit key
 * @param {string[]} rules - as listed
 */
const listed = (army, composition, id, rules) =>
  armyFromList({
    format: "list",
    name: "test",
    army,
    composition,
    points: 100,
    units: [
      {
        id: `${id}.1`,
        name: id,
        category: "core",
        strength: 10,
        points: 100,
        equipment: [],
        armour: [],
        options: [],
        rules,
        items: [],
        mount: null,
        command: [],
        lores: [],
        activeLore: null,
        wizardLevel: null,
        detachments: [],
      },
    ],
  }).units[0];

/** @param {import("../types").Unit} u */
const ruleIds = (u) => u.specialRules.map((r) => r.id);

// A rule an Army of Infamy lets a unit take in place of others
// (tow.whfb.app: Hunting Packs, Fury of Chaos)
describe("a composition rule that replaces others", () => {
  it("Hunting Packs: Close Order and Horde in place of Open Order and Skirmishers", () => {
    const u = listed(
      "orcs-and-goblins",
      "nomadic-waaagh",
      "goblin-wolf-rider-mob",
      ["Open Order", "Skirmishers", "Close Order", "Horde"],
    );
    expect(ruleIds(u)).toEqual(
      expect.arrayContaining(["close order", "horde"]),
    );
    expect(ruleIds(u)).not.toContain("open order");
    expect(ruleIds(u)).not.toContain("skirmishers");
  });

  it("keeps them for a mob that didn't take it", () => {
    const u = listed(
      "orcs-and-goblins",
      "nomadic-waaagh",
      "goblin-wolf-rider-mob",
      ["Open Order", "Skirmishers"],
    );
    expect(ruleIds(u)).toContain("open order");
  });

  it("Fury of Chaos: Furious Charge and Impetuous in place of Drunken", () => {
    const u = listed("beastmen", "centigor-warherds", "centigor-herd", [
      "Drunken",
      "Furious Charge",
      "Impetuous",
    ]);
    expect(ruleIds(u)).toEqual(
      expect.arrayContaining(["furious charge", "impetuous"]),
    );
    expect(ruleIds(u)).not.toContain("drunken");
  });

  it("keeps Drunken for Centigors in another army", () => {
    const u = listed("beastmen", "", "centigor-herd", [
      "Drunken",
      "Furious Charge",
      "Impetuous",
    ]);
    expect(ruleIds(u)).toContain("drunken");
  });
});
