import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import { saveCharacterAssignments, saveCasualties } from "../state.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import { currentGame } from "../state.js";

/** The exiles list, its Paladin carrying `n` Obsidian Lodestones */
function withLodestones(/** @type {number} */ n) {
  const json = structuredClone(/** @type {any} */ (exiles));
  const paladin = json.characters.find(
    (/** @type {any} */ c) => c.name_en === "Paladin",
  );
  paladin.items = [
    {
      selected: [
        {
          name_en: "Obsidian Lodestone*",
          type: "talisman",
          points: 20,
          stackable: true,
          ...(n > 1 ? { amount: n } : {}),
        },
      ],
    },
  ];
  return parseArmyList(json);
}

beforeEach(() => localStorage.clear());

describe("Magic Resistance", () => {
  it.each([
    [1, "-1"],
    [2, "-2"],
    [3, "-3"],
  ])("%i Obsidian Lodestone(s): MR %s", (n, mr) => {
    const paladin = withLodestones(n).units.find((u) => u.name === "Paladin");
    expect(paladin?.magicResistance).toBe(mr);
  });

  it("a unit has the best MR of anyone in it, while they're alive", () => {
    const army = withLodestones(2);
    const paladin = /** @type {any} */ (
      army.units.find((u) => u.name === "Paladin")
    );
    const knights = /** @type {any} */ (
      army.units.find((u) => u.name === "Pegasus Knight")
    );
    const card = () =>
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitId === knights.id,
      );
    expect(card()?.mr ?? null).toBeNull();

    saveCharacterAssignments({ [paladin.id]: knights.id });
    expect(card()?.mr).toBe("-2");

    const row = () =>
      buildDefensiveStatsEntries(army, currentGame()).find(
        (r) => r.id === knights.id,
      );
    expect(row()?.mr).toBe("-2");

    // the Paladin slain: the knights have only their own again
    saveCasualties(paladin.id, 99);
    expect(card()?.mr ?? null).toBeNull();
    expect(row()?.mr ?? null).toBeNull();
  });
});
