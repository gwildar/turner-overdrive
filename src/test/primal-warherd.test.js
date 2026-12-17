/**
 * A Primal Warherd: Gors and Ungors in one unit, each with its own kit and
 * save, from either builder (Old World Builder's detachments, Battle
 * Builder's modelQuantities)
 */
import { describe, it, expect } from "vitest";
import { parseArmyList, importArmy, convertArmyFile } from "../army.js";
import { fightersOf } from "../parsers/profiles.js";
import { defined } from "./typed.js";
import wildHerd from "./fixtures/wild-herd.owb.json";
import beastmenB from "./fixtures/beastmen-b.bb.json";

/** @param {any} unit */
const rows = (unit) =>
  defined(fightersOf(unit)).fighters.map((f) => [
    f.name,
    /** @type {any} */ (f).count ?? null,
    f.weapons.map((w) => w.name),
  ]);

describe("Old World Builder: the Gors and Ungors detachments", () => {
  const herd = () =>
    defined(
      parseArmyList(structuredClone(wildHerd)).units.find((u) =>
        /warherd/i.test(u.name),
      ),
    );

  it("11 Gors and 11 Ungors: 22 models, 143 points", () => {
    const unit = herd();
    expect(unit.strength).toBe(22);
    expect(unit.points).toBe(143);
    expect(unit.detachments).toEqual([]);
  });

  it("each with its own kit", () => {
    expect(rows(herd())).toEqual([
      ["Ungor", 11, ["Hand Weapon", "Thrusting Spear"]],
      ["Foe-render", null, ["Hand Weapon"]],
      ["Gor", 11, ["Hand Weapon"]],
    ]);
  });

  it("both with shields: 6+", () => {
    const unit = herd();
    expect(unit.armourSave).toBe("6+");
    expect(unit.otherSaves ?? []).toEqual([]);
  });
});

describe("Battle Builder: modelQuantities and kit named for each", () => {
  const herd = async () =>
    defined(
      importArmy(await convertArmyFile(structuredClone(beastmenB))).units.find(
        (u) => /warherd/i.test(u.name),
      ),
    );

  it("11 Gors with additional hand weapons, 10 Ungors with spears, the Foe-render's great weapon", async () => {
    const unit = await herd();
    expect(unit.strength).toBe(21);
    expect(rows(unit)).toEqual([
      ["Ungor", 10, ["Hand Weapon", "Thrusting Spear"]],
      ["Foe-render", null, ["Hand Weapon", "Great Weapon"]],
      ["Gor", 11, ["Hand Weapon", "Additional Hand Weapon"]],
    ]);
  });

  it("the Gors' save is the majority's (none), the Ungors' beside it", async () => {
    const unit = await herd();
    expect(unit.armourSave).toBe(null);
    expect(unit.otherSaves).toEqual([{ models: 10, save: "6+" }]);
  });
});
