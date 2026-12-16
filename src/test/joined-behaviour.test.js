/**
 * What the step snapshots don't show (no character joined there): a
 * joined character's Impetuous, and Magical Attacks from items
 */
import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy, startGame, combatCardText } from "./helpers.js";
import { saveCharacterAssignments } from "../state.js";
import { parseArmyList } from "../army.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

beforeEach(() => localStorage.clear());

/** @param {string} html */
const text = (html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent ?? "").replace(/\s+/g, " ");
};

describe("Impetuous: a unit that includes an Impetuous model", () => {
  it("a joined Paladin's Virtue of the Impetuous Knight flags the knights", async () => {
    const { renderChargeContext } = await import("../movement/views/charge.js");
    const army = loadArmy("bretonnia");
    const knights = "Knights of the Realm x7";
    const before = text(renderChargeContext(army));
    expect(before).not.toMatch(new RegExp(`${knights}[^·]*?Impetuous`));
    saveCharacterAssignments({
      "paladin.jbbeiara": "mounted-knights-of-the-realm.elpexdyx",
    });
    const html = text(renderChargeContext(army));
    expect(html).toMatch(new RegExp(`${knights}.*Impetuous`));
  });
});

describe("Magical Attacks from an item", () => {
  /** The exiles' Paladin with these items, on its own combat card */
  function paladinWith(/** @type {string} */ item) {
    const json = structuredClone(/** @type {any} */ (exiles));
    const paladin = json.characters.find(
      (/** @type {any} */ c) => c.name_en === "Paladin",
    );
    paladin.items = [{ selected: [{ name_en: item, amount: 1 }] }];
    const army = startGame(parseArmyList(json));
    return {
      army,
      unit: army.units.find((u) => u.name === "Paladin"),
    };
  }

  it("one that gives its bearer's attacks Magical Attacks grants the rule", () => {
    const { unit } = paladinWith("A Resplendence of Luminescents");
    expect(unit?.specialRules.map((r) => r.displayName)).toContain(
      "Magical Attacks",
    );
  });

  it("a ward against Magical Attacks doesn't make the bearer's attacks magical", () => {
    const { army, unit } = paladinWith("Talisman of the Soaring Eagle");
    expect(unit?.magicItems.map((i) => i.name)).toContain(
      "Talisman of the Soaring Eagle",
    );
    expect(combatCardText(army, "Paladin")).not.toContain("Magical Attacks");
  });
});
