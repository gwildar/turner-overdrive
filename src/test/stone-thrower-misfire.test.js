import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { renderShootingContext } from "../shooting/views/shooting.js";
import { RANGED_WEAPONS, MISFIRE_TABLES } from "../data/weapons.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

beforeEach(() => localStorage.clear());

const text = (/** @type {string} */ html) => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent ?? "";
};

describe("the Stone Thrower Misfire table (rulebook p.225)", () => {
  it("every weapon whose rules name it has it", () => {
    const named = Object.entries(RANGED_WEAPONS).filter(([, w]) =>
      (w.rules ?? []).some((r) => /Stone Thrower Misfire table/i.test(r)),
    );
    expect(named.length).toBeGreaterThan(0);
    for (const [key, w] of named)
      expect("misfireTable" in w ? w.misfireTable : undefined, key).toBe(
        "stone-thrower",
      );
    expect(MISFIRE_TABLES["stone-thrower"]?.rows.map((r) => r.roll)).toEqual([
      "1",
      "2-4",
      "5-6",
    ]);
  });

  it("is on the shooting screen when the army has a Field Trebuchet", () => {
    const json = structuredClone(/** @type {any} */ (exiles));
    json.rare = [
      ...(json.rare ?? []),
      {
        name_en: "Field Trebuchet",
        id: "field-trebuchet.test",
        points: 100,
        command: [],
        equipment: [
          { name_en: "Field Trebuchet, Hand weapons", active: true, id: 0 },
        ],
        armor: [],
        options: [],
        specialRules: { name_en: "Levies, Peasantry, Skirmishers" },
      },
    ];
    const shown = text(renderShootingContext(parseArmyList(json)));
    expect(shown).toContain("Stone Thrower Misfire Table");
    expect(shown).toMatch(/Twang/);
  });
});
