/**
 * Kit some of a unit's models carry: Old World Builder counts it on the
 * option ("Any model may take…": 5 additional hand weapons, 3 pistols),
 * and every screen shows how many have it
 */
import { describe, it, expect } from "vitest";
import { owbToList } from "../parsers/from-owb.js";
import { parseArmyList } from "../army.js";
import { defined } from "./typed.js";
import { currentGame } from "../state.js";
import { collectWeaponRows } from "../combat/rules/weapon-rows.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { weaponLinesOf } from "../combat/views/weapon-lines.js";
import { shootingView } from "../shooting/views/shooting.js";
import brigandsList from "./fixtures/brigands-motley-crew.owb.json";
import { findAnyRule } from "../data/special-rules.js";
import { combatCardText } from "./helpers.js";

const army = () => parseArmyList(structuredClone(brigandsList));
const brigands = () => defined(army().units[0]);

describe("counted kit (Border Princes Brigands, Motley Crew)", () => {
  it("the list keeps each count", () => {
    const unit = owbToList(/** @type {any} */ (brigandsList)).units[0];
    expect(unit.counted).toEqual([
      { name: "Additional hand weapon", count: 5 },
      { name: "Shields", count: 4 },
      { name: "Pistols", count: 3 },
      { name: "Blunderbusses", count: 2 },
      { name: "Crossbows", count: 1 },
    ]);
  });

  it("combat weapons say how many models carry them", () => {
    const weapons = brigands().weapons.map((w) => [w.name, w.models ?? null]);
    expect(weapons).toEqual([
      ["Hand Weapon", null],
      ["Additional Hand Weapon", 5],
    ]);
  });

  it("shooting weapons say how many models carry them", () => {
    const shooting = (brigands().shootingWeapons ?? []).map((w) => [
      w.name,
      w.models ?? null,
    ]);
    expect(shooting).toEqual([
      ["Pistol", 3],
      ["Blunderbuss", 2],
      ["Crossbow", 1],
    ]);
  });

  it("the army list sheet's kit shows the counts", () => {
    expect(brigands().kit).toEqual([
      "Hand weapons",
      "Light armour",
      "Additional hand weapon ×5",
      "Shields ×4",
      "Pistols ×3",
      "Blunderbusses ×2",
      "Crossbows ×1",
    ]);
  });

  it("the combat card and the shooting panel show the counts", () => {
    const a = army();
    const entry = defined(buildCombatEntries(a, currentGame())[0]);
    const lines = weaponLinesOf(
      collectWeaponRows(entry),
      a.units[0].id,
      a.units[0].name,
      null,
    );
    expect(JSON.stringify(lines)).toContain("Additional Hand Weapon ×5");
    const shooting = JSON.stringify(shootingView(a));
    for (const name of ["Pistol ×3", "Blunderbuss ×2", "Crossbow ×1"])
      expect(shooting).toContain(name);
  });
});

/**
 * The Brigands with this many of the 20 carrying shields
 * @param {number} shields
 */
const withShields = (shields) => {
  const list = structuredClone(brigandsList);
  const option = list.rare[0].options.find((o) => o.name_en === "Shields");
  if (option) option.stackableCount = shields;
  return defined(parseArmyList(list).units[0]);
};

describe("Motley Crew: different armour", () => {
  it("the majority's save; the rest beside it (4 of 20 with shields)", () => {
    const unit = withShields(4);
    expect(unit.armourSave).toBe("6+");
    expect(unit.otherSaves).toEqual([{ models: 4, save: "5+" }]);
  });

  it("a majority with shields has their save (12 of 20)", () => {
    const unit = withShields(12);
    expect(unit.armourSave).toBe("5+");
    expect(unit.otherSaves).toEqual([{ models: 8, save: "6+" }]);
  });

  it("no counted armour: one save", () => {
    expect(withShields(0).otherSaves ?? []).toEqual([]);
  });

  it("the combat card shows both", () => {
    const a = parseArmyList(structuredClone(brigandsList));
    expect(combatCardText(a, a.units[0].name)).toContain("AS:6+ (4: 5+)");
  });

  it("the rule reminds you of armour and casualties where they matter", () => {
    const rule = defined(findAnyRule("motley crew"));
    const steps = (rule.phases ?? []).map((p) =>
      typeof p === "string" ? p : p.subPhaseId,
    );
    expect(steps).toEqual(expect.arrayContaining(["shoot", "choose-fight"]));
    expect(rule.description).toMatch(/majority/);
  });
});
