/**
 * Units of kinds priced and kitted apart (a Squig Herd's Herders and
 * Squigs), and kit taken more than once (three Runes of Fury), from either
 * builder
 */
import { describe, it, expect } from "vitest";
import { parseArmyList, importArmy, convertArmyFile } from "../army.js";
import { fightersOf } from "../parsers/profiles.js";
import { defined } from "./typed.js";
import { combatCardText } from "./helpers.js";
import squigsList from "./fixtures/orc-and-goblin-squigs.owb.json";
import slayersList from "./fixtures/slayer-host.owb.json";
import squigHerdBb from "./fixtures/squig-herd.bb.json";
import runeOfFuryBb from "./fixtures/rune-of-fury.bb.json";
import beastmenB from "./fixtures/beastmen-b.bb.json";
import dwarfRunes from "./fixtures/dwarfs-runes.owb.json";

/** @param {any} unit */
const rows = (unit) =>
  defined(fightersOf(unit)).fighters.map((f) => [
    f.name,
    /** @type {any} */ (f).count ?? null,
    f.weapons.map((/** @type {any} */ w) =>
      w.models ? `${w.name} ×${w.models}` : w.name,
    ),
  ]);

/** @param {any} json */
const fromBattleBuilder = async (json) =>
  importArmy(await convertArmyFile(structuredClone(json)));

describe("a Squig Herd: its Herders and its Squigs", () => {
  /** Old World Builder: 13 Squigs (the unit's size), 5 Herders, 3 spears */
  const owbHerd = () => {
    const json = /** @type {any} */ (structuredClone(squigsList));
    const raw = json.core.find((/** @type {any} */ u) =>
      u.id.startsWith("night-goblin-squig-herd"),
    );
    raw.strength = 13;
    const option = (/** @type {string} */ name) =>
      raw.options.find((/** @type {any} */ o) => o.name_en === name);
    option("Squig Herder").stackableCount = 5;
    option("Thrusting spears for Squig Herder").stackableCount = 3;
    const army = parseArmyList(json);
    return { army, unit: defined(army.units.find((u) => u.id === raw.id)) };
  };

  it("Old World Builder: 18 models, the Herders an option beside the Squigs", () => {
    const { unit } = owbHerd();
    expect(unit.name).toBe("Night Goblin Squig Herd");
    expect(unit.strength).toBe(18);
    expect(unit.points).toBe(148);
    expect(rows(unit)).toEqual([
      ["Cave Squig", 13, ["Huge Gob"]],
      ["Squig Herder", 5, ["Hand Weapon", "Thrusting Spear ×3"]],
    ]);
  });

  it("Battle Builder: 8 Squigs and 4 Herders, each at its own cost", async () => {
    const army = await fromBattleBuilder(squigHerdBb);
    const unit = defined(army.units.find((u) => /squig herd/i.test(u.name)));
    expect(unit.strength).toBe(12);
    // 8 × 10 + 4 × 3, and 3 spears at 1
    expect(unit.points).toBe(95);
    expect(rows(unit)).toEqual([
      ["Cave Squig", 8, ["Huge Gob"]],
      ["Squig Herder", 4, ["Hand Weapon", "Thrusting Spear ×3"]],
    ]);
  });

  it("an untouched Old World Builder herd: 5 Squigs and the Herder it must have", () => {
    const json = structuredClone(squigsList);
    const army = parseArmyList(json);
    const unit = defined(army.units.find((u) => /squig herd/i.test(u.name)));
    expect(unit.strength).toBe(6);
  });
});

describe("Battle Builder: models that cost their own", () => {
  it("a Primal Warherd's Ungors are 6 points, its Gors 7", async () => {
    const army = await fromBattleBuilder(beastmenB);
    const unit = defined(army.units.find((u) => /warherd/i.test(u.name)));
    // 11 Gors and 10 Ungors (137), and the options the list takes
    expect(unit.points).toBe(175);
  });
});

describe("a rune taken three times", () => {
  it("Battle Builder: three Runes of Fury are one rune, three times: +3 Attacks", async () => {
    const army = await fromBattleBuilder(runeOfFuryBb);
    const king = defined(army.units.find((u) => u.name === "King"));
    expect(king.magicItems.map((m) => m.name)).toEqual(["Rune of Fury"]);
    // a King's 4 Attacks, and 3
    expect(defined(fightersOf(king)).fighters[0].a).toBe("7");
  });

  it("Old World Builder's amount: the same", () => {
    /** @param {number} amount */
    const slayerA = (amount) => {
      const json = /** @type {any} */ (structuredClone(slayersList));
      const raw = json.characters.find((/** @type {any} */ u) =>
        u.id.startsWith("daemon-slayer"),
      );
      const slot = raw.items.find((/** @type {any} */ s) =>
        s.selected?.some((/** @type {any} */ i) => i.type === "weapon-runes"),
      );
      const rune = structuredClone(slot.selected[0]);
      slot.selected.push({ ...rune, name_en: "Rune of Fury", amount });
      const army = parseArmyList(json);
      const unit = defined(army.units.find((u) => u.id === raw.id));
      return Number(defined(fightersOf(unit)).fighters[0].a);
    };
    expect(slayerA(3) - slayerA(1)).toBe(2);
  });
});

describe("a rune taken three times on the combat card", () => {
  it("Battle Builder's King: A7, Rune of Fury ×3 on his weapon once", async () => {
    const army = await fromBattleBuilder(runeOfFuryBb);
    const text = combatCardText(army, "King");
    expect(text).toContain("A7 ");
    expect(text.split("Rune of Fury ×3").length - 1).toBe(1);
  });
});

describe("a weapon's runes on the combat card", () => {
  it("Old World Builder's Longbeard Elder: each rune once, on his weapon", () => {
    const army = parseArmyList(structuredClone(dwarfRunes));
    const text = combatCardText(army, "Longbeard");
    for (const rune of ["Rune of Banishment", "Rune of Fury"])
      expect(text.split(rune).length - 1).toBe(1);
  });
});
