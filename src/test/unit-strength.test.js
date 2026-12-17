import { defined, testUnit } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { computeUnitStrength } from "../parsers/unit-strength.js";
import { loadArmy } from "./helpers.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { staticCombatResult } from "../combat/rules/combat-data.js";
import { saveCharacterAssignments, currentGame } from "../state.js";
import { renderArmySummary } from "../screens/setup.js";

/** Every unit's static combat result bonuses, as text */
const combatBonusText = (army) =>
  army.units
    .map((u) =>
      staticCombatResult(u, [], undefined, currentGame()).bonuses.join(", "),
    )
    .join("; ");

/**
 * @param {import("../types").TroopType[]} troopTypes
 * @param {number} strength
 * @param {object | null} [mount]
 * @param {number | null} [w]
 */
function makeUnit(troopTypes, strength, mount = null, w = null) {
  const statBlock = troopTypes.length > 0 ? [{ troopType: troopTypes }] : [];
  if (statBlock.length > 0 && w !== null) statBlock[0].W = String(w);
  return testUnit({ strength, stats: statBlock, mount });
}

describe("computeUnitStrength", () => {
  it("RI unit of 20 has US 20", () => {
    expect(computeUnitStrength(makeUnit(["RI"], 20))).toBe(20);
  });
  it("HI unit of 10 has US 10", () => {
    expect(computeUnitStrength(makeUnit(["HI"], 10))).toBe(10);
  });
  it("LC unit of 8 has US 16", () => {
    expect(computeUnitStrength(makeUnit(["LC"], 8))).toBe(16);
  });
  it("HC unit of 5 has US 10", () => {
    expect(computeUnitStrength(makeUnit(["HC"], 5))).toBe(10);
  });
  // Unit Strength per model: Troop Type table, rulebook p. 105
  it("MI unit of 3 has US 9", () => {
    expect(computeUnitStrength(makeUnit(["MI"], 3))).toBe(9);
  });
  it("MCa unit of 5 has US 15", () => {
    expect(computeUnitStrength(makeUnit(["MCa"], 5))).toBe(15);
  });
  it("Behemoth (W5) has US 5 — as its starting Wounds", () => {
    expect(computeUnitStrength(makeUnit(["Be"], 1, null, 5))).toBe(5);
  });
  it("two Behemoths (W6) have US 12", () => {
    expect(computeUnitStrength(makeUnit(["Be"], 2, null, 6))).toBe(12);
  });
  it("HCh (heavy chariot) of 1 has US 5", () => {
    expect(computeUnitStrength(makeUnit(["HCh"], 1))).toBe(5);
  });
  it("LCh (light chariot) of 1 has US 3", () => {
    expect(computeUnitStrength(makeUnit(["LCh"], 1))).toBe(3);
  });
  it("Monstrous Creature (W4) has US 4 — as its starting Wounds", () => {
    expect(computeUnitStrength(makeUnit(["MCr"], 1, null, 4))).toBe(4);
  });
  it("War Machine (W3) has US 3 — as its starting Wounds", () => {
    expect(computeUnitStrength(makeUnit(["WM"], 1, null, 3))).toBe(3);
  });
  it("character [RI, Ch] has US 1", () => {
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1))).toBe(1);
  });
  it("character [MI, Ch] has US 3", () => {
    expect(computeUnitStrength(makeUnit(["MI", "Ch"], 1))).toBe(3);
  });
  it("NCh marker is ignored, primary type used", () => {
    expect(computeUnitStrength(makeUnit(["HI", "NCh"], 1))).toBe(1);
  });
  it("character (W3) on monster mount (wBonus 3) has US 6", () => {
    const mount = { troopType: "MCr", wBonus: 3 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount, 3))).toBe(6);
  });
  it("character (W3) on a heavy chariot mount (wBonus 4) has US 5, not combined Wounds", () => {
    const mount = { troopType: "HCh", wBonus: 4 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount, 3))).toBe(5);
  });
  it("character (W3) on a monstrous cavalry mount (wBonus 1) has US 3", () => {
    const mount = { troopType: "MCa", wBonus: 1 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount, 3))).toBe(3);
  });
  it("character (W3) on Forest Dragon (wBonus 6) has US 9", () => {
    const mount = { troopType: "Be", wBonus: 6 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount, 3))).toBe(9);
  });
  it("character with unknown W on monster mount (wBonus 3) defaults to W1, US 4", () => {
    const mount = { troopType: "MCr", wBonus: 3 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount))).toBe(4);
  });
  it("character on horse (wBonus 0, HC) has US 2", () => {
    const mount = { troopType: "HC", wBonus: 0 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount))).toBe(2);
  });
  it("character on Warhawk (wBonus 0, MCa) has US 3", () => {
    const mount = { troopType: "MCa", wBonus: 0 };
    expect(computeUnitStrength(makeUnit(["RI", "Ch"], 1, mount))).toBe(3);
  });
  it("unit with no stats defaults to 1 per model", () => {
    const unit = testUnit({ strength: 5, stats: [], mount: null });
    expect(computeUnitStrength(unit)).toBe(5);
  });
});

describe("cavalry unit strength from wood-elves fixture", () => {
  it("Glade Riders (8 LC) have unitStrength 16", () => {
    const army = loadArmy("wood-elves");
    const riders = defined(
      army.units.find((u) => u.id.startsWith("glade-riders")),
    );
    expect(riders).toBeDefined();
    expect(riders.unitStrength).toBe(16);
  });
  it("Spellsinger on Warhawk (MCa mount, wBonus 0) has unitStrength 3", () => {
    const army = loadArmy("wood-elves");
    const spellsinger = defined(
      army.units.find(
        (u) => u.name === "Spellsinger" && u.mount?.name === "Warhawk",
      ),
    );
    expect(spellsinger).toBeDefined();
    expect(spellsinger.unitStrength).toBe(3);
  });
});

describe("ridden monster unit strength from wood-elves fixture", () => {
  it("Glade Lord on Forest Dragon has unitStrength 9 (W3 + wBonus6)", () => {
    const army = loadArmy("wood-elves");
    const gladeLord = defined(
      army.units.find(
        (u) =>
          u.name === "Glade Lord" &&
          u.mount?.name?.toLowerCase().includes("forest dragon"),
      ),
    );
    expect(gladeLord).toBeDefined();
    expect(gladeLord.unitStrength).toBe(9);
  });
});

describe("unit.unitStrength on canonical units from loadArmy", () => {
  it("each unit in mc-skeleton-horde has a numeric unitStrength >= 0", () => {
    const army = loadArmy("mc-skeleton-horde");
    for (const u of army.units) {
      expect(typeof u.unitStrength).toBe("number");
      expect(u.unitStrength).toBeGreaterThanOrEqual(0);
    }
  });
  it("Skeleton Warriors (RI) have unitStrength equal to their model count", () => {
    const army = loadArmy("mc-skeleton-horde");
    const skeletons = defined(
      army.units.find((u) => u.id.startsWith("skeleton-warriors")),
    );
    expect(skeletons).toBeDefined();
    expect(skeletons.unitStrength).toBe(skeletons.strength);
  });
});

describe("combat panel displays unit strength", () => {
  beforeEach(() => {
    saveCharacterAssignments({});
  });

  it("shows 'US:' in the combat panel HTML", () => {
    const army = loadArmy("mc-skeleton-horde");
    const html = renderCombatWeaponsContext(army);
    expect(html).toContain("US:");
  });

  it("Skeleton Warriors unit strength matches their model count", () => {
    const army = loadArmy("mc-skeleton-horde");
    const skeletons = defined(
      army.units.find((u) => u.id.startsWith("skeleton-warriors")),
    );
    const html = renderCombatWeaponsContext(army);
    expect(html).toContain(`US:${skeletons.unitStrength}`);
  });
});

describe("Close Order restriction: monsters and characters (US < 10)", () => {
  it("MCr monster (US 5) with Close Order does NOT get the bonus", () => {
    const army = {
      units: [
        {
          id: "zombie-dragon.t",
          name: "Zombie Dragon",
          category: "rare",
          strength: 1,
          unitStrength: 5,
          stats: [{ troopType: ["MCr"], Name: "Zombie Dragon" }],
          mount: null,
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).not.toContain("Close Order");
  });

  it("character (category characters, US 1) with Close Order does NOT get the bonus", () => {
    const army = {
      units: [
        {
          id: "vampire.t",
          name: "Vampire",
          category: "characters",
          strength: 1,
          unitStrength: 1,
          stats: [{ troopType: ["RI", "Ch"], Name: "Vampire" }],
          mount: null,
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).not.toContain("Close Order");
  });

  it("ridden monster (mount.wBonus > 0, US 6) with Close Order does NOT get the bonus", () => {
    const army = {
      units: [
        {
          id: "char-on-dragon.t",
          name: "Vampire on Zombie Dragon",
          category: "characters",
          strength: 1,
          unitStrength: 6,
          stats: [{ troopType: ["RI", "Ch"], Name: "Vampire" }],
          mount: { wBonus: 3, troopType: "MCr", name: "Zombie Dragon" },
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).not.toContain("Close Order");
  });

  it("Great Eagle (MCr, US 5) from wood-elves fixture does NOT get Close Order bonus", () => {
    const army = loadArmy("wood-elves");
    const eagle = army.units.find((u) => u.name === "Great Eagle");
    expect(eagle).toBeDefined();
    const html = combatBonusText({ units: [eagle] });
    expect(html).not.toContain("Close Order");
  });

  it("Be monster (US 3, non-MCr) with Close Order does NOT get the bonus", () => {
    const army = {
      units: [
        {
          id: "beast.t",
          name: "Some Beast",
          category: "rare",
          strength: 1,
          unitStrength: 3,
          stats: [{ troopType: ["Be"], Name: "Some Beast" }],
          mount: null,
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).not.toContain("Close Order");
  });

  it("RI infantry (US 8) with Close Order DOES NOT get the bonus", () => {
    const army = {
      units: [
        {
          id: "skeletons.t",
          name: "Skeleton Warriors",
          category: "core",
          strength: 8,
          unitStrength: 8,
          stats: [{ troopType: ["RI"], Name: "Skeleton Warriors" }],
          mount: null,
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).not.toContain("Close Order");
  });

  it("RI infantry (US 20) with Close Order DOES get the bonus", () => {
    const army = {
      units: [
        {
          id: "skeletons.t",
          name: "Skeleton Warriors",
          category: "core",
          strength: 20,
          unitStrength: 20,
          stats: [{ troopType: ["RI"], Name: "Skeleton Warriors" }],
          mount: null,
          specialRules: [
            { id: "close order", displayName: "Close Order", phases: [] },
          ],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    };
    expect(combatBonusText(army)).toContain("Close Order");
  });
});

describe("army list displays unit strength", () => {
  it("army header shows 'Total Army Unit Strength' with correct value", () => {
    const army = loadArmy("mc-skeleton-horde");
    const totalUS = army.units.reduce((sum, u) => sum + u.unitStrength, 0);
    const html = renderArmySummary(army);
    expect(html).toContain(`Total Army Unit Strength ${totalUS}`);
  });

  it("unit rows do not show per-unit US", () => {
    const army = loadArmy("mc-skeleton-horde");
    const html = renderArmySummary(army);
    expect(html).not.toContain("US:");
  });

  it("unit points are shown in the unit row", () => {
    const army = loadArmy("mc-skeleton-horde");
    const html = renderArmySummary(army);
    expect(html).toContain("pts</span>");
  });
});

describe("Troll Horde army points", () => {
  it("Stone Troll Mob great weapon stackable option costs are included in total", () => {
    const army = loadArmy("trolls");
    const total = army.units.reduce((sum, u) => sum + u.points, 0);
    expect(total).toBe(2600);
  });

  it("Stone Troll Mob with 8 great weapons adds 32 pts to unit cost", () => {
    const army = loadArmy("trolls");
    const bigMob = defined(
      army.units.find((u) => u.name === "Stone Troll" && u.strength === 8),
    );
    expect(bigMob).toBeTruthy();
    // 8 trolls at 45pts each = 360, plus 8 great weapons at 4pts each = 32
    expect(bigMob.points).toBe(392);
  });
});
