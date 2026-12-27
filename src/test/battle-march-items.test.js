/**
 * Battle March magic items, and the named characters' own: what each does
 * to its bearer's card
 */
import { describe, it, expect, beforeEach } from "vitest";
import { convertArmyFile, importArmy, parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import { currentGame, saveTracked } from "../state.js";
import { castableSpells } from "../magic/rules/combat-spells.js";
import { trackedChanges } from "../core/rules/tracked.js";
import { startGame } from "./helpers.js";
import { defined } from "./typed.js";
import empire from "./fixtures/empire-grand-army.bb.json";
import catalogData from "../data/battle-builder-catalog.json";

const catalog = /** @type {any} */ (catalogData);

beforeEach(() => localStorage.clear());

/**
 * One unit from a Battle Builder list with these traits
 * @param {string} unitEntryId
 * @param {string[]} traits - names, as in the catalog
 */
function armyWith(
  unitEntryId,
  traits,
  selectedOptions = /** @type {any[]} */ ([]),
) {
  const f = unitEntryId.split("/")[1];
  return parseArmyList(
    bbToList(
      /** @type {any} */ ({
        name: "x",
        factionId: `tow/${f}`,
        forceTemplateId: `tow/${f}/grand-army`,
        pointsLimit: 2000,
        units: [
          {
            id: "u",
            unitEntryId,
            strength: 1,
            selectedOptions,
            traitIds: traits.map((name) =>
              Object.keys(catalog.traits).find(
                (id) => catalog.traits[id].n.replace(/\*+$/, "") === name,
              ),
            ),
          },
        ],
      }),
      catalog,
    ),
  );
}
const DREADLORD = "tow/dark-elves/dark-elf-dreadlord";
const lord = (/** @type {string[]} */ ...traits) =>
  armyWith(DREADLORD, traits).units[0];
const named = (/** @type {string} */ slug, /** @type {string[]} */ ...traits) =>
  armyWith(
    /** @type {string} */ (
      Object.keys(catalog.units).find((id) => id.includes(slug))
    ),
    traits,
  ).units[0];

describe("Battle March items", () => {
  it.each([
    ["Helm of Courage", "5+"],
    ["Padded Hauberk", "5+"],
    ["Iron-rimmed Shield", "5+"],
    ["Armour of Dark Faith", "6+"],
  ])("%s: a %s save on light armour", (item, save) => {
    expect(lord(item).armourSave).toBe(save);
  });

  it("Scale of False Promise: +1 T and W, and Stupidity", () => {
    const [before, after] = [lord(), lord("Scale of False Promise")];
    expect(Number(after.stats[0].T)).toBe(Number(before.stats[0].T) + 1);
    expect(Number(after.stats[0].W)).toBe(Number(before.stats[0].W) + 1);
    expect(after.specialRules.map((r) => r.displayName)).toContain("Stupidity");
  });

  it("Diestro's Blade: +1 I; the Warding Talisman: a 6+ Ward", () => {
    expect(lord("Diestro's Blade").stats[0].I).toBe("7");
    expect(lord("The Warding Talisman").ward).toBe("6+");
  });

  it("Thornspitter Stave: one profile to shoot, one to fight", () => {
    const unit = lord("Thornspitter Stave");
    expect(unit.shootingWeapons[0]).toMatchObject({ range: '24"', s: "4" });
    expect(unit.fighters?.[0].weapons[0]).toMatchObject({ s: "S+1" });
  });

  it("the scrolls: their spell, on the Magic panel", () => {
    const scroll = lord("Scroll of Fiery Convocation");
    expect(
      castableSpells(scroll, ["magic-missile"], currentGame()),
    ).toMatchObject([
      { name: "Fireball", bound: { item: "Scroll of Fiery Convocation" } },
    ]);
  });

  it("Elixir of Power: +1 S, A and I once drunk", () => {
    const army = armyWith(DREADLORD, ["Elixir of Power"]);
    startGame(army);
    const [unit] = army.units;
    expect(trackedChanges(unit, currentGame())).toEqual([]);
    saveTracked(unit.id, "elixir of power", 1);
    expect(trackedChanges(unit, currentGame())).toEqual([{ s: 1, a: 1, i: 1 }]);
  });
});

describe("Daemon-Blooded Steed", () => {
  it("+1 M, S and A for the mount, not its rider", async () => {
    const load = async (/** @type {any} */ file) =>
      defined(
        importArmy(/** @type {any} */ (await convertArmyFile(file))).units.find(
          (u) => u.magicItems.length && u.mount?.m,
        ),
      );
    const plain = JSON.parse(
      JSON.stringify(empire).replace('"tow/common/daemon-blood-steed",', ""),
    );
    const [before, after] = [await load(plain), await load(empire)];
    for (const k of /** @type {const} */ (["m", "s", "a"]))
      expect(Number(after.mount?.[k])).toBe(Number(before.mount?.[k]) + 1);
    expect(after.stats[0]).toEqual(before.stats[0]);
  });
});

describe("Daemonic gifts", () => {
  it("Collar of Khorne: Magic Resistance 1 better", () => {
    const [before, after] = [
      named("daemons-of-chaos/herald-of-khorne"),
      named("daemons-of-chaos/herald-of-khorne", "Collar of Khorne"),
    ];
    expect(before.magicResistance).toBe("-1");
    expect(after.magicResistance).toBe("-2");
  });
});

describe("named characters fight with their own weapons", () => {
  it.each([
    ["thorgrim", "Grudge-settler", "S+2", "-1"],
    ["ungrim", "The Axe of Dargo", "S+2", "-3"],
    ["settra", "The Blessed Blade of Ptra", "S", "-3"],
    ["nekaph", "The Flail of Conquered Kings", "S+2", "-2"],
  ])("%s: %s", (slug, name, s, ap) => {
    expect(named(slug, name).fighters?.[0].weapons[0]).toMatchObject({
      name,
      s,
      ap,
    });
  });

  it("the Slayer Crown: Ungrim's 4+ save and 5+ Ward", () => {
    expect(named("ungrim", "The Slayer Crown")).toMatchObject({
      armourSave: "4+",
      ward: "5+",
    });
  });
});

describe("runic tattoos change the Slayer's characteristics", () => {
  it.each(
    /** @type {const} */ ([
      ["Rune of Grit", "T"],
      ["Rune of Wrath", "A"],
      ["Warrior's Rune", "WS"],
    ]),
  )("%s: +1 %s", (rune, stat) => {
    const [before, after] = [
      named("daemon-slayer"),
      named("daemon-slayer", rune),
    ];
    expect(Number(after.stats[0][stat])).toBe(
      Number(before.stats[0][stat]) + 1,
    );
  });
});
