import { describe, it, expect } from "vitest";
import { armyFromList } from "../parsers/army-from-list.js";

/**
 * A one-unit list: the unit as the list gives its magic
 * @param {string} army
 * @param {string} id - its unit key
 * @param {object} magic - as the list gives it
 * @param {string[]} [magic.lores]
 * @param {number | null} [magic.wizardLevel]
 * @param {string | null} [magic.activeLore]
 * @param {string[]} [magic.rules] - its special rules, as listed
 */
const listed = (
  army,
  id,
  { lores = [], wizardLevel = null, activeLore = null, rules = [] },
) =>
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
        rules,
        items: [],
        mount: null,
        command: [],
        lores,
        activeLore,
        wizardLevel,
        detachments: [],
      },
    ],
  }).units[0];

// The list says who is a Wizard; the data says which lores it knows
describe("a Wizard's lores, from the data", () => {
  it("drops a lore the list gives that nothing grants", () => {
    const u = listed("orcs-and-goblins", "goblin-oddgit", {
      lores: ["elementalism", "waaagh-magic", "troll-magic"],
      wizardLevel: 1,
    });
    expect(u.lores).toEqual(["elementalism", "waaagh-magic"]);
  });

  it("gives a Wizard by level alone its data's lores", () => {
    const u = listed("beastmen", "bray-shaman", { wizardLevel: 1 });
    expect(u.isCaster).toBe(true);
    expect(u.lores).toContain("dark-magic");
  });

  it("keeps the list's order, so its first lore is the default", () => {
    const u = listed("orcs-and-goblins", "troll-hag", {
      lores: ["troll-magic", "battle-magic"],
      wizardLevel: 2,
    });
    expect(u.lores[0]).toBe("troll-magic");
  });

  it("isn't a Wizard when the list doesn't make it one", () => {
    const u = listed("wood-elves", "spellsinger", {});
    expect(u.isCaster).toBe(false);
    expect(u.lores).toEqual([]);
  });

  // Old World Builder gives a Tomb King Necromancy, but it can't be a
  // Wizard (in Barrow Kingdoms only a Priest may buy a Wizard level)
  it("isn't a Wizard when neither its data nor a rule gives it a lore", () => {
    const u = listed("tomb-kings", "tomb-king", { lores: ["necromancy"] });
    expect(u.isCaster).toBe(false);
    expect(u.lores).toEqual([]);
  });

  it("takes a coven's lores from its rule (Sisters of the Thorn)", () => {
    const u = listed("wood-elves", "sisters-of-the-thorn", {
      rules: ["Deepwood Coven"],
    });
    expect(u.isCaster).toBe(true);
    expect(u.lores).toEqual(["battle-magic", "elementalism"]);
  });

  it("forgets a chosen lore it doesn't know", () => {
    const u = listed("orcs-and-goblins", "goblin-oddgit", {
      lores: ["waaagh-magic", "troll-magic"],
      wizardLevel: 1,
      activeLore: "troll-magic",
    });
    expect(u.activeLore).toBeNull();
  });
});
