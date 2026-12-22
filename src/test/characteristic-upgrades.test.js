import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { armyFromList } from "../parsers/army-from-list.js";
import { parseArmyList } from "../army.js";

/**
 * A one-unit list: the unit with the rules and items the list gives it
 * @param {string} army
 * @param {string} id - its unit key
 * @param {object} kit
 * @param {string[]} [kit.rules] - as listed
 * @param {string[]} [kit.items] - magic items, by name
 * @param {string} [kit.composition]
 */
const listed = (army, id, { rules = [], items = [], composition = "" }) =>
  armyFromList({
    format: "list",
    name: "test",
    army,
    composition,
    points: 100,
    units: [
      {
        id: `${id}.1`,
        name: id,
        category: "core",
        strength: 10,
        points: 100,
        equipment: [],
        armour: [],
        // what it chose: its rules are its data's
        options: rules,
        rules: [],
        items: items.map((name) => ({ name, type: "enchanted-item" })),
        mount: null,
        command: [],
        lores: [],
        activeLore: null,
        wizardLevel: null,
        detachments: [],
      },
    ],
  }).units[0];

/**
 * A characteristic of the unit's first profile
 * @param {import("../types").Unit} u
 * @param {string} stat
 */
const stat = (u, stat) => /** @type {any} */ (u.stats[0])[stat];

// Rules and items that change a unit's characteristics for the whole game
// change its profile (tow.whfb.app)
describe("a rule that changes a characteristic", () => {
  it("Campaign Yeomen: Weapon Skill 3, and Veteran", () => {
    const u = listed("bretonnia", "men-at-arms", {
      rules: ["Campaign Yeomen"],
    });
    for (const line of u.stats) expect(line.WS, line.Name).toBe("3");
    expect(u.specialRules.map((r) => r.id)).toContain("veteran");
  });

  it("Sons of Ghorros: +1 Weapon Skill and Leadership, and Armour Bane (1)", () => {
    const plain = listed("beastmen", "centigor-herd", {});
    const sons = listed("beastmen", "centigor-herd", {
      rules: ["Sons of Ghorros"],
    });
    expect(Number(stat(sons, "WS"))).toBe(Number(stat(plain, "WS")) + 1);
    expect(Number(stat(sons, "Ld"))).toBe(Number(stat(plain, "Ld")) + 1);
    expect(sons.specialRules.map((r) => r.displayName)).toContain(
      "Armour Bane (1)",
    );
  });

  it("The Sons of Ghorros, as Old World Builder names the Centigors' option: the same upgrade", () => {
    const army = parseArmyList(
      JSON.parse(
        fs.readFileSync(
          "src/test/fixtures/beastmen-sons-of-ghorros.owb.json",
          "utf8",
        ),
      ),
    );
    const sons = army.units[0];
    const plain = listed("beastmen", "centigor-herd", {});
    expect(Number(stat(sons, "WS"))).toBe(Number(stat(plain, "WS")) + 1);
    expect(Number(stat(sons, "Ld"))).toBe(Number(stat(plain, "Ld")) + 1);
    expect(sons.specialRules.map((r) => r.displayName)).toContain(
      "Armour Bane (1)",
    );
  });

  it("Ghorros Warhoof: his army-building rule changes nothing of his", () => {
    const ghorros = listed("beastmen", "ghorros-warhoof", {
      rules: ["The Sons of Ghorros"],
    });
    expect(stat(ghorros, "WS")).toBe("5");
    expect(stat(ghorros, "Ld")).toBe("8");
    expect(ghorros.specialRules.map((r) => r.displayName)).not.toContain(
      "Armour Bane (1)",
    );
  });

  it("Cult of the Carrion Crow: +1 Toughness", () => {
    const plain = listed("warriors-of-chaos", "chaos-lord", {});
    const crow = listed("warriors-of-chaos", "chaos-lord", {
      rules: ["Cult of the Carrion Crow"],
    });
    expect(Number(stat(crow, "T"))).toBe(Number(stat(plain, "T")) + 1);
  });

  it("Aspect of the Bear: +1 Strength and Toughness", () => {
    const plain = listed("wood-elves", "glade-captain", {});
    const bear = listed("wood-elves", "glade-captain", {
      items: ["Aspect of the Bear"],
    });
    expect(Number(stat(bear, "S"))).toBe(Number(stat(plain, "S")) + 1);
    expect(Number(stat(bear, "T"))).toBe(Number(stat(plain, "T")) + 1);
  });
});
