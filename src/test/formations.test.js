import { testUnit, partial, testGame } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import {
  formationsOf,
  formationNow,
  characterFormation,
} from "../core/rules/formations.js";
import { formationOf } from "../core/rules/formation.js";
import { staticCombatResult } from "../combat/rules/combat-data.js";
import { currentGame } from "../state.js";

const rule = (name) => ({ id: name.toLowerCase(), displayName: name });
const unit = (rules, over = {}) =>
  testUnit({
    id: "u.1",
    name: "Road Wardens",
    category: "rare",
    strength: 10,
    unitStrength: 10,
    stats: [{ troopType: ["LC"] }],
    specialRules: rules.map(rule),
    ...over,
  });

beforeEach(() => localStorage.clear());

describe("a unit's formation (rulebook, Formation Types)", () => {
  it("may be any its rules allow, starting in Lance, Close Order, Skirmish, then Open Order", () => {
    const wardens = unit(["Skirmishers", "Open Order"]);
    // the switch lists them in rulebook order…
    expect(formationsOf(wardens)).toEqual(["open-order", "skirmish"]);
    // …but one that may skirmish starts as Skirmishers
    expect(formationNow(wardens, currentGame())).toBe("skirmish");
    expect(
      formationNow(unit(["Close Order", "Lance Formation"]), currentGame()),
    ).toBe("lance");
  });

  it("Skirmishers claim no Rank Bonus; Open Order does", () => {
    const wardens = unit(["Skirmishers", "Open Order"]);
    expect(formationOf(wardens, [], {}, testGame())).toBeNull();
    const openOrder = testGame({ formationModes: { "u.1": "open-order" } });
    expect(formationOf(wardens, [], {}, openOrder)?.formation).toBe(
      "open-order",
    );
  });

  it("Close Order's +1 combat result only in Close Order", () => {
    const both = unit(["Close Order", "Open Order"]);
    const result = (game) =>
      staticCombatResult(both, [], both.unitStrength, game).bonuses;
    expect(result(testGame())).toContain("Close Order +1");
    const openOrder = testGame({ formationModes: { "u.1": "open-order" } });
    expect(result(openOrder)).not.toContain("Close Order +1");
  });

  it("a choice it can't make is ignored", () => {
    const game = testGame({ formationModes: { "u.1": "skirmish" } });
    expect(formationNow(unit(["Close Order"]), game)).toBe("close-order");
  });
});

describe("a character's formation (p.205)", () => {
  /** @param {import("./test-types").DeepPartial<import("../types").Mount> | null} [mount] */
  const hero = (mount = null) =>
    testUnit({
      id: "c.1",
      name: "Captain",
      category: "characters",
      stats: [{ troopType: ["RI", "Ch"] }],
      specialRules: [],
      mount,
    });
  it("alone, on foot or a horse: a Skirmisher", () => {
    expect(characterFormation(hero())).toBe("skirmish");
    expect(
      characterFormation(
        hero(
          partial({
            name: "Warhorse",
            troopType: "HC",
            rules: ["Close Order"],
          }),
        ),
      ),
    ).toBe("skirmish");
  });
  it("on a ridden monster or chariot: its mount's", () => {
    expect(
      characterFormation(
        hero({
          name: "Griffon",
          troopType: "MCr",
          kind: "monster",
          rules: ["Close Order", "Fly (10)"],
        }),
      ),
    ).toBe("close-order");
  });
});
