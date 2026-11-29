import { describe, it, expect, beforeEach } from "vitest";
import { combatSpellsOf } from "../context/combat-spells.js";
import { renderCombatWeaponsContext } from "../context/combat-weapons.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import { saveSpellSelections, saveCharacterAssignments } from "../state.js";
import { loadArmy } from "./helpers.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("assailment spells on the combat cards", () => {
  it("a bound spell from an item: Ring of Fury's Hammerhand, Power Level 1", () => {
    const hero = {
      name: "Noble",
      magicItems: resolveMagicItems(["Ring of Fury"]),
    };
    expect(combatSpellsOf(hero)).toEqual([
      {
        name: "Hammerhand",
        type: "assailment",
        cv: "7+",
        range: "Combat",
        template: null,
        bound: { powerLevel: 1, item: "Ring of Fury" },
      },
    ]);
  });

  it("an item's own bound spell (Hand of Dust)", () => {
    const necro = {
      name: "Necromancer",
      magicItems: resolveMagicItems(["Hand of Dust"]),
    };
    expect(combatSpellsOf(necro)[0]).toMatchObject({
      name: "Hand of Dust",
      cv: "9+",
      bound: { powerLevel: 2 },
    });
  });

  it("only assailment spells: no magic missiles or hexes", () => {
    const hero = {
      name: "Hero",
      magicItems: resolveMagicItems(["Ruby Ring of Ruin"]),
    };
    expect(combatSpellsOf(hero)).toEqual([]);
  });

  it("a Wizard's chosen assailment spell, under the Wizard on its card", () => {
    const army = loadArmy("bretonnia");
    const damsel = army.units.find((u) => u.name === "Damsel");
    saveSpellSelections({ [damsel.id]: { "battle-magic:S:Hammerhand": true } });
    const html = renderCombatWeaponsContext(army, { miscast: true });
    const card = text(html.split("Damsel")[1] ?? "");
    expect(card).toContain("Hammerhand");
    // the Miscast table is there, folded away
    expect(html).toContain("<details");
  });

  it("no spells: no Miscast table", () => {
    const html = renderCombatWeaponsContext(loadArmy("bretonnian-exiles"), {
      miscast: true,
    });
    expect(html).not.toContain("data-combat-spells");
    expect(html).not.toContain("Miscast");
  });
});
