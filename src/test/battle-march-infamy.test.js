/**
 * The Battle March Armies of Infamy (December 2026): the rules each gives
 * its units, for an Old World Builder list (Battle Builder's templates give
 * them themselves)
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { defined } from "./typed.js";
import empireList from "./fixtures/empire-of-man.owb.json";
import trollsList from "./fixtures/trolls.owb.json";
import wolvesList from "./fixtures/wolves-of-the-sea.owb.json";
import talsynList from "./fixtures/host-of-talsyn.owb.json";

/**
 * A list's unit with its rules, written as another composition
 * @param {any} list
 * @param {string} composition
 * @param {string} unitId - its id before the dot
 */
function unitIn(list, composition, unitId) {
  const json = /** @type {any} */ (structuredClone(list));
  json.armyComposition = composition;
  const army = parseArmyList(json);
  return defined(army.units.find((u) => u.id.split(".")[0] === unitId));
}

/** @param {any} unit */
const rules = (unit) =>
  unit.specialRules.map((/** @type {any} */ r) => r.displayName);

describe("Battle March Armies of Infamy", () => {
  it("Witchfinders' Crusade: Free Company Militia have Hatred (all enemies) and MR -1", () => {
    const unit = unitIn(
      empireList,
      "witchfinders-crusade",
      "free-company-militia",
    );
    expect(rules(unit)).toContain("Hatred (all enemies)");
    expect(unit.magicResistance).toBe("-1");
  });

  it("Black Orc Brawlerz: Orc Mobs have Oi! Watch Dis!", () => {
    const unit = unitIn(trollsList, "black-orc-brawlerz", "orc-mob");
    expect(rules(unit)).toContain("Oi! Watch Dis!");
  });

  it("Ruinous Cults: Chaos Marauders have The Eyes of Chaos", () => {
    const unit = unitIn(wolvesList, "ruinous-cults", "chaos-marauders");
    expect(rules(unit)).toContain("The Eyes of Chaos");
  });

  it("Kinbands of Fyr Darric: a Shadowdancer dances alone", () => {
    const unit = unitIn(talsynList, "kinbands-of-fyr-darric", "shadowdancer");
    expect(rules(unit)).toContain("Dances of Loec");
  });

  it("Guardians of the Underway: the General has Collapse & Burn", () => {
    const json = /** @type {any} */ (structuredClone(empireList));
    json.armyComposition = "guardians-of-the-underway";
    const army = parseArmyList(json);
    const withIt = army.units.filter((u) =>
      rules(u).includes("Collapse & Burn"),
    );
    expect(withIt.length).toBe(1);
  });
});
