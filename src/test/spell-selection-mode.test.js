import { partial } from "./typed.js";
import { describe, it, expect } from "vitest";
import { deriveSpellSelectionMode, spellLimitOf } from "../parsers/resolve.js";

describe("deriveSpellSelectionMode", () => {
  it("returns defaults when no relevant items or rules", () => {
    expect(deriveSpellSelectionMode([], [])).toEqual({
      canChoose: false,
      multiLore: false,
      wizardingHat: false,
      maxSpells: null,
      extraSpells: 0,
      spellLimit: null,
    });
  });

  it("sets canChoose for Lore Familiar", () => {
    const result = deriveSpellSelectionMode(
      [partial({ name: "Lore Familiar", type: "arcane-item" })],
      [],
    );
    expect(result).toEqual({
      canChoose: true,
      multiLore: false,
      wizardingHat: false,
      maxSpells: null,
      extraSpells: 0,
      spellLimit: null,
    });
  });

  it("sets multiLore for Arcane Familiar", () => {
    const result = deriveSpellSelectionMode(
      [partial({ name: "Arcane Familiar", type: "arcane-item" })],
      [],
    );
    expect(result).toEqual({
      canChoose: false,
      multiLore: true,
      wizardingHat: false,
      maxSpells: null,
      extraSpells: 0,
      spellLimit: null,
    });
  });

  it("sets maxSpells to 1 for Cursed Coven", () => {
    const result = deriveSpellSelectionMode(
      [],
      [partial({ id: "cursed coven", displayName: "Cursed Coven" })],
    );
    expect(result).toEqual({
      canChoose: false,
      multiLore: false,
      wizardingHat: false,
      maxSpells: 1,
      extraSpells: 0,
      spellLimit: null,
    });
  });

  it("combines flags when multiple items are present", () => {
    const result = deriveSpellSelectionMode(
      [
        partial({ name: "Lore Familiar", type: "arcane-item" }),
        partial({ name: "Arcane Familiar", type: "arcane-item" }),
      ],
      [],
    );
    expect(result.canChoose).toBe(true);
    expect(result.multiLore).toBe(true);
    expect(result.maxSpells).toBeNull();
  });

  it("is case-insensitive for item names", () => {
    const result = deriveSpellSelectionMode(
      [partial({ name: "arcane familiar", type: "arcane-item" })],
      [],
    );
    expect(result.multiLore).toBe(true);
  });

  it("counts items that add a spell", () => {
    const result = deriveSpellSelectionMode(
      [
        partial({ name: "Silvery Wand", type: "arcane-item" }),
        partial({ name: "Tome of Midnight", type: "arcane-item" }),
      ],
      [],
    );
    expect(result.extraSpells).toBe(2);
  });
});

describe("spellLimitOf", () => {
  const mode = (/** @type {object} */ over) => ({
    ...deriveSpellSelectionMode([], []),
    ...over,
  });

  it("is the Level of Wizardry", () => {
    expect(spellLimitOf(mode({}), 3)).toBe(3);
  });

  it("adds what items give", () => {
    expect(spellLimitOf(mode({ extraSpells: 1 }), 2)).toBe(3);
  });

  it("is 1 for the Cursed Coven and a Wizarding Hat", () => {
    expect(spellLimitOf(mode({ maxSpells: 1 }), 2)).toBe(1);
    expect(spellLimitOf(mode({ wizardingHat: true }), 1)).toBe(1);
  });

  it("is unknown without a Level", () => {
    expect(spellLimitOf(mode({}), null)).toBeNull();
  });
});
