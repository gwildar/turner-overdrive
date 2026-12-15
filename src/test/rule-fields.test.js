/**
 * Behaviours as fields on rule and item data, so code reads the field and
 * names no rule or item (docs/superpowers/specs/2026-12-15-data-driven-
 * rendering-design.md). Each field is set exactly on the entries listed.
 */
import { describe, it, expect } from "vitest";
import { SPECIAL_RULES } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { weaponHasRule } from "../helpers.js";
import fs from "node:fs";

/** @param {string} field */
const rulesWith = (field) =>
  [
    ...new Set(
      SPECIAL_RULES.filter((r) => /** @type {any} */ (r)[field]).map(
        (r) => r.id,
      ),
    ),
  ].sort();
/** @param {string} field */
const itemsWith = (field) =>
  [
    ...new Set(
      MAGIC_ITEMS.filter((i) => /** @type {any} */ (i)[field]).map(
        (i) => i.name,
      ),
    ),
  ].sort();

describe("rule fields", () => {
  it.each([
    ["causesFear", ["fear", "terror"]],
    ["causesTerror", ["terror"]],
    ["immuneToPsychology", ["immune to psychology"]],
    ["impetuous", ["impetuous"]],
    ["magicalAttacks", ["magical attacks", "the grail vow"]],
    ["combatVow", ["the grail vow", "the questing vow"]],
    ["mountChargeRule", ["counter charge", "first charge", "furious charge"]],
    ["fleeRerollOnes", ["finest warhorses"]],
    ["prayedBlessing", ["blessings of the lady"]],
    ["keepsBlessing", ["the grail vow"]],
    ["wardNeedsBlessing", ["warriors of faith"]],
  ])("%s", (field, ids) => {
    expect(rulesWith(field)).toEqual([...ids].sort());
  });
});

/** Items whose grantsRules has `rule` @param {string} rule */
const itemsGranting = (rule) =>
  [
    ...new Set(
      MAGIC_ITEMS.filter((i) =>
        (i.grantsRules ?? []).some((r) => r.toLowerCase() === rule),
      ).map((i) => i.name),
    ),
  ].sort();

describe("item fields", () => {
  it("items that give Impetuous grant it (not Da Thinkin' Orc's 'At, which takes it away)", () => {
    expect(itemsGranting("impetuous")).toEqual(
      [
        "Berserker Blade",
        "Blood of Caledor",
        "Errantry Banner",
        "The Crown of Fury",
        "Virtue of the Impetuous Knight",
      ].sort(),
    );
  });

  it("items that give their bearer's attacks Magical Attacks grant it (not a ward against them, nor a breath weapon's own)", () => {
    expect(itemsGranting("magical attacks")).toEqual(
      [
        "A Resplendence of Luminescents",
        "Order of the Knights of Morr",
        "Venom of the Firefly Frog",
      ].sort(),
    );
  });

  it("fleeRerollOnes", () => {
    expect(itemsWith("fleeRerollOnes")).toEqual(["Da Banner of Da Nomadz"]);
  });
});

describe("weaponHasRule: a weapon's rule by name, as hasRule reads a unit's", () => {
  it.each([
    [["Breath Weapon"], "breath weapon", true],
    [["Breath Weapon. No armour saves."], "breath weapon", true],
    [["cumbersome"], "cumbersome", true],
    [["Armour Bane (1, Cold One only)"], "armour bane", true],
    [["Fight In Extra Rank. Charge turn only."], "charge turn only", true],
    [["Armour Bane (1), Magical Attacks."], "magical attacks", true],
    [
      ["The unit gains the Armour Bane (2) special rule."],
      "armour bane",
      false,
    ],
    [["Quick Shot"], "cumbersome", false],
  ])("%j has %s: %s", (rules, id, has) => {
    expect(weaponHasRule({ rules }, id)).toBe(has);
  });

  it("no code finds these weapon rules with its own regex", () => {
    const code = ["src/context/shooting.js", "src/parsers/resolve.js"]
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    expect(code).not.toMatch(
      /\/\^?(Breath Weapon|cumbersome|breath weapon|Armour Bane|charge turn only)/,
    );
  });
});
