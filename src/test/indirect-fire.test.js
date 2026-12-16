/**
 * Indirect Fire (Rulebook, p. 225): a weapon that shoots by Bombardment
 * may fire without line of sight, so every such weapon carries the rule
 */
import { describe, it, expect, afterEach } from "vitest";
import { resolveShootingWeapons } from "../parsers/weapons.js";
import { findRule } from "../data/special-rules.js";
import { importArmy } from "../army.js";
import { startGame } from "./helpers.js";
import { openArmyList } from "../tools/army-list-sheet.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

/** @param {string} kit */
const rulesOf = (kit) =>
  (resolveShootingWeapons([kit])[0]?.parsedRules ?? []).map((r) => r.text);

describe("Indirect Fire", () => {
  afterEach(() => document.getElementById("army-list")?.remove());

  it("is a rule with its text", () => {
    expect(findRule("indirect fire")?.description).toMatch(/line of sight/);
  });

  it("comes with every Bombardment weapon, however Bombardment is written", () => {
    expect(rulesOf("Field Trebuchet")).toContain("Indirect Fire");
    expect(rulesOf("Mortar")).toContain("Indirect Fire");
    expect(rulesOf("Screaming Skull Catapult")).toContain("Indirect Fire");
  });

  it("not with a weapon that doesn't shoot by Bombardment", () => {
    expect(rulesOf("Bombard")).not.toContain("Indirect Fire");
    expect(rulesOf("Great Cannon")).not.toContain("Indirect Fire");
    expect(rulesOf("Longbow")).not.toContain("Indirect Fire");
  });

  it("shows on a Field Trebuchet's line in the army list", () => {
    const json = structuredClone(/** @type {any} */ (exiles));
    json.rare = [
      ...(json.rare ?? []),
      {
        name_en: "Field Trebuchet",
        id: "indirect-fire.test",
        points: 100,
        command: [],
        equipment: [{ name_en: "Field Trebuchet", active: true, id: 0 }],
        armor: [],
        options: [],
        specialRules: { name_en: "Levies" },
      },
    ];
    startGame(importArmy(json));
    openArmyList();
    const line = document.querySelector(
      '[data-army-list-unit^="field trebuchet"] [data-weapon-line]',
    );
    expect(
      line?.querySelector('[data-info^="rule:indirect fire"]'),
    ).not.toBeNull();
  });
});
