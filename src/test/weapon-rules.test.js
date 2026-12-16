/**
 * A weapon's rules, parsed once into WeaponRule objects: a known rule
 * with its parameter, or one note
 */
import { describe, it, expect } from "vitest";
import { parseWeaponRules, withParsedRules } from "../parsers/weapon-rules.js";

/** @param {string} text @param {string} id @param {string | null} [param] */
const rule = (text, id, param = null) => ({ text, id, param });
/** @param {string} text */
const note = (text) => ({ text, id: null, param: null });
/** Its rules' text, id and param (not whether each stands alone)
 * @param {string[]} rules */
const parse = (rules) =>
  parseWeaponRules(rules).map((r) => ({
    text: r.text,
    id: r.id,
    param: r.param,
  }));

describe("parseWeaponRules", () => {
  it("a rule, its parameter, then a note", () =>
    expect(parse(["Armour Bane (1). Charge turn only."])).toEqual([
      rule("Armour Bane (1)", "armour bane", "1"),
      note("Charge turn only."),
    ]));
  it("a rule then a sentence", () =>
    expect(
      parse(["Requires Two Hands. AP -2 vs enemies it charged this turn."]),
    ).toEqual([
      rule("Requires Two Hands", "requires two hands"),
      note("AP -2 vs enemies it charged this turn."),
    ]));
  it("rules split by a comma", () =>
    expect(parse(["Armour Bane (1), Magical Attacks."])).toEqual([
      rule("Armour Bane (1)", "armour bane", "1"),
      rule("Magical Attacks", "magical attacks"),
    ]));
  it("a comma inside brackets is the parameter's", () =>
    expect(parse(["Armour Bane (1, Cold One only)"])).toEqual([
      rule("Armour Bane (1, Cold One only)", "armour bane", "1, Cold One only"),
    ]));
  it("a long note stays one note", () => {
    const s =
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template. More.';
    expect(parse([s])).toEqual([note(s)]);
  });
  it("a rule after a note stays in the note", () =>
    expect(parse(["Charge turn only. Armour Bane (1)"])).toEqual([
      note("Charge turn only. Armour Bane (1)"),
    ]));
  it("a magic weapon's effect is one note", () =>
    expect(
      parse([
        "Magical Attacks. The wielder re-rolls failed rolls To Wound, and more.",
      ]),
    ).toEqual([
      rule("Magical Attacks", "magical attacks"),
      note("The wielder re-rolls failed rolls To Wound, and more."),
    ]));
  it("a rule written on its own stands alone", () =>
    expect(
      parseWeaponRules([
        "Ponderous",
        "Multiple Wounds (D3). No armour saves.",
      ]).map((r) => r.alone),
    ).toEqual([true, false, false]));
  it("Bombardment brings Indirect Fire, once", () => {
    expect(
      parseWeaponRules(['Bombardment (3" blast)', "Cumbersome"]).map(
        (r) => r.id,
      ),
    ).toEqual(["bombardment", "cumbersome", "indirect fire"]);
    expect(
      parseWeaponRules(["Bombardment", "Indirect Fire"]).filter(
        (r) => r.id === "indirect fire",
      ),
    ).toHaveLength(1);
  });
  it("withParsedRules adds them once", () => {
    const w = withParsedRules({ name: "Lance", rules: ["Armour Bane (1)"] });
    expect(w.parsedRules).toEqual(parseWeaponRules(["Armour Bane (1)"]));
    expect(withParsedRules(w)).toBe(w);
  });
  it("withParsedRules parses a copy with new rules again", () => {
    const w = withParsedRules({ name: "Axe", rules: ["Cumbersome"] });
    const runic = withParsedRules({ ...w, rules: ["Magical Attacks"] });
    expect(runic.parsedRules.map((r) => r.id)).toEqual(["magical attacks"]);
  });
});
