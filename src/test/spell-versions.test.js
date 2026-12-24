/** A spell's text in each rules version, and how long each spell lasts */
import { describe, it, expect } from "vitest";
import { LORES } from "../data/spells.js";
import { factsOf } from "../data/spell-effects.js";
import { getRuleset } from "../parsers/resolve.js";
import { castableSpells } from "../magic/rules/combat-spells.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { SPECIAL_RULES } from "../data/special-rules.js";
import {
  SUPPLEMENT_ITEMS,
  SUPPLEMENT_RULES,
} from "../data/supplements/index.js";
import { currentGame } from "../state.js";
import { defined, testUnit } from "./typed.js";

/** Every lore's spells, with the lore's key */
const LINES = Object.entries(LORES).flatMap(([lore, l]) =>
  l.spells.map((s) => ({ lore, spell: s })),
);

/**
 * @param {string} lore
 * @param {string} name
 */
const spellIn = (lore, name) =>
  defined(LORES[lore].spells.find((s) => s.name === name));

/**
 * How long a text says its spell lasts
 * @param {string} text
 */
function saysItLasts(text) {
  if (/^\s*(\w+ only\.\s*)?remains in play/i.test(text)) return "dispelled";
  if (/until the end of your next start of turn/i.test(text))
    return "next-start-end";
  if (/until your next start of turn/i.test(text)) return "next-start";
  if (/^\s*(end of|this) turn:|until the end of (the|this) turn/i.test(text))
    return "turn";
  return undefined;
}

describe("a spell's text fits its rules version", () => {
  it("names the results its Casting Value does", () => {
    const wrong = LINES.filter(({ spell }) => {
      const text = factsOf(spell).effect ?? "";
      const inText = text.match(/\b\d+\+(?=:| regains| D3)/g) ?? [];
      const results = spell.cv.split("/");
      return (
        results.length > 1 &&
        // the first may be left out ("all of them on a 10+")
        (!text.includes(results[1]) || inText.some((n) => !results.includes(n)))
      );
    }).map(({ lore, spell }) => `${lore}: ${spell.name} ${spell.cv}`);
    expect(wrong).toEqual([]);
  });

  it("names the range its line does, for a template", () => {
    const wrong = LINES.filter(({ spell }) => {
      const within = /template within (\d+")/.exec(factsOf(spell).effect ?? "");
      return within && within[1] !== spell.range;
    }).map(({ lore, spell }) => `${lore}: ${spell.name}`);
    expect(wrong).toEqual([]);
  });

  it.each([
    ["lustria", "Apotheosis", /10\+ regains D3 Wounds, 12\+ D3\+1/],
    ["lustria-v1.5", "Apotheosis", /8\+ regains D3 Wounds, 10\+ D3\+1/],
    ["lustria-renegade", "Apotheosis", /8\+ regains 1 Wound, 10\+ D3 Wounds/],
    ["lustria-renegade", "Monsoon", /on 1-3 can't shoot/],
    ["naggaroth", "Black Horror", /dangerous terrain/],
    ["naggaroth-v1.5", "Black Horror", /difficult terrain/],
    ["naggaroth-renegade", "Black Horror", /difficult terrain/],
    ["naggaroth-v1.5", "Cursing Word", /^Remains in Play\. Target -1 WS or BS/],
    ["naggaroth-renegade", "Cursing Word", /^Until your next.*-D3 WS or BS/],
    ["primal-magic", "Flock of Doom", /in combat with the caster/],
    ["athel-loren", "Flock of Doom", /S3 AP-1 hit/],
  ])("%s: %s", (lore, name, text) => {
    expect(factsOf(spellIn(lore, name)).effect).toMatch(text);
  });

  it("the draft's Toothcracker lasts until your next Start of Turn", () => {
    expect(factsOf(spellIn("great-maw", "Toothcracker")).lasts).toBe("turn");
    expect(factsOf(spellIn("great-maw-renegade", "Toothcracker")).lasts).toBe(
      "next-start",
    );
  });

  it("Renegade Daemons have their version's Lore of Daemons", () => {
    const cvs = (/** @type {string} */ version) => {
      const { loreRemaps } = getRuleset("doc-renegade", version);
      return spellIn(loreRemaps.daemons, "Gift of Mutation (Tzeentch)").cv;
    };
    expect(spellIn("daemons", "Gift of Mutation (Tzeentch)").cv).toBe("8+/12+");
    expect(cvs("v1.5")).toBe("7+/10+");
    expect(cvs("v1.5.2.1")).toBe("8+/11+");
  });

  it("the draft's Storm Daemon casts the draft's Warp Lightning", () => {
    const item = SUPPLEMENT_ITEMS.find((i) => i.name === "Storm Daemon");
    const bearer = testUnit({ magicItems: [defined(item)] });
    expect(
      castableSpells(bearer, ["magic-missile"], currentGame())[0],
    ).toMatchObject({ name: "Warp Lightning", cv: "9+" });
  });
});

describe("how long a spell lasts is its own field", () => {
  const bound = [
    ...[...MAGIC_ITEMS, ...SUPPLEMENT_ITEMS].map((i) => i.boundSpell),
    ...[...SPECIAL_RULES, ...SUPPLEMENT_RULES].flatMap(
      (r) => r.boundSpells ?? [],
    ),
  ].flatMap((b) => (b?.type === "enchantment" ? [b] : []));

  it("each enchantment's agrees with its text", () => {
    expect(bound.length).toBeGreaterThan(0);
    const wrong = [
      ...LINES.map(({ spell }) => spell).filter(
        (s) => s.type === "enchantment",
      ),
      ...bound,
    ]
      .map((s) => ({ name: s.name, ...factsOf(s) }))
      .filter((f) => f.lasts !== saysItLasts(f.effect ?? ""))
      .map((f) => f.name);
    expect(wrong).toEqual([]);
  });
});
