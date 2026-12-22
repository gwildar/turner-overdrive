import { describe, it, expect } from "vitest";
import { armyFromList } from "../parsers/army-from-list.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { LORE_NAME_TO_KEY } from "../data/spells.js";

/**
 * A one-Wizard list: the unit, carrying an item, knowing the lores given
 * @param {string} army
 * @param {string} id - its unit key
 * @param {string} item - its magic item, if any
 * @param {string[]} lores
 */
const wizard = (army, id, item, lores) =>
  armyFromList({
    format: "list",
    name: "test",
    army,
    composition: "",
    points: 100,
    units: [
      {
        id: `${id}.1`,
        name: id,
        category: "characters",
        strength: 1,
        points: 100,
        equipment: [],
        armour: [],
        options: [],
        rules: [],
        items: item ? [{ name: item, type: "arcane-item" }] : [],
        mount: null,
        command: [],
        lores,
        activeLore: null,
        wizardLevel: 1,
        detachments: [],
      },
    ],
  }).units[0];

// An arcane item that lets its bearer know a lore (tow.whfb.app: Da
// Hag's Brew, Goretooth) gives it from the item's data, not the list's
describe("a magic item's lores", () => {
  it("Da Hag's Brew: the Lore of Troll Magic", () => {
    const u = wizard("orcs-and-goblins", "goblin-oddgit", "Da Hag's Brew", [
      "waaagh-magic",
    ]);
    expect(u.lores).toContain("troll-magic");
  });

  it("Goretooth: the Lore of Primal Magic", () => {
    const u = wizard("beastmen", "bray-shaman", "Goretooth", ["dark-magic"]);
    expect(u.lores).toContain("primal-magic");
  });

  it("Heartwood Pendant: the Lore of the Wilds", () => {
    const u = wizard("wood-elves", "spellsinger", "Heartwood Pendant", [
      "battle-magic",
    ]);
    expect(u.lores).toContain("the-wilds");
  });

  it("isn't known without the item", () => {
    const u = wizard("orcs-and-goblins", "goblin-oddgit", "", ["waaagh-magic"]);
    expect(u.lores).not.toContain("troll-magic");
  });

  it("is a known lore", () => {
    const unknown = MAGIC_ITEMS.flatMap((i) =>
      (i.magic ?? []).filter((m) => !LORE_NAME_TO_KEY[m]),
    );
    expect(unknown).toEqual([]);
  });
});
