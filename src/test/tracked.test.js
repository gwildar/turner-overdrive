/**
 * Items and rules that change their bearer for the rest of the game: what's
 * recorded, and what it changes (core/rules/tracked.js), and armour that
 * can't be improved
 */
import { describe, it, expect, beforeEach } from "vitest";
import { importArmy, loadStoredArmy, convertArmyFile } from "../army.js";
import { validateArmy } from "../army-validation.js";
import {
  currentGame,
  saveCasualties,
  saveTracked,
  getTracked,
  saveCharacterAssignments,
} from "../state.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import { buildCombatLeadershipData } from "../combat/rules/leadership-data.js";
import {
  collectWeaponRows,
  collectCharWeaponRows,
} from "../combat/rules/weapon-rows.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import { trackedSources } from "../parsers/tracked.js";
import { hasRule } from "../utils/rules.js";
import { defined, findAll } from "./typed.js";
import { startGame } from "./helpers.js";
import darkElvesFinal from "./fixtures/dark-elves-final.bb.json";

beforeEach(() => localStorage.clear());

const armour = (/** @type {string} */ name_en, points = 0) => ({
  name_en,
  active: true,
  points,
});

/** @typedef {{ item?: string, type?: string, armor?: any[], mount?: string, army?: string, extra?: any[] }} Lord */

/** An Old World Builder list: a character with an item @param {string} id @param {Lord} p */
const listOf = (
  id,
  { item, type = "armor", armor = [], mount, army = "dark-elves", extra = [] },
) =>
  /** @type {any} */ ({
    game: "the-old-world",
    army,
    characters: [
      {
        id: `${id}.1`,
        name_en: id
          .split("-")
          .map((w) => w[0].toUpperCase() + w.slice(1))
          .join(" "),
        armor,
        mounts: mount ? [{ name_en: mount, active: true }] : [],
        items: item
          ? [{ name_en: "Magic Items", selected: [{ name_en: item, type }] }]
          : [],
      },
    ],
    core: extra,
  });

/** The character on its own @param {string} id @param {Lord} p */
const lordOf = (id, p) => {
  const army = startGame(importArmy(listOf(id, p)));
  const lord = army.units[0];
  return {
    army,
    lord,
    /** Something happens n times @param {number} n */
    happens: (n) => {
      const [{ key }] = trackedSources(lord);
      saveTracked(lord.id, key, n);
    },
    card: () =>
      defined(buildCombatEntries(loadStoredArmy() ?? army, currentGame())[0]),
  };
};

const dreadlord = (/** @type {Lord} */ p) => lordOf("dark-elf-dreadlord", p);

describe("the numbers a tracked item changes", () => {
  it("Armour of Dust: -1 T each, to 1, with what it was", () => {
    const { happens, card, army } = dreadlord({ item: "Armour of Dust" });
    const t = Number(card().t);
    expect(card().was).toBeUndefined();
    happens(2);
    expect(card()).toMatchObject({ t: `${t - 2}`, was: { t: `${t}` } });
    expect(buildDefensiveStatsEntries(army, currentGame())[0]).toMatchObject({
      t: `${t - 2}`,
      was: { t: `${t}` },
    });
    happens(9);
    expect(card().t).toBe("1");
  });

  // a ridden monster's bonus is to the character's own Toughness
  it("on a Dragon, the whole of his Toughness goes down, to 1", () => {
    const { happens, card, lord } = dreadlord({
      item: "Armour of Dust",
      mount: "Black Dragon",
    });
    const t = Number(card().t);
    expect(t).toBeGreaterThan(Number(lord.stats[0].T));
    happens(t - 2);
    expect(card()).toMatchObject({ t: "2", was: { t: `${t}` } });
    happens(9);
    expect(card().t).toBe("1");
  });

  it("on a chariot, never below the chariot's", () => {
    const { happens, card, lord } = dreadlord({
      item: "Armour of Dust",
      mount: "Cold One Chariot",
    });
    expect(lord.mount?.t).toBeGreaterThan(1);
    happens(9);
    expect(card().t).toBe(`${lord.mount?.t}`);
  });

  it("Flail of Wrecks: the wielder's Initiative, not the mount's", () => {
    const { happens, card } = dreadlord({
      item: "Flail of Wrecks",
      type: "weapon",
      mount: "Black Dragon",
    });
    const rows = () => collectWeaponRows(card());
    const before = rows();
    happens(1);
    const after = rows();
    expect(after[0].i).toBe(`${Number(before[0].i) - 1}`);
    expect(after[0].was).toEqual({ i: `${before[0].i}` });
    expect(after.at(-1)?.i).toBe(before.at(-1)?.i);
    expect(after.at(-1)?.label).toBe("Black Dragon");
  });

  it("the Black Maul: Weapon Skill", () => {
    const { happens, card } = lordOf("beastlord", {
      item: "The Black Maul",
      type: "weapon",
      army: "beastmen-brayherds",
    });
    const [before] = collectWeaponRows(card());
    happens(2);
    const [after] = collectWeaponRows(card());
    expect(after.ws).toBe(`${Number(before.ws) - 2}`);
    expect(after.was).toEqual({ ws: `${before.ws}` });
  });

  it("Blood Armour: a better save, to 2+", () => {
    const { happens, card } = dreadlord({ item: "Blood Armour" });
    expect(card().as).toBe("5+");
    happens(2);
    expect(card()).toMatchObject({ as: "3+", was: { as: "5+" } });
    happens(7);
    expect(card().as).toBe("2+");
  });

  it("Pendant of Damnation: +1 A for each Wound lost, no control", () => {
    const { card, lord } = lordOf("exalted-champion", {
      item: "Pendant of Damnation",
      type: "enchanted-item",
      army: "warriors-of-chaos",
    });
    const a = Number(collectWeaponRows(card())[0].displayA);
    saveCasualties(lord.id, 1);
    expect(collectWeaponRows(card())[0].displayA).toBe(`${a + 1}`);
    expect(renderCombatWeaponsContext(defined(loadStoredArmy()))).not.toContain(
      "data-tracked-unit",
    );
  });

  it("a joined character's are theirs, not their unit's", () => {
    const { army, happens, card } = dreadlord({
      item: "Armour of Dust",
      extra: [
        {
          id: "black-ark-corsairs.2",
          name_en: "Black Ark Corsairs",
          strength: 10,
        },
      ],
    });
    const [lord, unit] = army.units;
    saveCharacterAssignments({ [lord.id]: unit.id });
    const before = card();
    happens(1);
    const after = card();
    const [ch] = after.assignedCharProfiles;
    const was = before.assignedCharProfiles[0].t;
    expect(ch).toMatchObject({ t: `${Number(was) - 1}`, was: { t: was } });
    expect(after.t).toBe(before.t);
    expect(collectCharWeaponRows(ch)[0].was).toBeUndefined();
  });
});

describe("what happens once", () => {
  it("Axe of Men: Terror, everywhere the army is read", () => {
    const { happens, lord } = lordOf("beastlord", {
      item: "Axe of Men",
      type: "weapon",
      army: "beastmen-brayherds",
    });
    expect(hasRule(lord, "terror")).toBe(false);
    happens(1);
    expect(hasRule(defined(loadStoredArmy()).units[0], "terror")).toBe(true);
    happens(0);
    expect(hasRule(defined(loadStoredArmy()).units[0], "terror")).toBe(false);
  });

  it('Pledge of Wrath: +1 A, and +3" Command range', () => {
    const { army, lord, happens, card } = lordOf("baron", {
      item: "Pledge of Wrath",
      type: "pledge",
      army: "kingdom-of-bretonnia",
    });
    lord.isGeneral = true;
    const a = Number(collectWeaponRows(card())[0].displayA);
    expect(buildCombatLeadershipData(army, currentGame()).generalRange).toBe(
      12,
    );
    happens(1);
    expect(collectWeaponRows(card())[0].displayA).toBe(`${a + 1}`);
    expect(buildCombatLeadershipData(army, currentGame()).generalRange).toBe(
      15,
    );
  });
});

describe("its control", () => {
  it("records with + and -, and shows the old value beside the new", () => {
    const { army, lord } = dreadlord({ item: "Armour of Dust" });
    const app = defined(document.getElementById("app"));
    /** @param {import("../types").Army} a */
    const draw = (a) => {
      app.innerHTML = renderCombatWeaponsContext(a);
      bindFormationControls(a, draw);
    };
    draw(army);
    const tap = (/** @type {string} */ aria) =>
      defined(
        findAll(document, "[data-tracked-unit]").find((b) =>
          b.getAttribute("aria-label")?.endsWith(aria),
        ),
      ).click();
    expect(document.body.textContent).toContain(
      "Armour of Dust: natural 1s to save",
    );
    tap("one more");
    tap("one more");
    tap("one fewer");
    expect(Object.values(getTracked()[lord.id])).toEqual([1]);
    expect(document.querySelector("[data-was]")).not.toBeNull();
  });
});

describe("armour that can't be improved", () => {
  /** @param {any} list */
  const warned = (list) =>
    validateArmy(list, importArmy(list)).filter((w) =>
      w.message.includes("can't be improved"),
    );

  it.each([
    ["The Armour of Dust", "4+"],
    ["Armour of Meteoric Iron", "5+"],
    ["Armour of Silvered Steel", "3+"],
  ])("%s: %s with a shield too, and a warning", (item, save) => {
    const list = listOf("dark-elf-dreadlord", {
      item,
      armor: [armour("Light armour"), armour("Shield", 2)],
    });
    expect(importArmy(list).units[0].armourSave).toBe(save);
    expect(warned(list)).toEqual([
      expect.objectContaining({
        message: `${item} can't be improved — Shield will not change the armour save.`,
      }),
    ]);
  });

  it("no warning for the free armour, nor for armour a shield improves", () => {
    const free = [armour("Light armour")];
    const both = [...free, armour("Shield", 2)];
    const of = (/** @type {string} */ item, /** @type {any[]} */ armor) =>
      warned(listOf("dark-elf-dreadlord", { item, armor }));
    expect(of("The Armour of Dust", free)).toEqual([]);
    expect(of("Blood Armour", both)).toEqual([]);
  });

  it("a Battle Builder shield too", async () => {
    const file = structuredClone(/** @type {any} */ (darkElvesFinal));
    expect(warned(await convertArmyFile(file))).toEqual([]);
    const lord = file.units.find((/** @type {any} */ u) =>
      u.unitEntryId.endsWith("/dark-elf-dreadlord"),
    );
    lord.selectedOptions.push({
      groupId: "dark-elf-dreadlord-shield",
      optionId: "shield",
    });
    const list = /** @type {any} */ (await convertArmyFile(file));
    expect(warned(list)).toHaveLength(1);
    // and not that the Dragon's save makes it a waste too
    expect(importArmy(list).units[0].armourSaveFromMount).toBe(false);
  });
});
