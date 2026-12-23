/**
 * Engine of the Gods: one spell in the legacy rules and v1.5; two, at a
 * lower Power Level, in the Lizardmen draft v1.5.2.2
 */
import { describe, it, expect, beforeEach } from "vitest";
import { defined } from "./typed.js";
import { loadArmy } from "./helpers.js";
import { currentGame, saveSupplementVersion } from "../state.js";
import { getKnownSpells } from "../magic/rules/caster.js";
import { findRule } from "../data/special-rules.js";

beforeEach(() => localStorage.clear());

/** @param {string} version */
const spellsIn = (version) => {
  saveSupplementVersion("lm-renegade", version);
  const engine = defined(
    loadArmy("lizardmen").units.find((u) =>
      u.id.startsWith("ancient-stegadon"),
    ),
  );
  return getKnownSpells(engine, currentGame()).map((s) => [
    s.name,
    s.cv,
    s.range,
  ]);
};
/** @param {string} name */
const draftRule = (name) => findRule(name, "lm-renegade v1.5.2.2")?.description;

describe("Engine of the Gods", () => {
  it("v1.5: its one spell, on 8+", () => {
    expect(spellsIn("v1.5")).toEqual([["Engine of the Gods", "8+", '15"']]);
  });

  it("the draft: Burning Alignment on 9+, and Portent of Warding", () => {
    expect(spellsIn("v1.5.2.2")).toEqual([
      ["Burning Alignment", "9+", '15"'],
      ["Portent of Warding", "8+", "Self"],
    ]);
  });

  it("the draft: Power Level 2, and one Engine gives the +1 to Bound spells", () => {
    expect(draftRule("Engine of the Gods")).toContain("Power Level 2");
    for (const name of ["Engine of the Gods", "Arcane Configuration"])
      expect(draftRule(name)).toMatch(/Bound spell.*within 12"/);
  });
});
