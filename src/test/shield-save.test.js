/**
 * A shield (or barding) improves armour by 1: with no armour, a 6+ save
 */
import { describe, it, expect } from "vitest";
import { computeArmourSave } from "../parsers/defences.js";
import { parseArmyList } from "../army.js";
import dwarfsList from "./fixtures/dwarfs.owb.json";
import { defined } from "./typed.js";

const profile = /** @type {any[]} */ ([{ Name: "Gor" }]);
/** @param {string[]} armour */
const saveWith = (armour) =>
  computeArmourSave(
    { equipment: [], armour, magicItems: [] },
    null,
    [],
    profile,
  );

describe("a shield with no armour", () => {
  it("gives a 6+ save", () => {
    expect(saveWith(["Shield"])).toBe("6+");
  });

  it("no shield, no armour: no save", () => {
    expect(saveWith([])).toBe(null);
  });

  it("with light armour, 5+ as before", () => {
    expect(saveWith(["Light armour", "Shield"])).toBe("5+");
  });

  it("armour the app doesn't know keeps the unit's data's save (Thorgrim's 4+, not 6+)", () => {
    // as if his Armour of Skaldour were new to the app
    const list = JSON.parse(
      JSON.stringify(dwarfsList).replaceAll("Skaldour", "Someone Else"),
    );
    const thorgrim = defined(
      parseArmyList(list).units.find((u) => u.name === "Thorgrim Ulleksson"),
    );
    expect(thorgrim.armourSave).toBe("4+");
  });
});
