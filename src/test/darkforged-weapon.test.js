/**
 * The Darkforged Weapon: after deployment, before the first turn, its
 * bearer rolls a D6 for what the weapon does this battle (tow.whfb.app,
 * Weapons of War)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { weaponRollsOf, applyWeaponRolls } from "../parsers/weapon-rolls.js";
import {
  currentGame,
  getWeaponRolls,
  saveWeaponRoll,
  resetGame,
} from "../state.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { renderFirstTurnScreen } from "../screens/first-turn.js";
import { getApp } from "./helpers.js";
import { defined } from "./typed.js";
import list from "./fixtures/chaos-dwarfs.owb.json";

/** The list, its Taur'ruk and Daemonsmith Sorcerer with Darkforged weapons */
function chaosDwarfs() {
  const json = /** @type {any} */ (structuredClone(list));
  for (const i of [0, 1]) {
    json.characters[i].equipment[0].active = false;
    json.characters[i].equipment[1].active = true;
  }
  const army = parseArmyList(json);
  const unit = (/** @type {string} */ id) =>
    defined(army.units.find((u) => u.id.startsWith(id)));
  return {
    army,
    taurruk: unit("bull-centaur-taur'ruk"),
    sorcerer: unit("daemonsmith-sorcerer"),
    khan: unit("hobgoblin-khan"),
  };
}

/** @param {import("../types").Unit} u */
const darkforged = (u) =>
  defined(u.weapons.find((w) => w.name === "Darkforged Weapon"));
/** @param {import("../types").Unit} u */
const ruleIds = (u) => u.specialRules.map((r) => r.id);

describe("who rolls for a Darkforged weapon", () => {
  it("its bearers, on a six-row table", () => {
    const { taurruk, sorcerer } = chaosDwarfs();
    for (const u of [taurruk, sorcerer]) {
      const rolls = weaponRollsOf(u);
      expect(rolls.map((r) => r.weapon)).toEqual(["Darkforged Weapon"]);
      expect(rolls[0].rows.map((r) => r.roll)).toEqual([1, 2, 3, 4, 5, 6]);
    }
  });

  it("a hand weapon until it's rolled", () => {
    const { taurruk } = chaosDwarfs();
    expect(darkforged(taurruk)).toMatchObject({ s: "S", ap: "—", rules: [] });
  });

  it("not a unit without one", () => {
    expect(weaponRollsOf(chaosDwarfs().khan)).toEqual([]);
  });
});

describe("the roll applies for the battle", () => {
  /**
   * @param {"taurruk" | "sorcerer"} who
   * @param {number} roll
   */
  const rolled = (who, roll) => {
    const all = chaosDwarfs();
    const unit = all[who];
    applyWeaponRolls(all.army, { [unit.id]: roll });
    return unit;
  };

  it("1, Infernal Blade: the weapon has Flaming Attacks", () => {
    expect(darkforged(rolled("taurruk", 1)).rules).toContain("Flaming Attacks");
  });

  it("2, Malignant: the bearer has Hatred (all enemies)", () => {
    const u = rolled("taurruk", 2);
    expect(u.specialRules.map((r) => r.displayName)).toContain(
      "Hatred (all enemies)",
    );
  });

  it("3, Life Bane: the weapon has Multiple Wounds (D3)", () => {
    expect(darkforged(rolled("taurruk", 3)).rules).toContain(
      "Multiple Wounds (D3)",
    );
  });

  it("4, Dweomer Leach: the bearer has Magic Resistance (-1)", () => {
    expect(
      rolled("taurruk", 4).specialRules.map((r) => r.displayName),
    ).toContain("Magic Resistance (-1)");
  });

  it("5, Hell-forged: the weapon is S+1", () => {
    expect(darkforged(rolled("taurruk", 5)).s).toBe("S+1");
  });

  it("6, Spell-wrought: AP improved by 1, if the bearer isn't a Wizard", () => {
    const u = rolled("taurruk", 6);
    expect(darkforged(u).ap).toBe("-1");
    expect(ruleIds(u)).not.toContain("spell-wrought");
  });

  it("6, Spell-wrought: +1 to Casting rolls, if the bearer is a Wizard", () => {
    const u = rolled("sorcerer", 6);
    expect(darkforged(u).ap).toBe("—");
    expect(ruleIds(u)).toContain("spell-wrought");
  });

  it("only the weapon rolled for changes", () => {
    const u = rolled("taurruk", 1);
    for (const w of u.weapons.filter((w) => w.name !== "Darkforged Weapon"))
      expect(w.rules).not.toContain("Flaming Attacks");
  });
});

describe("the combat card shows the roll", () => {
  const cardWith = (/** @type {number} */ roll) => {
    const { army, taurruk } = chaosDwarfs();
    applyWeaponRolls(army, { [taurruk.id]: roll });
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitId === taurruk.id,
      ),
    );
    const weapon = defined(
      card.fighters
        .flatMap((f) => f.weapons)
        .find((w) => w.name === "Darkforged Weapon"),
    );
    return { card, weapon };
  };

  it("1 and 3: the weapon's rules", () => {
    expect(cardWith(1).weapon.rules).toContain("Flaming Attacks");
    expect(cardWith(3).weapon.rules).toContain("Multiple Wounds (D3)");
  });

  it("4: Magic Resistance (-1)", () => {
    expect(cardWith(4).card.mr).toBe("-1");
  });

  it("5 and 6: S+1, AP -1", () => {
    expect(cardWith(5).weapon.s).toBe("S+1");
    expect(cardWith(6).weapon.ap).toBe("-1");
  });
});

describe("the roll is saved for the game", () => {
  beforeEach(() => localStorage.clear());

  it("by unit, until a new game", () => {
    saveWeaponRoll("a.1", 3);
    saveWeaponRoll("b.2", 5);
    expect(getWeaponRolls()).toEqual({ "a.1": 3, "b.2": 5 });
    resetGame();
    expect(getWeaponRolls()).toEqual({});
  });

  it("and can be taken back", () => {
    saveWeaponRoll("a.1", 3);
    saveWeaponRoll("a.1", null);
    expect(getWeaponRolls()).toEqual({});
  });
});

describe("the First Turn screen", () => {
  beforeEach(() => localStorage.clear());

  it("asks each bearer's roll, and saves the one tapped", () => {
    const { army, taurruk } = chaosDwarfs();
    renderFirstTurnScreen(army);
    const panel = defined(getApp().querySelector("#weapon-rolls"));
    expect(panel.textContent).toContain("Darkforged Weapon");
    expect(panel.textContent).toContain(taurruk.name);
    const button = defined(
      panel.querySelector(`button[data-unit="${taurruk.id}"][data-roll="5"]`),
    );
    /** @type {HTMLElement} */ (button).click();
    expect(getWeaponRolls()).toEqual({ [taurruk.id]: 5 });
    expect(getApp().querySelector("#weapon-rolls")?.textContent).toContain(
      "Hell-forged",
    );
  });

  it("has no panel for an army without one", () => {
    const json = /** @type {any} */ (structuredClone(list));
    renderFirstTurnScreen(parseArmyList(json));
    expect(getApp().querySelector("#weapon-rolls")).toBeNull();
  });
});
