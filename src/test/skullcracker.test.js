/**
 * A Skullcracker on an Iron Daemon: more Impact Hits (and in the draft,
 * Stomp Attacks), and Armour Bane (1)
 */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";
import { combatCardText } from "./helpers.js";

/**
 * An army of one Iron Daemon
 * @param {string} version - its Renegade version; "" for legacy
 * @param {string[]} options
 */
function ironDaemon(version, options) {
  localStorage.clear();
  return importArmy({
    format: "list",
    name: "test",
    army: "chaos-dwarfs",
    composition: version ? "cd-renegade" : "",
    supplementVersion: version || null,
    points: 100,
    units: [
      {
        id: "iron-daemon.1",
        name: "Iron Daemon",
        category: "rare",
        strength: 1,
        points: 100,
        equipment: [],
        armour: [],
        options,
        rules: [],
        items: [],
        mount: null,
        command: [],
        lores: [],
        activeLore: null,
        wizardLevel: null,
        detachments: [],
      },
    ],
  });
}

describe.each([
  ["legacy", "", "D3+1"],
  ["Renegade v1.5", "v1.5", "D3+1"],
  ["the draft", "v1.5.2.2", "D6+1"],
])("%s", (_, version, stomp) => {
  it("without one: the profile's own", () => {
    const [unit] = ironDaemon(version, []).units;
    expect([unit.impactHits, unit.stomp]).toEqual(["D6+1", "D3+1"]);
    expect(unit.specialRules.map((r) => r.displayName)).not.toContain(
      "Armour Bane (1)",
    );
  });

  it("with one: on the unit, its rules' names and its combat card", () => {
    const army = ironDaemon(version, ["Skullcracker"]);
    const [unit] = army.units;
    expect([unit.impactHits, unit.stomp]).toEqual(["2D6+2", stomp]);
    expect(unit.specialRules.map((r) => r.displayName)).toEqual(
      expect.arrayContaining([
        "Impact Hits (2D6+2)",
        `Stomp Attacks (${stomp})`,
        "Armour Bane (1)",
      ]),
    );
    const card = combatCardText(army, "Iron Daemon");
    expect(card).toContain("Impact 2D6+2");
    expect(card).toContain(`Stomp ${stomp}`);
  });
});

it("Battle Builder's option for it, by its longer name", () => {
  localStorage.clear();
  const list = bbToList(
    /** @type {any} */ ({
      name: "test",
      factionId: "tow/chaos-dwarfs",
      forceTemplateId: "tow/chaos-dwarfs/grand-army",
      pointsLimit: 2000,
      units: [
        {
          id: "u1",
          unitEntryId: "tow/chaos-dwarfs/iron-daemon",
          quantity: 1,
          selectedOptions: [
            {
              groupId: "iron-daemon-default-equipment",
              optionId: "skullcracker",
            },
          ],
          traitIds: [],
        },
      ],
    }),
    /** @type {any} */ (catalog),
  );
  const [unit] = importArmy(list).units;
  expect(unit.impactHits).toBe("2D6+2");
  // it replaces the Steam Cannonade
  expect(unit.shootingWeapons).toEqual([]);
  const names = unit.specialRules.map((r) => r.displayName);
  expect(names.filter((n) => n === "Armour Bane (1)")).toHaveLength(1);
});

it("a list that names it among the kit (Old World Builder)", () => {
  localStorage.clear();
  const [unit] = importArmy({
    army: "chaos-dwarfs",
    special: [
      {
        id: "iron-daemon.1",
        name_en: "Iron Daemon",
        strength: 1,
        equipment: [
          { name_en: "Steam Cannonade", active: false },
          { name_en: "Skullcracker", active: true },
        ],
      },
    ],
  }).units;
  expect(unit.impactHits).toBe("2D6+2");
});
