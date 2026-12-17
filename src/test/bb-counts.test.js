/**
 * Battle Builder's counts: an option some of a unit's models take
 * (quantity: 2 Additional Hand Weapons), a cohort's models of each profile
 * (modelQuantities) and the kit its groups give each kind of model
 */
import { describe, it, expect } from "vitest";
import { importArmy, convertArmyFile } from "../army.js";
import { fightersOf } from "../parsers/profiles.js";
import { defined } from "./typed.js";
import brigandsList from "./fixtures/brigands-motley-crew.bb.json";
import cohortsList from "./fixtures/royal-host-cohorts.bb.json";
import dragonList from "./fixtures/dragon-company.bb.json";

/**
 * A Battle Builder list's unit
 * @param {any} list
 * @param {RegExp} name
 */
async function unitOf(list, name) {
  const army = importArmy(await convertArmyFile(structuredClone(list)));
  return defined(army.units.find((u) => name.test(u.name)));
}

/** @param {any} unit */
const rows = (unit) =>
  defined(fightersOf(unit)).fighters.map((f) => [
    f.name,
    /** @type {any} */ (f).count ?? null,
    f.weapons.map((/** @type {any} */ w) =>
      w.models ? `${w.name} ×${w.models}` : w.name,
    ),
  ]);

describe("Battle Builder: kit some of a unit's models carry", () => {
  it("Brigands: how many carry each, paid for each (74 points)", async () => {
    const unit = await unitOf(brigandsList, /brigand/i);
    expect(unit.points).toBe(74);
    expect(rows(unit)).toContainEqual([
      "Brigand",
      null,
      ["Hand Weapon", "Additional Hand Weapon ×2"],
    ]);
    expect((unit.shootingWeapons ?? []).map((w) => [w.name, w.models])).toEqual(
      [
        ["Pistol", 1],
        ["Blunderbuss", 1],
        ["Crossbow", 1],
      ],
    );
    expect(unit.armourSave).toBe("6+");
    expect(unit.otherSaves).toEqual([{ models: 1, save: "5+" }]);
  });
});

describe("Battle Builder cohorts: the models of each profile", () => {
  it("11 Warriors with spears, 11 Archers with Warbows", async () => {
    const unit = await unitOf(cohortsList, /infantry/i);
    expect(unit.strength).toBe(22);
    expect(rows(unit)).toEqual([
      ["Royal Host Archer", 11, ["Hand Weapon"]],
      ["Master of Arms", null, ["Hand Weapon"]],
      ["Royal Host Warrior", 11, ["Hand Weapon", "Thrusting Spear"]],
    ]);
    expect((unit.shootingWeapons ?? []).map((w) => [w.name, w.models])).toEqual(
      [["Warbow", 11]],
    );
  });

  it("6 Horsemen and 6 Horse Archers, and Counter Charge", async () => {
    const unit = await unitOf(cohortsList, /cavalry/i);
    expect(unit.strength).toBe(12);
    expect(rows(unit).map(([name, count]) => [name, count])).toEqual([
      ["Royal Host Horse Archer", 6],
      ["Master of Horse", null],
      ["Royal Host Horseman", 6],
      ["Skeletal Steed", null],
    ]);
    expect(unit.specialRules.map((r) => r.displayName)).toContain(
      "Counter Charge",
    );
  });
});

describe("Battle Builder: Prince Ulther's Dragon Company of 14", () => {
  it("12 troopers; Borri's great weapon is his alone", async () => {
    const unit = await unitOf(dragonList, /ulther/i);
    expect(unit.strength).toBe(14);
    expect(rows(unit)).toEqual([
      [
        "Borri Forkbeard (champion)",
        null,
        ["Gromril Hand Weapon", "Great Weapon"],
      ],
      ["Dragon Company trooper", 12, ["Gromril Hand Weapon"]],
      ["Prince Ulther Stonehammer", null, ["Gromril Hand Weapon"]],
    ]);
  });
});
