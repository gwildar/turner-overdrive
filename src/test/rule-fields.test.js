/**
 * Behaviours as fields on rule and item data, so code reads the field and
 * names no rule or item (docs/superpowers/specs/2026-12-15-data-driven-
 * rendering-design.md). Each field is set exactly on the entries listed.
 */
import { describe, it, expect } from "vitest";
import { SPECIAL_RULES } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { hasWeaponRule } from "../utils/rules.js";
import { withParsedRules } from "../parsers/weapon-rules.js";
import { withRuleFlags } from "../parsers/profiles.js";
import { findRule } from "../data/special-rules.js";
import fs from "node:fs";
import { LORES } from "../data/spells.js";
import { spellEffect, spellMoves } from "../data/spell-effects.js";
import { COMMAND_BUFFS, START_OF_TURN_ROLLS } from "../data/buffs.js";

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

describe("hasWeaponRule: a weapon's rule by id, from its parsed rules", () => {
  it.each([
    [["Breath Weapon"], "breath weapon", true],
    [["Breath Weapon. No armour saves."], "breath weapon", true],
    [["cumbersome"], "cumbersome", true],
    [["Armour Bane (1, Cold One only)"], "armour bane", true],
    [["Fight In Extra Rank. Charge turn only."], "fight in extra rank", true],
    [["Armour Bane (1), Magical Attacks."], "magical attacks", true],
    [
      ["The unit gains the Armour Bane (2) special rule."],
      "armour bane",
      false,
    ],
    [["Quick Shot"], "cumbersome", false],
  ])("%j has %s: %s", (rules, id, has) => {
    expect(hasWeaponRule(withParsedRules({ rules }), id)).toBe(has);
  });

  it("no weapon, or no rules", () => {
    expect(hasWeaponRule(null, "cumbersome")).toBe(false);
    expect(hasWeaponRule({ parsedRules: [] }, "cumbersome")).toBe(false);
  });

  it("no code finds these weapon rules with its own regex", () => {
    const code = ["src/shooting/views/shooting.js", "src/parsers/resolve.js"]
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    expect(code).not.toMatch(
      /\/\^?(Breath Weapon|cumbersome|breath weapon|Armour Bane|charge turn only)/,
    );
  });
});

describe("chip presentation from rule data", () => {
  /** @param {"icon" | "tint" | "mustNotMiss"} field */
  const byId = (field) =>
    Object.fromEntries(
      SPECIAL_RULES.filter((r) => r[field]).map((r) => [r.id, r[field]]),
    );

  it("icons: so they don't stand out by colour alone", () => {
    expect(byId("icon")).toEqual({
      terror: "\u{1F480}",
      fear: "\u{1F628}",
      swiftstride: "\u{1F4A8}",
      ethereal: "\u{1F47B}",
      frenzy: "\u{1F92A}",
      // under a weapon, beside its other rules
      "magical attacks": "\u2728",
      "poisoned attacks": "\u2620\uFE0F",
    });
  });

  it("tints", () => {
    expect(byId("tint")).toEqual({
      terror: "text-wh-red",
      fear: "text-wh-fear",
      swiftstride: "text-wh-phase-movement",
      ethereal: "text-wh-ethereal",
      frenzy: "text-wh-frenzy",
      "magical attacks": "text-wh-magical",
      "poisoned attacks": "text-wh-poison",
    });
  });

  it("must-not-miss rules", () => {
    expect(Object.keys(byId("mustNotMiss")).sort()).toEqual(
      ["frenzy", "impetuous", "stupidity", "terror"].sort(),
    );
  });

  it("the chip code keeps no maps of rule ids", () => {
    const chips = ["src/core/rules/step-chips.js", "src/widgets/chip.js"]
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");
    expect(chips).not.toMatch(/RULE_TINTS|RULE_ICONS|MUST_NOT_MISS|"terror"/);
  });
});

describe("item behaviour from fields, not effect text", () => {
  it("an item whose effect gives a bound spell has boundSpell (not one that only mentions them)", () => {
    const mentionsOnly = [
      "Daemon Heart",
      "Icon of Sorcery*",
      "The Pariah Stone",
    ];
    const missing = MAGIC_ITEMS.filter(
      (i) =>
        /bound spell/i.test(i.effect ?? "") &&
        !i.boundSpell &&
        !mentionsOnly.includes(i.name),
    ).map((i) => i.name);
    expect(missing).toEqual([]);
  });

  it("a howdah is a mount kind its rule names", () => {
    expect(findRule("howdah")?.mountKind).toBe("howdah");
    const resolve = fs.readFileSync("src/parsers/resolve.js", "utf8");
    expect(resolve).not.toMatch(/\/\^howdah/i);
  });
});

describe("spells and abilities that change how a unit moves say so", () => {
  const MOVES = /movement|move|fly|charge/i;

  it("spellMoves: every lore spell whose effect is about moving", () => {
    const wrong = Object.values(LORES)
      .flatMap((lore) => lore.spells ?? [])
      .filter(
        (s) => spellMoves(s.name) !== MOVES.test(spellEffect(s.name) ?? ""),
      )
      .map((s) => s.name);
    expect(wrong).toEqual([]);
  });

  it("buffs and their choices: moves on exactly those about moving", () => {
    const wrong = Object.entries({
      ...COMMAND_BUFFS,
      ...START_OF_TURN_ROLLS,
    }).flatMap(([id, b]) => [
      ...(b.effect && Boolean(b.moves) !== MOVES.test(b.effect) ? [id] : []),
      ...(b.choices ?? [])
        .filter((c) => Boolean(c[2]?.moves) !== MOVES.test(c[1]))
        .map((c) => `${id}: ${c[0]}`),
    ]);
    expect(wrong).toEqual([]);
  });

  it("items whose Command buff is about moving", () => {
    expect(itemsWith("moves")).toEqual(
      ["Arch-Lightning Rod", "Icon of Heavenly Fury", "Storm Banner"].sort(),
    );
  });

  it("a spell on the caster and their unit has range Self", () => {
    const wrong = Object.values(LORES)
      .flatMap((lore) => lore.spells ?? [])
      .filter(
        (s) =>
          /the caster and their unit|the caster's unit/i.test(
            spellEffect(s.name) ?? "",
          ) && !/^self$/i.test(s.range ?? ""),
      )
      .map((s) => s.name);
    expect(wrong).toEqual([]);
  });
});

describe("withRuleFlags: a combat weapon's tags and line, from its parsed rules", () => {
  it("Magical Attacks is a tag; the rest is its line", () => {
    const w = withRuleFlags({
      name: "Sword",
      rules: ["Magical Attacks", "Armour Bane (1). Charge turn only."],
    });
    expect(w.magicalAttacks).toBe(true);
    expect(w.lineRules.map((r) => r.text)).toEqual([
      "Armour Bane (1)",
      "Charge turn only.",
    ]);
  });

  it("an Extra Attacks its A shows is left out", () =>
    expect(
      withRuleFlags({
        name: "Claws",
        attacks: "2",
        rules: ["Extra Attacks (+1)"],
      }).lineRules,
    ).toEqual([]));

  it("a note that mentions Poisoned Attacks isn't the rule", () =>
    expect(
      withRuleFlags({
        name: "Spear",
        rules: ["The wielder's unit gains poisoned attacks when it charges."],
      }).poisonedAttacks,
    ).toBe(false));
});
