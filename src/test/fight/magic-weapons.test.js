/** Magic weapons in the charge odds: what counts, and what says it doesn't */
import { describe, it, expect } from "vitest";
import { MAGIC_ITEMS } from "../../data/magic-items.js";
import { fightRound } from "../../fight/rules/round.js";
import { strikesOf } from "../../fight/rules/strikes.js";
import { rolls, side, strike } from "./sides.js";
import { armyFrom, built, listNames } from "./sides-from-lists.js";

/** A model's strikes with one weapon @param {any} weapon */
const strikesWith = (weapon) => {
  const fighter = {
    role: "rider",
    name: "Thane",
    a: "3",
    i: "3",
    ws: "5",
    s: "4",
    weapons: [{ s: "S", ap: "—", rules: [], notes: [], ...weapon }],
  };
  return strikesOf(
    /** @type {any} */ ({
      unitName: "Thane",
      fighters: [fighter],
      detachments: [],
      riderTags: { rules: [], markers: [] },
      crewTags: { rules: [], markers: [] },
      tags: { rules: [], markers: [] },
    }),
    /** @type {any} */ (fighter),
    {
      active: [],
      now: /** @type {any} */ ({ charged: 0, wasCharged: false, enemy: {} }),
      weapon: null,
      troopType: "HI",
    },
  );
};
/** @param {string[]} items */
const runic = (...items) =>
  strikesWith({ name: "Runic Hand Weapon", magical: true, items });

describe("runes on a weapon", () => {
  it("Skalf Blackhammer wounds on a 2+; Alaric the Mad allows no armour", () => {
    expect(runic("Master Rune of Skalf Blackhammer").strikes[0].woundsOn).toBe(
      2,
    );
    expect(runic("Master Rune of Alaric the Mad").strikes[0].noSaves).toBe(
      "armour",
    );
  });

  it("one the odds leave out is listed, however many there are", () => {
    const { notCounted } = runic("Grudge Rune ×2", "Rune of Fury");
    expect(notCounted.map((r) => r.name)).toEqual(["Grudge Rune"]);
  });

  it("each rune used in combat says what it does, or that it's left out", () => {
    const silent = MAGIC_ITEMS.filter(
      (i) =>
        i.rune === "weapon" &&
        i.phases.includes("combat") &&
        !i.fight &&
        !i.runeMod &&
        !i.statMods,
    );
    expect(silent.map((i) => i.name)).toEqual([]);
  });
});

it("no armour save, or no Ward save either", () => {
  /** @param {any} noSaves */
  const dealt = (noSaves) =>
    fightRound(
      [
        side([{ front: 1, contact: 1, strikes: [strike({ i: 5, noSaves })] }]),
        side([{ as: 2, ward: { base: 2 }, strikes: [] }]),
      ],
      rolls(4, 4, 6),
    ).wounds[0];
  expect(dealt(undefined)).toBe(0);
  expect(dealt("armour")).toBe(0);
  expect(dealt("armour and ward")).toBe(1);
});

describe("in an army", async () => {
  const armies = await Promise.all(listNames().map(armyFrom));
  /** @param {string} item */
  const bearer = (item) => {
    for (const army of armies)
      for (const unit of army.units)
        if (unit.magicItems?.some((i) => i.name === item))
          return built(army, unit);
    throw new Error(`no ${item}`);
  };

  it("the Blade of Revered Tzunki allows neither save, and is all counted", () => {
    const { side: s, notCounted } = bearer("Blade of Revered Tzunki");
    expect(s.squads[0].strikes[0].noSaves).toBe("armour and ward");
    expect(notCounted.map((r) => r.name)).not.toContain(
      "Blade of Revered Tzunki",
    );
  });

  it("a weapon counted but for an effect of its own says so", () => {
    expect(bearer("Beast Reaver").notCounted).toContainEqual({
      name: "Beast Reaver",
      ruleId: null,
      partly: true,
    });
  });

  it("who fights with a magic weapon is named, a champion too", () => {
    expect(bearer("Beast Reaver").magicWeapons).toEqual([
      expect.objectContaining({ weapon: "Beast Reaver" }),
    ]);
    const [own] = bearer("Grudge Rune").magicWeapons;
    expect(own.weapon).toBe("Runic Great Weapon");
  });
});
