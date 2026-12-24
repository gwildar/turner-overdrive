import { defined, testUnit, partial, testGame } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import {
  rankBonus,
  rankRules,
  lanceRanks,
  widestAtBestBonus,
  casualtiesBefore,
  joinsRanks,
} from "../core/rules/ranks.js";
import { formationOf } from "../core/rules/formation.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { warbandLd } from "../core/rules/leadership.js";
import {
  saveFormationWidth,
  saveCasualties,
  saveDisrupted,
  saveBlunted,
  resetGame,
} from "../state.js";
import { loadArmy } from "./helpers.js";
import { currentGame } from "../state.js";

const RI = { perRank: 5, max: 2 };
const RI_HORDE = { perRank: 5, max: 3 };

const unit = (troopType, over = {}) =>
  testUnit({
    id: "u.1",
    name: "Test",
    category: "core",
    strength: 20,
    specialRules: [],
    stats: [{ troopType: [troopType] }],
    ...over,
  });
const rule = (id) => ({ id, displayName: id });

describe("rankBonus", () => {
  it("+1 per rank behind the first, up to the troop type's maximum", () => {
    expect(rankBonus(10, 5, RI)).toMatchObject({ ranks: 2, bonus: 1 });
    expect(rankBonus(33, 5, RI)).toMatchObject({ ranks: 7, bonus: 2 });
    expect(rankBonus(33, 5, RI_HORDE).bonus).toBe(3);
  });

  it("a short rear rank counts only if it has enough models", () => {
    expect(rankBonus(13, 5, RI)).toMatchObject({
      ranks: 3,
      counting: 2,
      bonus: 1,
    });
    expect(rankBonus(26, 7, RI)).toMatchObject({
      ranks: 4,
      counting: 4,
      bonus: 2,
    });
  });

  it("narrower than the troop type's minimum: no ranks count", () => {
    expect(rankBonus(20, 4, RI).bonus).toBe(0);
  });
});

describe("width suggestions", () => {
  it("widest that keeps the best bonus: 33 Horde infantry, 9 wide (+3)", () => {
    expect(widestAtBestBonus(33, RI_HORDE)).toBe(9);
    expect(rankBonus(33, 9, RI_HORDE).bonus).toBe(3);
    expect(rankBonus(33, 10, RI_HORDE).bonus).toBe(2);
  });

  it("casualties before the bonus drops", () => {
    // 5 wide, +3 needs 4 ranks: 20 models, so 13 can go
    const before = (models, width, rules) =>
      casualtiesBefore(models, (n) => rankBonus(n, width, rules).bonus);
    expect(before(33, 5, RI_HORDE)).toBe(13);
    expect(before(10, 5, RI)).toBe(0);
    expect(before(4, 5, RI)).toBeNull();
  });
});

describe("rankRules", () => {
  it("by troop type, Horde +1 to the maximum", () => {
    expect(rankRules(unit("HC"), currentGame())).toEqual({
      perRank: 4,
      max: 1,
      horde: false,
      canLance: false,
    });
    expect(
      rankRules(unit("RI", { specialRules: [rule("horde")] }), currentGame()),
    ).toEqual({
      perRank: 5,
      max: 3,
      horde: true,
      canLance: false,
    });
  });

  it("none for monsters, war machines, skirmishers and characters", () => {
    expect(rankRules(unit("MCr"), currentGame())).toBeNull();
    expect(rankRules(unit("WM"), currentGame())).toBeNull();
    expect(
      rankRules(
        unit("RI", { specialRules: [rule("skirmishers")] }),
        currentGame(),
      ),
    ).toBeNull();
    expect(
      rankRules(unit("RI", { category: "characters" }), currentGame()),
    ).toBeNull();
  });
});

describe("joinsRanks", () => {
  const onFoot = unit("RI", {
    category: "characters",
    stats: [{ troopType: ["RI", "Ch"] }],
  });
  it("on foot with infantry, mounted with cavalry", () => {
    expect(joinsRanks(onFoot, unit("RI"))).toBe(true);
    expect(joinsRanks(onFoot, unit("HC"))).toBe(false);
    const onHorse = testUnit({ ...onFoot, mount: { troopType: "HC" } });
    expect(joinsRanks(onHorse, unit("HC"))).toBe(true);
  });

  it("mounted with War Beasts, which are cavalry", () => {
    const onHorse = testUnit({ ...onFoot, mount: { troopType: "HC" } });
    expect(joinsRanks(onHorse, unit("WB"))).toBe(true);
    expect(joinsRanks(onFoot, unit("WB"))).toBe(false);
  });

  it("not on a monster", () => {
    const onDragon = testUnit({ ...onFoot, mount: { troopType: "MCr" } });
    expect(joinsRanks(onDragon, unit("RI"))).toBe(false);
  });
});

describe("formationOf", () => {
  beforeEach(() => {
    localStorage.clear();
    resetGame();
  });

  it("starts at the troop type's minimum width", () => {
    const f = defined(formationOf(unit("RI"), [], {}, currentGame()));
    expect(f).toMatchObject({ width: 5, models: 20, ranks: 4, bonus: 2 });
  });

  it("uses the width set on the Formations screen, and casualties", () => {
    const game = testGame({
      formations: { "u.1": 10 },
      casualties: { "u.1": 8 },
    });
    // 10 + 2: the rear rank is too short to count
    const f = defined(formationOf(unit("RI"), [], {}, game));
    expect(f).toMatchObject({ width: 10, lost: 8, models: 12, bonus: 0 });
    // before the game: as deployed
    expect(formationOf(unit("RI"), [], { atStart: true }, game)).toMatchObject({
      lost: 0,
      models: 20,
      bonus: 1,
    });
  });

  it("joined characters fighting the same way take a place in the ranks", () => {
    const hero = unit("RI", {
      id: "c.1",
      category: "characters",
      strength: 1,
      stats: [{ troopType: ["RI", "Ch"] }],
    });
    const f = defined(
      formationOf(unit("RI", { strength: 9 }), [hero], {}, currentGame()),
    );
    expect(f).toMatchObject({ charactersInRanks: 1, models: 10, bonus: 1 });
  });

  it("Disrupted: no Rank Bonus", () => {
    const game = testGame({ disruptedUnits: new Set(["u.1"]) });
    expect(formationOf(unit("RI"), [], {}, game)).toMatchObject({
      disrupted: true,
      bonus: 0,
    });
  });

  it("Disrupted: for this combat phase only", () => {
    saveDisrupted("u.1", true);
    expect(formationOf(unit("RI"), [], {}, currentGame())).toMatchObject({
      disrupted: true,
      bonus: 0,
    });
    localStorage.setItem("tow-round", "2"); // the next round's combat
    expect(
      defined(formationOf(unit("RI"), [], {}, currentGame())).disrupted,
    ).toBe(false);
  });

  it("a new game clears casualties and keeps the width", () => {
    saveFormationWidth("u.1", 10);
    saveCasualties("u.1", 3);
    resetGame();
    expect(formationOf(unit("RI"), [], {}, currentGame())).toMatchObject({
      width: 10,
      lost: 0,
    });
  });
});

describe("Warband", () => {
  it("Leadership plus the Rank Bonus, up to 10", () => {
    const warband = unit("RI", { specialRules: [rule("warband")] });
    expect(warbandLd(warband, "6", partial({ bonus: 3 }))).toBe("9");
    expect(warbandLd(warband, "9", partial({ bonus: 3 }))).toBe("10");
    expect(warbandLd(warband, "10", partial({ bonus: 3 }))).toBeNull();
    expect(warbandLd(unit("RI"), "6", partial({ bonus: 3 }))).toBeNull();
  });

  it("the Yeomen Guard's card: Horde ranks into CR, Warband into Ld", () => {
    localStorage.clear();
    const army = loadArmy("bretonnian-exiles");
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitName === "Yeoman Guard",
      ),
    );
    expect(card.formation).toMatchObject({ max: 3, bonus: 3 });
    expect(card.ld).toBe("6");
    expect(card.ldWithRanks).toBe("9");
    expect(defined(card.combatResult).bonuses).toContain("Close Order +1");
  });

  it("casualties: models, Unit Strength and Close Order follow them", () => {
    localStorage.clear();
    const army = loadArmy("bretonnian-exiles");
    const yeomen = defined(army.units.find((u) => u.name === "Yeoman Guard"));
    saveCasualties(yeomen.id, 25);
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitId === yeomen.id,
      ),
    );
    expect(card.strength).toBe(8);
    expect(card.unitStrength).toBe(8);
    expect(defined(card.combatResult).bonuses).not.toContain("Close Order +1");
  });
});

describe("Lance Formation", () => {
  const HC = { perRank: 4, max: 1 };
  const knights = (over = {}) =>
    unit("HC", {
      id: "k.1",
      strength: 10,
      unitStrength: 20,
      specialRules: [rule("lance formation"), rule("close order")],
      ...over,
    });

  beforeEach(() => {
    localStorage.clear();
    resetGame();
  });

  it("ranks of 1, 2, 3…; +1 for each rank with enough models, up to the maximum", () => {
    expect(lanceRanks(10, HC)).toEqual({
      sizes: [1, 2, 3, 4],
      ranks: 4,
      counting: 1,
      complete: 4,
      bonus: 1,
    });
    expect(lanceRanks(9, HC)).toMatchObject({
      sizes: [1, 2, 3, 3],
      bonus: 0,
      complete: 3,
    });
    // two ranks of 4+, still capped at +1 for Heavy Cavalry
    expect(lanceRanks(15, HC)).toMatchObject({ counting: 2, bonus: 1 });
  });

  it("units with Lance Formation start in a Lance, with +1 at Unit Strength 5+", () => {
    const f = defined(formationOf(knights(), [], {}, currentGame()));
    expect(f).toMatchObject({
      mode: "lance",
      rankSizes: [1, 2, 3, 4],
      bonus: 1,
      lanceBonus: 1,
    });
    // 2 knights: Unit Strength 4, no Lance bonus
    const game = testGame({ casualties: { "k.1": 8 } });
    expect(defined(formationOf(knights(), [], {}, game)).lanceBonus).toBe(0);
  });

  it("can be set to fight in ranks instead", () => {
    const game = testGame({ formationModes: { "k.1": "close-order" } });
    expect(formationOf(knights(), [], {}, game)).toMatchObject({
      mode: "ranks",
      width: 4,
      lanceBonus: 0,
    });
  });

  it("blunted: reforms into Close Order, one model per complete rank, for the game", () => {
    const game = testGame({ blunted: { "k.1": 4 } });
    const f = defined(formationOf(knights(), [], {}, game));
    expect(f).toMatchObject({
      mode: "ranks",
      blunted: true,
      width: 4,
      lanceBonus: 0,
    });
    expect(f.rankSizes).toEqual([4, 4, 2]);
    expect(f.bonus).toBe(1);
    // the Formations screen still shows the Lance as deployed
    expect(
      defined(formationOf(knights(), [], { atStart: true }, game)).mode,
    ).toBe("lance");
  });

  it("a new game clears the blunting", () => {
    saveBlunted("k.1", 4);
    expect(defined(formationOf(knights(), [], {}, currentGame())).blunted).toBe(
      true,
    );
    resetGame();
    expect(defined(formationOf(knights(), [], {}, currentGame())).blunted).toBe(
      false,
    );
  });

  it("the Grail Knights' card: Lance +1 in the combat result", () => {
    const army = loadArmy("bretonnia");
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitName === "Grail Knight",
      ),
    );
    expect(card.formation).toMatchObject({
      mode: "lance",
      rankSizes: [1, 2, 3, 2],
      bonus: 0,
      lanceBonus: 1,
    });
  });
});
