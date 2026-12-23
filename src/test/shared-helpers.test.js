import { describe, it, expect, beforeEach } from "vitest";
import { joinedCharacters } from "../core/rules/characters.js";
import { mergeDuplicates } from "../utils/merge-duplicates.js";
import { panel } from "../widgets/panel.js";
import { saveCharacterAssignments } from "../state.js";
import { currentGame } from "../state.js";
import { isCharacter } from "../utils/unit-profile.js";

describe("joinedCharacters", () => {
  beforeEach(() => localStorage.clear());
  const army = /** @type {any} */ ({
    units: [
      { id: "lord", category: "characters" },
      { id: "hero", category: "characters" },
      { id: "spears", category: "core" },
    ],
  });

  it("knows who joined which unit", () => {
    saveCharacterAssignments({ lord: "spears", hero: null });
    const { isJoined, joinedTo } = joinedCharacters(army, {}, currentGame());
    expect(isJoined("lord")).toBe(true);
    expect(isJoined("hero")).toBe(false);
    expect(joinedTo("spears").map((u) => u.id)).toEqual(["lord"]);
    expect(joinedTo("lord")).toEqual([]);
  });

  it("recognises characters by category", () => {
    expect(isCharacter(army.units[0])).toBe(true);
    expect(isCharacter(army.units[2])).toBe(false);
  });
});

describe("mergeDuplicates", () => {
  it("keeps the first of each kind and flags repeats", () => {
    const rows = mergeDuplicates(
      [
        { name: "Dark Riders", ld: 8 },
        { name: "Corsairs", ld: 8 },
        { name: "Dark Riders", ld: 8 },
      ],
      (r) => `${r.name}||${r.ld}`,
    );
    expect(rows.map((r) => [r.name, r.merged])).toEqual([
      ["Dark Riders", true],
      ["Corsairs", false],
    ]);
  });
});

describe("panel", () => {
  it("puts its contents under a coloured title, named for its colour", () => {
    const html = panel("combat", "Combat Units", "<p>body</p>");
    expect(html).toContain('data-panel="combat"');
    expect(html).toContain('text-wh-phase-combat px-3 py-2">Combat Units</h3>');
    expect(html).toContain("<p>body</p>");
  });
});
