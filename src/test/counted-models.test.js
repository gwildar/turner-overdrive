/**
 * Models a list counts: Old World Builder's "Any model may…" options that
 * add models (Packmasters), upgrade them (Giant Slayers) or add to each
 * (a Third Giant Wolf). The unit's data says which profile each counts.
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { fightersOf } from "../parsers/profiles.js";
import { defined } from "./typed.js";
import { combatCardText } from "./helpers.js";
import ratsList from "./fixtures/sk-renegade.owb.json";
import slayersList from "./fixtures/slayer-host.owb.json";
import goblinsList from "./fixtures/nomadic-waaagh.owb.json";
import tombKingsList from "./fixtures/nehekharan-royal-hosts.owb.json";
import dwarfsList from "./fixtures/dwarfs.owb.json";
import { resolveStats } from "../parsers/resolve.js";
import { countedModelsOf } from "../parsers/list/counted-models.js";

/**
 * A list's unit, after changing its list entry
 * @param {any} list
 * @param {(u: any) => boolean} pick
 * @param {(u: any) => void} [change]
 */
function unitOf(list, pick, change = () => {}) {
  const json = structuredClone(list);
  const raw = ["characters", "core", "special", "rare", "mercenaries"]
    .flatMap((c) => json[c] ?? [])
    .find(pick);
  change(raw);
  const army = parseArmyList(json);
  return { army, unit: defined(army.units.find((u) => u.id === raw.id)) };
}

/** @param {any} unit */
const rows = (unit) =>
  defined(fightersOf(unit)).fighters.map((f) => [
    f.name,
    f.weapons.map((/** @type {any} */ w) =>
      w.models ? `${w.name} ×${w.models}` : w.name,
    ),
  ]);

/**
 * @param {any} raw
 * @param {string} name
 * @param {number} count
 */
const setCount = (raw, name, count) => {
  defined(
    raw.options.find((/** @type {any} */ o) => o.name_en === name),
  ).stackableCount = count;
};

describe("Packmasters: models beside the unit's, with their own kit", () => {
  const rats = (/** @type {(u: any) => void} */ change = () => {}) =>
    unitOf(ratsList, (u) => u.name_en.startsWith("Giant Rats"), change);

  it("the Whip and Things-catcher are the Packmasters', not the rats'", () => {
    expect(rows(rats().unit)).toEqual([
      ["Packmaster", ["Hand Weapon", "Whip ×1", "Things-catcher ×1"]],
      ["Giant Rat", ["Hand Weapon"]],
    ]);
  });

  it("they add to the unit's models (10 rats, 2 Packmasters)", () => {
    expect(rats().unit.strength).toBe(12);
  });

  it("the card says how many", () => {
    const { army, unit } = rats();
    expect(combatCardText(army, unit.name)).toContain("Packmaster (x2)");
  });

  it("none taken: no Packmaster row, no extra models", () => {
    const { unit } = rats((u) => {
      setCount(u, "Packmaster, Whip", 0);
      setCount(u, "Packmaster, Things-catcher", 0);
    });
    expect(rows(unit).map(([name]) => name)).toEqual([null]);
    expect(unit.strength).toBe(10);
  });
});

describe("Giant Slayers: upgraded Troll Slayers", () => {
  /** @param {number} strength */
  const slayers = (strength) =>
    unitOf(
      slayersList,
      (u) => u.name_en === "Slayers" && u.strength === strength,
    );

  it("4 of 18: the row says so, the unit keeps its 18", () => {
    const { army, unit } = slayers(18);
    expect(unit.strength).toBe(18);
    expect(combatCardText(army, unit.name)).toContain("Giant Slayer (x4)");
  });

  it("none: no Giant Slayer row", () => {
    expect(rows(slayers(5).unit).map(([name]) => name)).toEqual([null]);
  });
});

describe("Counts that add to each model's", () => {
  it("a Third Giant Wolf on each of 5 chariots: Giant Wolves (x3)", () => {
    const { unit } = unitOf(goblinsList, (u) =>
      u.name_en.startsWith("Goblin Wolf Chariots"),
    );
    expect(rows(unit).map(([name]) => name)).toContain("Giant Wolves (x3)");
  });

  it("on 2 of 5: (x2, x3 on 2)", () => {
    const { unit } = unitOf(
      goblinsList,
      (u) => u.name_en.startsWith("Goblin Wolf Chariots"),
      (u) => setCount(u, "Third Giant Wolf", 2),
    );
    expect(rows(unit).map(([name]) => name)).toContain(
      "Giant Wolves (x2, x3 on 2)",
    );
  });

  it("a Warsphinx with two more Tomb Guard Crew: (x4); none: (x2)", () => {
    const sphinx = (/** @type {number} */ n) =>
      unitOf(
        tombKingsList,
        (u) => u.name_en === "Khemrian Warsphinx",
        (u) => setCount(u, "May add up to two additional Tomb Guard Crew", n),
      );
    expect(rows(sphinx(2).unit).map(([name]) => name)).toContain(
      "Tomb Guard Crew (x4)",
    );
    expect(rows(sphinx(0).unit).map(([name]) => name)).toContain(
      "Tomb Guard Crew (x2)",
    );
  });
});

describe("Prince Ulther's Dragon Company: four models, and troopers", () => {
  const company = (/** @type {(u: any) => void} */ change = () => {}) =>
    unitOf(
      dwarfsList,
      (u) => u.name_en === "Prince Ulther's Dragon Company",
      change,
    );

  it("Ulther, Borri and 2 troopers, with 1 more the list adds: 5 models", () => {
    const { army, unit } = company();
    expect(unit.strength).toBe(5);
    expect(combatCardText(army, unit.name)).toContain(
      "Dragon Company trooper (x3)",
    );
  });

  it("none added: the 4 it always has", () => {
    const { unit } = company((u) =>
      setCount(u, "Additional Dragon Company Troopers", 0),
    );
    expect(unit.strength).toBe(4);
  });
});

describe("a list with the unit's size but no counts (Battle Builder)", () => {
  it("a Dragon Company of 6: 4 troopers, the rest Ulther and Borri", () => {
    const stats = resolveStats("prince-ulther's-dragon-company", null);
    const unit = /** @type {any} */ ({ strength: 6 });
    const trooper = countedModelsOf(unit, stats).stats.find(
      (l) => l.Name === "Dragon Company trooper",
    );
    expect(trooper?.count).toBe(4);
  });
});

describe("Tomb Kings cohorts: their models are those the list counts", () => {
  /** The counts of the list in the test's name (as exported) */
  const COUNTS = {
    "Royal Host Warriors": 11,
    "Royal Host Archers": 11,
    "Royal Host Horsemen": 6,
    "Royal Host Horse Archers": 6,
    "Counter Charge": 12,
  };
  /**
   * @param {string} name
   * @param {(u: any) => void} [change] - after the counts are set
   */
  const cohort = (name, change = () => {}) =>
    unitOf(
      tombKingsList,
      (u) => u.name_en === name,
      (u) => {
        for (const o of u.options)
          if (o.name_en in COUNTS)
            o.stackableCount =
              COUNTS[/** @type {keyof typeof COUNTS} */ (o.name_en)];
        change(u);
      },
    );

  it("11 Warriors and 11 Archers: 22 models, each row says how many", () => {
    const { army, unit } = cohort("Skeleton Infantry Cohort");
    expect(unit.strength).toBe(22);
    const card = combatCardText(army, unit.name);
    expect(card).toContain("Royal Host Warrior (x11)");
    expect(card).toContain("Royal Host Archer (x11)");
  });

  it("an untouched count is its minimum, as Old World Builder charges it", () => {
    const { unit } = cohort("Skeleton Infantry Cohort", (u) => {
      for (const o of u.options) delete o.stackableCount;
    });
    expect(unit.strength).toBe(20);
    expect(unit.points).toBe(100);
  });

  it("each profile has its own kit: spears for Warriors, bows for Archers (×11)", () => {
    const { unit } = cohort("Skeleton Infantry Cohort");
    expect(rows(unit)).toEqual([
      ["Royal Host Archer", ["Hand Weapon"]],
      ["Master of Arms", ["Hand Weapon"]],
      ["Royal Host Warrior", ["Hand Weapon", "Thrusting Spear"]],
    ]);
    expect((unit.shootingWeapons ?? []).map((w) => [w.name, w.models])).toEqual(
      [["Warbow", 11]],
    );
  });

  it("the counted models aren't champions: only the Master of Arms is", () => {
    const { army, unit } = cohort("Skeleton Infantry Cohort");
    const card = combatCardText(army, unit.name);
    expect(card).toContain("🏆 Master of Arms");
    expect(card).not.toContain("🏆 Royal Host Archer");
  });

  it("cavalry: 6 and 6, and Counter Charge (a point a horse) is its rule", () => {
    const { unit } = cohort("Skeleton Cavalry Cohort");
    expect(unit.strength).toBe(12);
    expect(unit.points).toBe(150);
    const names = unit.specialRules.map((r) => r.displayName);
    expect(names).toContain("Counter Charge");
    expect(names).not.toContain("Royal Host Horsemen");
  });
});
