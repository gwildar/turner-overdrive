/** Two units set up to fight */
import { describe, it, expect } from "vitest";
import {
  choicesFor,
  matchup,
  startingChoice,
} from "../../fight/rules/matchup.js";
import { ownGame } from "../../fight/rules/own-game.js";
import { armyFrom, unitNamed } from "./sides-from-lists.js";

const [bretonnia, chaos] = await Promise.all(
  ["bretonnia.owb.json", "warriors-of-chaos.bb.json"].map(armyFrom),
);
const knights = unitNamed(bretonnia, "Grail Knight");
const marauders = unitNamed(chaos, "Chaos Marauder");
const paladin = unitNamed(bretonnia, "Paladin");
const plain = ownGame({});
const yours = startingChoice(bretonnia, knights, plain);
const theirs = startingChoice(chaos, marauders, plain);
/** @type {import("../../fight/types").Charge} */
const charge = { charger: 0, inches: 3 };

/** @param {Partial<import("../../fight/types").Choice>} a
 * @param {Partial<import("../../fight/types").Choice>} [b] */
const fight = (a, b = {}) =>
  matchup(
    [bretonnia, chaos],
    [
      { ...yours, ...a },
      { ...theirs, ...b },
    ],
    charge,
  ).sides;

describe("where a player starts", () => {
  it("from their Formations", () => {
    const game = ownGame({
      formations: { [knights.id]: 4 },
      formationModes: { [knights.id]: "close-order" },
      characterAssignments: { [paladin.id]: knights.id },
    });
    expect(startingChoice(bretonnia, knights, game)).toMatchObject({
      charIds: [paladin.id],
      mode: "close-order",
      width: 4,
    });
  });
});

describe("who's in contact", () => {
  it("all of a Lance's outside; the enemy, those its width reaches", () => {
    const [lance, block] = fight({});
    // 8 knights: ranks of 1, 2, 3 and 2, one of them inside
    expect(lance.width).toBe(7);
    expect(lance.contact).toBe(7);
    // 3 knights across, on 30 mm bases like the Marauders': 3, and one at
    // each corner
    expect(block.contact).toBe(Math.min(block.width, 5));
  });

  it("in ranks, those along the enemy's front and one at each corner", () => {
    const [block, wide] = fight(
      { mode: "close-order", width: 4 },
      { width: 10 },
    );
    expect(block.contact).toBe(4);
    expect(wide.contact).toBe(6);
  });

  it("or as many as the player says, no more than its front", () => {
    expect(fight({}, { width: 5, contact: 2 })[1].contact).toBe(2);
    expect(fight({}, { width: 5, contact: 9 })[1].contact).toBe(5);
  });
});

describe("what a player may choose", () => {
  it("the unit's formations and weapons, and who may join it", () => {
    const options = choicesFor(bretonnia, yours, 3);
    expect(options.formation).toBe("lance");
    expect(options.formations).toContain("close-order");
    expect(options.weapons).toEqual(["Lance", "Hand Weapon"]);
    expect(choicesFor(bretonnia, yours, 0).weapons).toEqual(["Hand Weapon"]);
    expect(options.duellists.map((d) => d.name)).toEqual(["Grail Guardian"]);
    const names = options.characters.map((c) => c.id);
    expect(names).not.toContain(knights.id);
  });

  it("a character on its own: no one joins it", () => {
    const choice = startingChoice(bretonnia, paladin, plain);
    expect(choicesFor(bretonnia, choice, 0).characters).toEqual([]);
  });
});
