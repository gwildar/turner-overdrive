/**
 * A shooting weapon's rules are its shots', not the unit's melee attacks':
 * a Drakegun's Flaming Attacks or a Blowpipe's Poisoned Attacks don't show
 * in combat. They still show when the unit shoots
 */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { yourRulesAt } from "../core/rules/rules-at-step.js";
import { partial } from "./typed.js";
import royalClanJson from "./fixtures/royal-clan.owb.json";
import lizardmenJson from "./fixtures/lizardmen-core.owb.json";

const game = partial({ round: 1 });

/**
 * The rules a unit has at a step
 * @param {import("../types").Army} army
 * @param {string} unitName
 * @param {string} stepId
 */
const rulesAt = (army, unitName, stepId) =>
  yourRulesAt(army, stepId, game)
    .filter(({ unit }) => unit.name === unitName)
    .map(({ rule }) => rule.displayName);

describe("a shooting weapon's rules in combat", () => {
  const dwarfs = importArmy(royalClanJson);
  const lizardmen = importArmy(lizardmenJson);

  it("Irondrakes: the Drakegun's Flaming Attacks only when they shoot", () => {
    expect(rulesAt(dwarfs, "Irondrake", "choose-fight")).not.toContain(
      "Flaming Attacks",
    );
    expect(rulesAt(dwarfs, "Irondrake", "shoot")).toContain("Flaming Attacks");
  });

  it("Chameleon Skinks: the Blowpipe's Poisoned Attacks only when they shoot", () => {
    expect(rulesAt(lizardmen, "Chameleon Skink", "choose-fight")).not.toContain(
      "Poisoned Attacks",
    );
    expect(rulesAt(lizardmen, "Chameleon Skink", "shoot")).toContain(
      "Poisoned Attacks",
    );
  });
});
