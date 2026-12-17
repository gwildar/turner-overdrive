import { defined, testUnit } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { combatSpellsOf } from "../magic/rules/combat-spells.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import { saveSpellSelections, saveCharacterAssignments } from "../state.js";
import { loadArmy } from "./helpers.js";
import { currentGame } from "../state.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("assailment spells on the combat cards", () => {
  it("a bound spell from an item: Ring of Fury's Hammerhand, Power Level 1", () => {
    const hero = testUnit({
      name: "Noble",
      magicItems: resolveMagicItems(["Ring of Fury"]),
    });
    expect(combatSpellsOf(hero, currentGame())).toEqual([
      {
        name: "Hammerhand",
        type: "assailment",
        cv: "7+",
        range: "Combat",
        template: null,
        effect: "1 enemy unit in combat with the caster: 2D3 S4 AP-2 hits.",
        bound: { powerLevel: 1, item: "Ring of Fury", note: null },
      },
    ]);
  });

  it("an item's own bound spell (Hand of Dust)", () => {
    const necro = testUnit({
      name: "Necromancer",
      magicItems: resolveMagicItems(["Hand of Dust"]),
    });
    expect(combatSpellsOf(necro, currentGame())[0]).toMatchObject({
      name: "Hand of Dust",
      cv: "9+",
      bound: { powerLevel: 2 },
    });
  });

  it("only assailment spells: no magic missiles or hexes", () => {
    const hero = testUnit({
      name: "Hero",
      magicItems: resolveMagicItems(["Ruby Ring of Ruin"]),
    });
    expect(combatSpellsOf(hero, currentGame())).toEqual([]);
  });

  it("a Wizard's chosen assailment spell, under the Wizard on its card", () => {
    const army = loadArmy("bretonnia");
    const damsel = defined(army.units.find((u) => u.name === "Damsel"));
    saveSpellSelections({ [damsel.id]: { "battle-magic:S:Hammerhand": true } });
    const html = renderCombatWeaponsContext(army);
    const card = text(html.split("Damsel")[1] ?? "");
    expect(card).toContain("Hammerhand");
    // the Miscast table is there, folded away
    expect(html).toContain("<details");
  });

  it("no spells: no Miscast table", () => {
    const html = renderCombatWeaponsContext(loadArmy("bretonnian-exiles"));
    expect(html).not.toContain("data-combat-spells");
    expect(html).not.toContain("Miscast");
  });
});

describe("spell descriptions", () => {
  it("every core and army lore spell has a short effect", async () => {
    const { LORES } = await import("../data/spells.js");
    const { spellEffect } = await import("../data/spell-effects.js");
    // the engines' spells have no rules-index text yet
    const noText = [
      "Light of Death",
      "Light of Protection",
      "Engine of the Gods",
      "Solar Engine (Beam of Chotec)",
    ];
    const missing = Object.values(LORES)
      .flatMap((l) => l.spells.map((s) => s.name))
      .filter((n) => !noText.includes(n) && !spellEffect(n));
    expect(missing).toEqual([]);
  });
});

describe("single-use items", () => {
  it("the Charmed Shield shows its 5+ Ward with the item", async () => {
    const { renderCombatWeaponsContext } =
      await import("../combat/views/combat-card.js");
    const html = renderCombatWeaponsContext(loadArmy("bretonnian-exiles"));
    expect(text(html)).toMatch(/Charmed Shield\s*🧿Ward:5\+\s*\(single use\)/u);
  });

  it("on a chip step, the Charmed Shield has one small shield, not two", async () => {
    const { setStepInfo } = await import("../core/views/chip-coverage.js");
    setStepInfo(new Map());
    try {
      const html = renderCombatWeaponsContext(loadArmy("bretonnian-exiles"));
      const chip =
        /<button[^>]*data-info[^>]*>([^<]*Charmed Shield)<\/button>/u.exec(
          html,
        );
      expect(chip?.[1]).toBe("\u{1F6E1} Charmed Shield");
    } finally {
      setStepInfo(null);
    }
  });
});
