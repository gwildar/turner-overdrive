import { defined, testArmy, testGame, testUnit } from "./typed.js";
import { itemsAtText, casualtyControlsHtml } from "./rules-text.js";
import { describe, it, expect, beforeEach } from "vitest";
import { casualtiesOf } from "../core/rules/casualties.js";
import {
  renderArmyStatus,
  renderLossesPanel,
} from "../scoring/views/losses.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import {
  saveCasualties,
  saveUnitStatus,
  saveCharacterAssignments,
  resetGame,
} from "../state.js";
import { loadArmy } from "./helpers.js";
import { currentGame } from "../state.js";
import { armyLosses } from "../core/rules/army-losses.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const unit = (over = {}) =>
  testUnit({
    id: "u.1",
    name: "Spearmen",
    category: "core",
    strength: 20,
    unitStrength: 20,
    points: 150,
    stats: [{ W: "1", T: "3" }],
    ...over,
  });

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("Victory Points a unit gives away (rulebook p. 286)", () => {
  /** A unit's losses in a game with these casualties and statuses */
  const lossesOf = (
    /** @type {import("../types").Unit} */ u,
    /** @type {Record<string, number>} */ casualties,
    /** @type {Record<string, Record<string, boolean>>} */ unitStatuses = {},
  ) => casualtiesOf(u, {}, testGame({ casualties, unitStatuses }));

  it("nothing while above 25%", () => {
    expect(lossesOf(unit(), { "u.1": 14 })).toMatchObject({
      left: 6,
      vp: 0,
      toQuarter: 1,
    });
  });

  it("half (rounded up) at 25% or less of its starting Unit Strength", () => {
    expect(lossesOf(unit({ points: 151 }), { "u.1": 15 })).toMatchObject({
      left: 5,
      quarter: true,
      vp: 76,
      reason: "quarter",
    });
  });

  it("half if fleeing; full if destroyed (or every model lost)", () => {
    expect(lossesOf(unit(), {}, { "u.1": { fleeing: true } })).toMatchObject({
      vp: 75,
      reason: "fleeing",
    });
    expect(
      lossesOf(unit(), {}, { "u.1": { fleeing: true, destroyed: true } }),
    ).toMatchObject({ vp: 150, reason: "destroyed" });
    expect(lossesOf(unit(), { "u.1": 20 })).toMatchObject({
      destroyed: true,
      vp: 150,
    });
  });

  it("a monster (Unit Strength = Wounds): Wounds, 25% of them", () => {
    const monster = unit({
      id: "m.1",
      strength: 1,
      unitStrength: 8,
      points: 300,
      stats: [{ W: "8", T: "6" }],
    });
    expect(lossesOf(monster, { "m.1": 6 })).toMatchObject({
      kind: "wounds",
      max: 8,
      left: 2,
      vp: 150,
    });
  });

  it("a lone character: only slain counts", () => {
    const hero = unit({
      id: "c.1",
      category: "characters",
      strength: 1,
      unitStrength: 1,
      points: 120,
      stats: [{ W: "3", T: "4" }],
    });
    expect(lossesOf(hero, { "c.1": 2 })).toMatchObject({
      kind: "wounds",
      left: 1,
      vp: 0,
    });
    expect(lossesOf(hero, { "c.1": 3 })).toMatchObject({
      destroyed: true,
      vp: 120,
    });
  });
});

describe("the army's running totals", () => {
  it("General slain: its points + 100; standard lost: +50", () => {
    const army = loadArmy("bretonnian-exiles");
    const general = defined(army.units.find((u) => u.isGeneral));
    const knights = defined(
      army.units.find((u) => /pegasus knight/i.test(u.name)),
    );
    saveUnitStatus(general.id, "destroyed", true);
    saveUnitStatus(knights.id, "standardLost", true);
    const { conceded, bonuses, totalPoints, pointsLeft } = armyLosses(
      army,
      currentGame(),
    );
    expect(bonuses.map((b) => b.vp)).toEqual([100, 50]);
    expect(conceded).toBe(general.points + 150);
    expect(pointsLeft).toBe(totalPoints - general.points);
    expect(text(renderArmyStatus(army))).toContain("if the game ended now");
  });

  it("Peasantry: a peasant unit's standard isn't a trophy", () => {
    const army = loadArmy("bretonnian-exiles");
    const yeomen = defined(army.units.find((u) => u.name === "Yeoman Guard"));
    saveUnitStatus(yeomen.id, "standardLost", true);
    expect(armyLosses(army, currentGame()).bonuses).toEqual([]);
    // and no Standard lost button for it
    const row = casualtyControlsHtml(
      yeomen.id,
      casualtiesOf(yeomen, {}, currentGame()),
    );
    expect(row).not.toContain("Standard lost");
  });

  it("Losses lists damaged units; the rest are folded under Unharmed", () => {
    const army = loadArmy("bretonnian-exiles");
    const yeomen = defined(army.units.find((u) => u.name === "Yeoman Guard"));
    saveCasualties(yeomen.id, 5);
    const html = renderLossesPanel(army);
    expect(html.indexOf("Yeomen Guard")).toBeLessThan(html.indexOf("Unharmed"));
  });

  it("casualties update the combat card's Unit Strength, for units without ranks too", () => {
    const army = loadArmy("bretonnian-exiles");
    const yeomen = defined(army.units.find((u) => u.name === "Mounted Yeoman"));
    saveCasualties(yeomen.id, 2);
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitId === yeomen.id,
      ),
    );
    expect(card.strength).toBe(4);
    expect(card.unitStrength).toBe(8); // 2 per model
    resetGame();
    expect(casualtiesOf(yeomen, {}, currentGame()).lost).toBe(0);
  });
});

describe("Current Score", () => {
  it("strategic locations held by each side", async () => {
    const { saveScenarioOptions, updateScore, getScenarioOptions } =
      await import("../state.js");
    const army = loadArmy("bretonnian-exiles");
    saveScenarioOptions({
      ...getScenarioOptions(),
      strategicLocations: { enabled: true, count: 4 },
    });
    updateScore(1, false, "you", 2);
    updateScore(1, false, "opponent", 1);
    updateScore(1, true, "opponent", 3);
    const html = text(renderArmyStatus(army));
    expect(html).toContain("Current Score");
    expect(html).toMatch(/You 2 · 60 VP .*Opp 4 · 120 VP/);
  });

  it("Losses is folded, with a count in its header", () => {
    const army = loadArmy("bretonnian-exiles");
    saveCasualties(
      defined(army.units.find((u) => u.name === "Yeoman Guard")).id,
      25,
    );
    const html = renderLossesPanel(army);
    expect(html).toMatch(/^\s*<details[^>]*data-fold="losses"(?![^>]*open)/);
    expect(text(html)).toMatch(/1 unit hit · 108 VP/);
  });
});

describe("war machines: the machine's Wounds and the crew's (rulebook p. 197)", () => {
  const bombard = () =>
    defined(
      loadArmy("bretonnian-exiles").units.find((u) => u.name === "Bombard"),
    );

  it("two counters; either at zero destroys it", async () => {
    const { crewKey } = await import("../core/rules/casualties.js");
    const b = bombard();
    expect(casualtiesOf(b, {}, currentGame())).toMatchObject({
      max: 3,
      crew: { max: 3, lost: 0 },
    });
    saveCasualties(b.id, 2); // shot at: the machine
    expect(casualtiesOf(b, {}, currentGame())).toMatchObject({
      lost: 2,
      destroyed: false,
    });
    saveCasualties(crewKey(b.id), 3); // combat: the crew
    expect(casualtiesOf(b, {}, currentGame())).toMatchObject({
      destroyed: true,
      vp: b.points,
    });
  });

  it("on the combat card: the crew's Wounds, and -1 Attack per Wound lost", async () => {
    const { crewKey } = await import("../core/rules/casualties.js");
    const army = loadArmy("bretonnian-exiles");
    const b = defined(army.units.find((u) => u.name === "Bombard"));
    saveCasualties(crewKey(b.id), 1);
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitName === "Bombard",
      ),
    );
    expect(card.fighters.filter((f) => f.role === "crew")[0].a).toBe("2");
  });

  it("the controls have a Machine and a Crew stepper", () => {
    const html = renderLossesPanel(loadArmy("bretonnian-exiles"));
    expect(html).toContain("One more lost (crew)");
    expect(text(html)).toMatch(/machine 3\/3 · crew 3\/3 W/);
  });
});

describe("war machines: what can be hit now", () => {
  it("combat cards edit only the crew; their Shooting only the machine", async () => {
    const b = defined(
      loadArmy("bretonnian-exiles").units.find((u) => u.name === "Bombard"),
    );
    const c = casualtiesOf(b, {}, currentGame());
    const combat = casualtyControlsHtml(b.id, c, { context: "combat" });
    expect(combat).toContain("One more lost (crew)");
    expect(combat).not.toContain('aria-label="One more lost"');
    const shooting = casualtyControlsHtml(b.id, c, { context: "shooting" });
    expect(shooting).toContain('aria-label="One more lost"');
    expect(shooting).not.toContain("(crew)");
  });
});

describe("items against enemy magic", () => {
  it("the Obsidian Lodestone: your opponent's turn, not your Conjuration", async () => {
    const { resolveMagicItems } = await import("../parsers/resolve.js");
    const army = testArmy({
      units: [
        { name: "Hero", magicItems: resolveMagicItems(["Obsidian Lodestone"]) },
      ],
    });
    expect(itemsAtText(army, "strategy", "conjuration")).toBe("");
    expect(itemsAtText(army, "strategy", null)).toContain("Obsidian Lodestone");
  });
});

describe("opponent's Shooting: Your Units records losses", () => {
  it("each unit's defences with its loss controls (a war machine: the machine)", async () => {
    const { renderDefensiveStatsContext } =
      await import("../combat/views/your-units.js");
    const html = renderDefensiveStatsContext(loadArmy("bretonnian-exiles"));
    expect(html).toContain("data-casualty-unit");
    expect(text(html)).toMatch(/Bombard.*Machine − 3 \+ Crew 3\/3/);
  });
});

describe("the casualty row counts down", () => {
  it("shows what's left of the start; − loses one, + takes one back", () => {
    saveCasualties("u.1", 3);
    const u = unit();
    const html = casualtyControlsHtml(u.id, casualtiesOf(u, {}, currentGame()));
    expect(text(html)).toMatch(/Models − 17 \+/);
    const div = document.createElement("div");
    div.innerHTML = html;
    const [minus, plus] = div.querySelectorAll("[data-delta]");
    expect(minus.textContent).toBe("−");
    expect(minus.getAttribute("data-delta")).toBe("1");
    expect(plus.getAttribute("data-delta")).toBe("-1");
  });

  it("a single model counts its Wounds down", () => {
    saveCasualties("u.1", 1);
    const hero = unit({ strength: 1, unitStrength: 1, stats: [{ W: "3" }] });
    expect(
      text(
        casualtyControlsHtml(hero.id, casualtiesOf(hero, {}, currentGame())),
      ),
    ).toMatch(/Wounds − 2 \+/);
  });
});
