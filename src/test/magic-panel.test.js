import { testArmy, testUnit, partial } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { renderMagicPanel } from "../context/magic.js";
import { renderSpecialRulesContext } from "../context/special-rules-context.js";
import { renderMagicItemsContext } from "../context/items.js";
import { renderCombatWeaponsContext } from "../context/combat-weapons.js";
import { resolveSpecialRules, resolveMagicItems } from "../parsers/resolve.js";
import { saveSpellSelections, saveCharacterAssignments } from "../state.js";
import { withCombatProfiles } from "./helpers.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

/** @param {import("./test-types").DeepPartial<import("../types").Unit>} [over] */
const wizard = (over = {}) =>
  testUnit({
    id: "w.1",
    name: "Sorceress",
    category: "characters",
    isCaster: true,
    lores: ["dark-magic"],
    specialRules: resolveSpecialRules("Hekarti's Blessing"),
    magicItems: resolveMagicItems(["Power Scroll"]),
    stats: [{ Name: "Sorceress" }],
    ...over,
  });

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
  saveSpellSelections({ "w.1": { "dark-magic:1:Word of Pain": true } });
});

describe("Magic panel on your casting steps", () => {
  it("a Wizard's spells, then their casting rules and arcane items", () => {
    const html = text(
      renderMagicPanel(testArmy({ units: [wizard()] }), "conjuration", ["hex"]),
    );
    expect(html).toContain("Sorceress");
    expect(html).toContain("Word of Pain");
    expect(html).toContain("Hekarti's Blessing");
    expect(html).toContain("Power Scroll");
    expect(html).toContain("Miscast");
  });

  it("casting rules and arcane items leave Special Rules and Magic Items", () => {
    const army = testArmy({ units: [wizard()] });
    expect(
      renderSpecialRulesContext(army, {
        id: "conjuration",
      }),
    ).not.toContain("Hekarti");
    expect(
      renderMagicItemsContext(army, "strategy", "conjuration"),
    ).not.toContain("Power Scroll");
  });

  it("no spells to cast at this step: no block for them", () => {
    expect(
      renderMagicPanel(testArmy({ units: [wizard()] }), "remaining-moves", [
        "conveyance",
      ]),
    ).toBe("");
  });

  it("a rule's bound spell is a spell: the Cygor's Storm Call", () => {
    /** @type {import("../types").Unit} */
    const cygor = partial({
      id: "c.1",
      name: "Cygor",
      specialRules: resolveSpecialRules("Storm Call"),
      magicItems: [],
    });
    const html = text(
      renderMagicPanel(testArmy({ units: [cygor] }), "shoot", [
        "magic-missile",
      ]),
    );
    expect(html).toMatch(/Storm Call.*Bound · \+1 to cast/);
    expect(html).toContain("7+");
  });

  it("a spell chosen before the game (Jade Sentinel) shows as its rule", () => {
    /** @type {import("../types").Unit} */
    const sentinel = partial({
      id: "j.1",
      name: "Jade Sentinel",
      specialRules: resolveSpecialRules("Jade Sentinel"),
      magicItems: [],
    });
    const html = text(
      renderMagicPanel(testArmy({ units: [sentinel] }), "conjuration", [
        "enchantment",
        "hex",
      ]),
    );
    expect(html).toContain("Bound spell with Power Level 3");
  });

  it("rules about Wizards around them: Also affecting casting", () => {
    /** @type {import("../types").Unit} */
    const hunter = partial({
      id: "h.1",
      name: "Witch Hunter",
      specialRules: resolveSpecialRules("Witch Bane"),
      magicItems: [],
    });
    const html = text(
      renderMagicPanel(testArmy({ units: [wizard(), hunter] }), "conjuration", [
        "hex",
      ]),
    );
    expect(html).toMatch(/Also affecting casting.*Witch Bane.*Witch Hunter/);
  });

  it("combat cards list a caster's casting rules under its spells", () => {
    saveSpellSelections({ "w.1": { "battle-magic:S:Hammerhand": true } });
    const army = withCombatProfiles(
      testArmy({
        units: [
          wizard({
            lores: ["battle-magic"],
            stats: [{ Name: "Sorceress", T: "3", W: "2" }],
          }),
        ],
      }),
    );
    const html = text(renderCombatWeaponsContext(/** @type {any} */ (army)));
    expect(html).toMatch(/Hammerhand.*Hekarti's Blessing/);
  });
});
