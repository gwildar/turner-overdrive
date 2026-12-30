/**
 * A destroyed unit is left out of the steps, and a step with nothing else
 * to show with it; not where losses are recorded, so it can be brought back
 */
import { beforeEach, describe, expect, it } from "vitest";
import { getApp, loadArmy, startGame } from "../helpers.js";
import { defined } from "../typed.js";
import { loadStoredArmy } from "../../army.js";
import { joinedCharacters } from "../../core/rules/characters.js";
import { displayUnitName } from "../../utils/unit-name.js";
import { armyLeft } from "../../core/rules/army-losses.js";
import { effectsInPlay } from "../../core/rules/effects.js";
import { combatView } from "../../combat/views/combat-card.js";
import { defensiveView } from "../../combat/views/your-units.js";
import { findMagicItem } from "../../data/magic-items.js";
import { findRule } from "../../data/special-rules.js";
import { getAllSubPhases, PHASES } from "../../phases.js";
import { renderGameScreen } from "../../screens/game.js";
import { renderOpponentTurnScreen } from "../../screens/opponent-turn.js";
import { stepShown } from "../../steps/views/panels.js";
import {
  currentGame,
  saveActiveEffects,
  saveCasualties,
  saveCharacterAssignments,
  saveIsOpponentTurn,
  savePhaseIndex,
  saveUnitStatus,
} from "../../state.js";

const steps = getAllSubPhases();
const army = () => defined(loadStoredArmy());
/** Its core unit, by the name the screens give it */
const crossbows = () => {
  const u = defined(army().units.find((u) => /Crossbow/.test(u.name)));
  return {
    id: u.id,
    unitName: u.name,
    name: displayUnitName(u.name, u.strength),
  };
};
const destroy = (/** @type {string} */ id, on = true) =>
  saveUnitStatus(id, "destroyed", on);
const shown = (/** @type {string} */ id) =>
  stepShown(army(), defined(steps.find((s) => s.subPhase.id === id)).subPhase);
/** A step of your turn, as text */
const step = (/** @type {string} */ id) => {
  savePhaseIndex(steps.findIndex((s) => s.subPhase.id === id));
  renderGameScreen(army());
  return defined(getApp().querySelector("main")).textContent;
};
/** A phase of your opponent's turn, as text */
const phase = (/** @type {string} */ id) => {
  saveIsOpponentTurn(true);
  savePhaseIndex(PHASES.findIndex((p) => p.id === id));
  renderOpponentTurnScreen(army());
  return defined(getApp().querySelector("main")).textContent;
};

beforeEach(() => {
  localStorage.clear();
  loadArmy("dark-elves");
  startGame(army());
  saveCharacterAssignments({});
});

describe("a destroyed unit", () => {
  it("no Stupidity test, nor its step; both are back when it is", () => {
    const stupid = army().units.filter((u) =>
      u.specialRules.some((r) => r.id === "stupidity"),
    );
    expect(stupid.length).toBeGreaterThan(0);
    expect(shown("start-of-turn")).toBe(true);
    for (const u of stupid) destroy(u.id);
    expect(shown("start-of-turn")).toBe(false);
    for (const u of stupid) destroy(u.id, false);
    expect(shown("start-of-turn")).toBe(true);
  });

  it("isn't in your turn's steps, but its combat card and losses stay", () => {
    const { id, name, unitName } = crossbows();
    // alone of its name, so the text is its own
    for (const u of army().units)
      if (u.name === unitName && u.id !== id) destroy(u.id);
    expect(step("remaining-moves")).toContain(name);
    destroy(id);
    for (const s of ["rally", "declare-charges", "remaining-moves"])
      expect(step(s), s).not.toContain(name);
    for (const s of ["choose-fight", "scoring"])
      expect(step(s), s).toContain(name);
  });

  it("in your opponent's turn, it's only with those you record losses on", () => {
    const { name, unitName } = crossbows();
    for (const u of army().units) if (u.name === unitName) destroy(u.id);
    expect(phase("movement")).not.toContain(name);
    for (const p of ["strategy", "shooting", "combat", "scoring"])
      expect(phase(p), p).toContain(name);
  });

  it("its character goes on alone, still shown", () => {
    const boss = defined(army().units.find((u) => u.category === "characters"));
    const { id } = crossbows();
    saveCharacterAssignments({ [boss.id]: id });
    destroy(id);
    const left = armyLeft(army(), currentGame());
    expect(joinedCharacters(left, {}, currentGame()).isJoined(boss.id)).toBe(
      false,
    );
    expect(step("remaining-moves")).toContain(boss.name);
  });

  it("a dead character's unit stays, without it", () => {
    const boss = defined(army().units.find((u) => u.category === "characters"));
    const { id, name } = crossbows();
    saveCharacterAssignments({ [boss.id]: id });
    destroy(boss.id);
    const text = step("remaining-moves");
    expect(text).toContain(name);
    expect(text).not.toContain(boss.name);
  });

  it("a dead Wizard's Remains in Play spell stays ended", () => {
    const wizard = defined(army().units.find((u) => u.isCaster));
    saveActiveEffects([
      {
        id: "spell:x",
        source: "spell",
        name: "x",
        effect: "",
        ownerId: wizard.id,
        unitId: wizard.id,
        until: "dispelled",
        round: 1,
        opponentTurn: false,
      },
    ]);
    const inPlay = () =>
      effectsInPlay(armyLeft(army(), currentGame()), currentGame());
    expect(inPlay()).toHaveLength(1);
    destroy(wizard.id);
    expect(inPlay()).toEqual([]);
  });

  it("every unit destroyed: each step and phase still draws", () => {
    for (const u of army().units) destroy(u.id);
    for (const { subPhase } of steps)
      if (shown(subPhase.id)) expect(step(subPhase.id)).toBeTruthy();
    for (const p of PHASES) expect(phase(p.id)).toBeTruthy();
  });
});

describe("a destroyed unit's card", () => {
  const go = (/** @type {string} */ id) => {
    savePhaseIndex(steps.findIndex((s) => s.subPhase.id === id));
    renderGameScreen(army());
  };
  /** The rows of the Combat Units panel, in order */
  const cards = () => defined(combatView(army())).rows;
  const labels = (/** @type {import("../../widgets/types").RowView} */ row) =>
    row.bands.flatMap((b) =>
      b.kind === "controls" ? b.controls.map((c) => c.label) : [],
    );

  it("is its name and losses, after the living, and full again when undone", () => {
    const { id } = crossbows();
    const before = cards();
    destroy(id);
    const card = defined(cards().at(-1));
    expect(card.unitId).toBe(id);
    expect(card.struck).toBe(true);
    expect([card.pills, card.lines, card.joined]).toEqual([[], [], []]);
    expect(card.bands.map((b) => b.kind)).toEqual(["controls"]);
    expect(labels(card)).toContain("Destroyed");
    expect(labels(card)).not.toContain("Fleeing");
    expect(labels(card)).not.toContain("Disrupted");
    destroy(id, false);
    expect(cards()).toEqual(before);
  });

  it("its last model lost: + on the card brings it back", () => {
    const { id } = crossbows();
    const strength = defined(army().units.find((u) => u.id === id)).strength;
    saveCasualties(id, defined(strength));
    go("choose-fight");
    const plus = () =>
      /** @type {HTMLButtonElement} */ (
        defined(
          getApp().querySelector(
            `[data-casualty-unit="${id}"][data-delta="-1"]`,
          ),
        )
      );
    expect(defined(cards().at(-1)).unitId).toBe(id);
    plus().click();
    expect(defined(cards().find((c) => c.unitId === id)).struck).toBeFalsy();
  });

  it("a slain character's part is short; its unit's stays full", () => {
    const boss = defined(army().units.find((u) => u.category === "characters"));
    const { id } = crossbows();
    saveCharacterAssignments({ [boss.id]: id });
    destroy(boss.id);
    const card = defined(cards().find((c) => c.unitId === id));
    expect(card.struck).toBeFalsy();
    expect(card.lines.length).toBeGreaterThan(0);
    const [slain] = card.joined;
    expect(slain.struck).toBe(true);
    expect(slain.lines).toEqual([]);
    expect(labels(slain)).toContain("Slain");
  });

  it("is short, and last, on Your Units too", () => {
    const { id } = crossbows();
    destroy(id);
    const card = defined(defined(defensiveView(army())).rows.at(-1));
    expect(card.unitId).toBe(id);
    expect([card.pills, card.lines]).toEqual([[], []]);
  });

  it("keeps what acts as it dies: a rule, and an item", () => {
    const u = defined(army().units.find((x) => x.category === "characters"));
    const phoenix = {
      ...u,
      specialRules: [defined(findRule("from the ashes", null))],
      magicItems: [defined(findMagicItem("Grail Pendant"))],
    };
    destroy(u.id);
    const row = defined(
      defined(combatView({ ...army(), units: [phoenix] })).rows[0],
    );
    const text = row.bands
      .flatMap((b) => (b.kind === "lines" ? b.lines : []))
      .map((l) => l.text)
      .join(" ");
    expect(text).toContain("From The Ashes");
    expect(text).toContain("6 reborn");
    expect(text).toContain("Grail Pendant");
  });
});

describe("a slain Green Knight", () => {
  it("keeps the steps that awaken him, and no others", () => {
    loadArmy("bretonnian-exiles");
    startGame(army());
    const knight = defined(
      army().units.find((u) => u.name === "The Green Knight"),
    );
    destroy(knight.id);
    expect(shown("start-of-turn")).toBe(true);
    for (const s of ["start-of-turn", "compulsory-moves"])
      expect(step(s), s).toContain("The Green Knight");
    for (const s of ["rally", "declare-charges", "shoot"])
      expect(step(s), s).not.toContain("The Green Knight");
  });
});
