import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  deriveSpellSelectionMode,
  spellLimitOf,
} from "../parsers/spell-limits.js";
import { getRuleset, resolveMagicItems } from "../parsers/resolve.js";
import { findAnyRule } from "../data/special-rules.js";
import { importArmy, convertArmyFile } from "../army.js";

/** The mode from real items and rules, by name */
const modeOf = (
  /** @type {string[]} */ items,
  /** @type {string[]} */ rules = [],
) =>
  deriveSpellSelectionMode(
    resolveMagicItems(items),
    rules.map((id) => /** @type {any} */ ({ ...findAnyRule(id), id })),
    null,
  );

const NONE = {
  canChoose: false,
  loreCount: 1,
  wizardingHat: false,
  maxSpells: null,
  extraSpells: 0,
  spellLimit: null,
  signatureLimit: 1,
  signatureLores: [],
  loreLimits: {},
  knowsOneOf: [],
  badge: null,
  note: null,
};

describe("deriveSpellSelectionMode: from the items' and rules' spells", () => {
  it("nothing that changes spells", () => {
    expect(deriveSpellSelectionMode([], [], null)).toEqual(NONE);
    expect(modeOf(["Ruby Ring of Ruin"])).toEqual(NONE);
  });

  it("Lore Familiar: choose spells freely", () => {
    expect(modeOf(["Lore Familiar"])).toEqual({
      ...NONE,
      canChoose: true,
      // chosen, not swapped for one it rolled
      signatureLimit: null,
      badge: "Lore Familiar",
    });
  });

  it("Arcane Familiar: from two lores", () => {
    expect(modeOf(["Arcane Familiar"])).toEqual({
      ...NONE,
      loreCount: 2,
      badge: "Arcane Familiar",
    });
  });

  it("Wizarding Hat: one spell", () => {
    expect(modeOf(["Wizarding Hat"])).toEqual({
      ...NONE,
      wizardingHat: true,
      badge: "Wizarding Hat",
    });
  });

  it("Cursed Coven: one spell, said above them", () => {
    expect(modeOf([], ["cursed coven"])).toEqual({
      ...NONE,
      maxSpells: 1,
      note: "Cursed Coven: choose 1 spell from the selected lore.",
    });
  });

  it("items that add a spell add up", () => {
    expect(modeOf(["Silvery Wand", "Tome of Midnight"]).extraSpells).toBe(2);
    expect(modeOf(["Spell Familiar"]).extraSpells).toBe(1);
  });

  it.each([
    ["The Staff of the Elements", 2],
    ["Seal of Xing Po", 2],
    ["Cloak of Po Mei", 4],
    // all of them: its spell count is the limit
    ["Wandering Deliberations", null],
    ["Tome of the Dark Gods", null],
    ["Arcane Familiar", 1],
  ])("%s: how many signature spells", (item, limit) => {
    expect(modeOf([item]).signatureLimit).toBe(limit);
  });

  it("the Grimoire of Ogvold: all seven of its lore, whatever its Level", () => {
    expect(spellLimitOf(modeOf(["Grimoire of Ogvold"]), 2)).toBe(7);
  });

  it("Miao Ying may swap two spells", () => {
    expect(modeOf([], ["mastery of the storm winds"]).signatureLimit).toBe(2);
  });

  it("the Lizardmen draft's own items", () => {
    const draft = getRuleset("lm-renegade", "v1.5.2.2");
    const mode = (/** @type {string} */ item) =>
      deriveSpellSelectionMode(resolveMagicItems([item], draft), [], null);
    // its lore's six, whatever its Level, two of them swapped
    expect(mode("Focus of Mystery")).toMatchObject({
      maxSpells: 6,
      signatureLimit: 2,
      signatureLores: ["lustria"],
    });
    expect(mode("Wandering Deliberations")).toMatchObject({
      maxSpells: 5,
      loreCount: 0,
      loreLimits: { lustria: 2 },
    });
  });

  it("no code names an item or rule that changes spells", () => {
    const code = [
      "src/parsers/resolve.js",
      "src/parsers/army-from-list.js",
      "src/screens/spell-selection.js",
    ]
      .map((f) =>
        fs
          .readFileSync(f, "utf8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/\/\/.*$/gm, ""),
      )
      .join("\n");
    expect(code).not.toMatch(
      /familiar|wizarding hat|cursed coven|vortex of souls|tome of midnight|silvery wand/i,
    );
  });
});

describe("every test army's Wizards choose spells as before", () => {
  it("limit, lores and mode", async () => {
    const dir = "src/test/fixtures";
    const lines = [];
    for (const f of fs
      .readdirSync(dir)
      .filter((f) => /\.(owb|bb)\.json$/.test(f))
      .sort()) {
      const json = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      let army;
      try {
        army = importArmy(
          f.endsWith(".bb.json") ? await convertArmyFile(json) : json,
        );
      } catch {
        continue; // not a list this version reads
      }
      for (const u of army.units.filter((u) => u.isCaster)) {
        const m = /** @type {import("../types").SpellSelectionMode} */ (
          u.spellSelectionMode
        );
        lines.push(
          [
            f,
            u.name,
            `limit ${m.spellLimit}`,
            u.lores.join(","),
            m.canChoose && "choose",
            m.loreCount > 1 && `${m.loreCount} lores`,
            m.wizardingHat && "hat",
            m.maxSpells != null && `max ${m.maxSpells}`,
            m.extraSpells && `+${m.extraSpells}`,
          ]
            .filter(Boolean)
            .join(" | "),
        );
      }
    }
    expect(lines).toMatchSnapshot();
  });
});

describe("spellLimitOf", () => {
  const mode = (/** @type {object} */ over) => ({
    ...deriveSpellSelectionMode([], [], null),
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
