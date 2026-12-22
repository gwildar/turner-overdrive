import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { armyFromList } from "../parsers/army-from-list.js";
import { UNIT_STATS } from "../data/units.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

/**
 * The exiles list's Men-at-Arms, its Grail Monk with the Blessed Triptych
 * or not
 * @param {boolean} triptych
 */
function menAtArms(triptych) {
  const list = /** @type {any} */ (structuredClone(exiles));
  list.core[4].command[1].options[0].active = triptych;
  return /** @type {import("../types").Unit} */ (
    parseArmyList(list).units.find((u) => u.id === list.core[4].id)
  );
}

/** @param {import("../types").Unit} u */
const ruleIds = (u) => u.specialRules.map((r) => r.id);

// A unit whose Grail Monk carries a Blessed Triptych is Stubborn
// (tow.whfb.app, Weapons of War)
describe("the Blessed Triptych", () => {
  it("makes its unit Stubborn", () => {
    expect(ruleIds(menAtArms(true))).toEqual(
      expect.arrayContaining(["blessed triptych", "stubborn"]),
    );
  });

  it("only when the Grail Monk carries it", () => {
    expect(ruleIds(menAtArms(false))).not.toContain("stubborn");
  });

  it("as Battle Builder lists it: kit", () => {
    const u = armyFromList({
      format: "list",
      name: "test",
      army: "bretonnia",
      composition: "",
      points: 100,
      units: [
        {
          id: "men-at-arms.1",
          name: "Men-at-Arms",
          category: "core",
          strength: 10,
          points: 100,
          equipment: ["Hand weapons", "Blessed Triptych"],
          armour: [],
          options: [],
          rules: [],
          items: [],
          mount: null,
          command: ["Grail Monk"],
          lores: [],
          activeLore: null,
          wizardLevel: null,
          detachments: [],
        },
      ],
    }).units[0];
    expect(ruleIds(u)).toEqual(
      expect.arrayContaining(["blessed triptych", "stubborn"]),
    );
  });

  it("is an option the unit may take; the Grail Monk is a model", () => {
    for (const key of ["men-at-arms", "yeomen-guard"]) {
      const entry = /** @type {any} */ (UNIT_STATS)[key];
      expect(entry.shared.optionalRules).toEqual(["Blessed Triptych"]);
      expect(entry.stats.map((/** @type {any} */ s) => s.Name)).toContain(
        "Grail Monk",
      );
    }
  });
});
