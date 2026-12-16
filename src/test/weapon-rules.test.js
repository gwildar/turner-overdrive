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

describe("parseWeaponRules", () => {
  it("a rule, its parameter, then a note", () =>
    expect(parseWeaponRules(["Armour Bane (1). Charge turn only."])).toEqual([
      rule("Armour Bane (1)", "armour bane", "1"),
      note("Charge turn only"),
    ]));
  it("a rule then a sentence", () =>
    expect(
      parseWeaponRules([
        "Requires Two Hands. AP -2 vs enemies it charged this turn.",
      ]),
    ).toEqual([
      rule("Requires Two Hands", "requires two hands"),
      note("AP -2 vs enemies it charged this turn"),
    ]));
  it("rules split by a comma", () =>
    expect(parseWeaponRules(["Armour Bane (1), Magical Attacks."])).toEqual([
      rule("Armour Bane (1)", "armour bane", "1"),
      rule("Magical Attacks", "magical attacks"),
    ]));
  it("a comma inside brackets is the parameter's", () =>
    expect(parseWeaponRules(["Armour Bane (1, Cold One only)"])).toEqual([
      rule("Armour Bane (1, Cold One only)", "armour bane", "1, Cold One only"),
    ]));
  it("a long note stays one note", () => {
    const s =
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template. More.';
    expect(parseWeaponRules([s])).toEqual([note(s.replace(/\.$/, ""))]);
  });
  it("a rule after a note stays in the note", () =>
    expect(parseWeaponRules(["Charge turn only. Armour Bane (1)"])).toEqual([
      note("Charge turn only. Armour Bane (1)"),
    ]));
  it("a magic weapon's effect is one note", () =>
    expect(
      parseWeaponRules([
        "Magical Attacks. The wielder re-rolls failed rolls To Wound, and more.",
      ]),
    ).toEqual([
      rule("Magical Attacks", "magical attacks"),
      note("The wielder re-rolls failed rolls To Wound, and more"),
    ]));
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
    expect(w.parsedRules).toEqual([
      rule("Armour Bane (1)", "armour bane", "1"),
    ]);
    expect(withParsedRules(w)).toBe(w);
  });
  it("withParsedRules parses a copy with new rules again", () => {
    const w = withParsedRules({ name: "Axe", rules: ["Cumbersome"] });
    const runic = withParsedRules({ ...w, rules: ["Magical Attacks"] });
    expect(runic.parsedRules.map((r) => r.id)).toEqual(["magical attacks"]);
  });
});
