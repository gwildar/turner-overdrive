/**
 * Sorcerous Ruses: rolled on the Spells screen, then the Wizard's to use
 * once, against a spell in your opponent's turn
 */
import { describe, it, expect, beforeEach } from "vitest";
import { getApp, loadArmy } from "../helpers.js";
import { defined } from "../typed.js";
import { find } from "../../dom.js";
import { convertArmyFile, importArmy, loadStoredArmy } from "../../army.js";
import { armySpendables, leftToSpend } from "../../core/rules/spendables.js";
import { opponentPhaseInfo } from "../../core/rules/step-chips.js";
import { renderOpponentMagicPanel } from "../../magic/views/magic.js";
import { openSpendSheet } from "../../tools/spend-sheet.js";
import { PHASES } from "../../phases.js";
import { currentGame, saveUses } from "../../state.js";
import { renderSpellSelectionScreen } from "../../screens/spell-selection-screen.js";
import exiles from "../fixtures/bretonnian-exiles.bb.json";

const army = () => defined(loadStoredArmy());
const wizard = () => defined(army().units.find((u) => u.wizardLevel));

/** Choose a ruse for the first Wizard, by its D6 */
function roll(n) {
  renderSpellSelectionScreen(army());
  const list = /** @type {HTMLSelectElement} */ (
    find(getApp(), `[data-caster="${wizard().id}"] select[data-ruse]`)
  );
  list.value = `${n}`;
  list.dispatchEvent(new Event("change", { bubbles: true }));
}

/** The Magic panel of a phase of your opponent's turn */
const magicPanel = (id) => {
  const phase = defined(PHASES.find((p) => p.id === id));
  return renderOpponentMagicPanel(
    army(),
    opponentPhaseInfo(army(), phase, currentGame()),
  );
};

/** Its row in "Left to spend" */
const spendable = (name) =>
  armySpendables(army(), currentGame())
    .flatMap((g) => g.spendables)
    .find((s) => s.name === name);

beforeEach(() => {
  localStorage.clear();
  document.getElementById("spend-sheet")?.remove();
  loadArmy("dark-elves");
});

describe("Sorcerous Ruses", () => {
  it("none until one is chosen, and none again", () => {
    renderSpellSelectionScreen(army());
    expect(
      find(getApp(), "[data-ruse]").closest("span")?.textContent,
    ).toContain("None");
    const before = wizard().magicItems;
    roll(3);
    expect(wizard().magicItems.map((i) => i.name)).toContain(
      "Ruse: Spell Thief",
    );
    roll(0);
    expect(wizard().magicItems).toEqual(before);
  });

  it("its text is on the Wizard's card once chosen, and its spells stay", () => {
    roll(3);
    const card = find(getApp(), `[data-caster="${wizard().id}"]`);
    expect(card.textContent).toContain("can't cast it again this game");
    expect(
      card.querySelector("[data-lore-pick], .spell-checkbox"),
    ).not.toBeNull();
  });

  it("against a spell: on your opponent's Magic panel, and left to spend", () => {
    const before = leftToSpend(army(), currentGame()).uses ?? 0;
    roll(6);
    expect(magicPanel("strategy")).toContain("Ruse: Spell Eater");
    expect(leftToSpend(army(), currentGame()).uses).toBe(before + 1);
    const { unitId, key } = defined(spendable("Ruse: Spell Eater"));
    saveUses(unitId, key, [2]);
    expect(leftToSpend(army(), currentGame()).uses).toBe(before);
    // its extra die comes after its use: the text stays
    openSpendSheet();
    const sheet = find(document.body, "#spend-sheet").textContent;
    expect(sheet).toContain("used in round 2");
    expect(sheet).toContain("next Casting roll");
  });

  it("Escapology has a button on the Wizard's combat card, not with the dispels", () => {
    roll(1);
    expect(wizard().combatKit?.singleUseItems.map((i) => i.name)).toContain(
      "Ruse: Escapology",
    );
    expect(magicPanel("strategy")).not.toContain("Ruse: Escapology");
  });

  it("a Battle Builder list that bought one asks for its roll", async () => {
    importArmy(await convertArmyFile(exiles), exiles);
    renderSpellSelectionScreen(army());
    const button = find(getApp(), `[data-caster="${wizard().id}"] [data-ruse]`);
    expect(button.closest("span")?.textContent).toContain("Roll a D6");
    roll(5);
    const names = wizard().magicItems.map((i) => i.name);
    expect(names).toContain("Ruse: Magical Syphon");
    expect(names).not.toContain("Sorcerous Ruse");
  });
});
