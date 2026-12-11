import { describe, it, expect } from "vitest";
import { findAll } from "./typed.js";
import { renderGameScreen } from "../screens/game.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveRound,
  getPhaseIndex,
} from "../state.js";
import { getAllSubPhases } from "../phases.js";
import { getApp, loadArmy, startGame } from "./helpers.js";

const all = getAllSubPhases();
const ARMIES = [
  "dark-elves",
  "lizardmen",
  "bretonnia",
  "bretonnia-charge",
  "bretonnian-exiles",
  "exiles-correct",
  "vampire-counts",
  "ogre-kingdoms",
  "forest-goblins",
  "mc-skeleton-horde",
  "wood-elves",
  "trolls",
  "grand-cathay",
  "alienor-de-parravon",
  "santas-jolly-elves",
  "de-renegade-draft",
  "tsn-june",
];

/** The panel a card is in, by its title */
const panelOf = (/** @type {Element} */ el) =>
  el.closest("section, .rounded-lg")?.querySelector("h3")?.textContent ?? "";

/**
 * Each unit's rules and items on the page, by name, with the panels that
 * show them
 * @returns {Map<string, Set<string>>} "unit | rule" → panel titles
 */
function chipsByPanel() {
  /** @type {Map<string, Set<string>>} */
  const seen = new Map();
  for (const card of findAll(getApp(), "main .bg-wh-card")) {
    const unit = (card.querySelector("span, div")?.textContent ?? "")
      .trim()
      .split(/\s{2,}|\n/)[0];
    for (const b of findAll(card, "[data-info]")) {
      // without an icon (💀 Terror)
      const name = b.textContent.trim().replace(/^\S+\s(?=[A-Z])/u, "");
      const key = `${unit} | ${name}`;
      if (!seen.has(key)) seen.set(key, new Set());
      seen.get(key)?.add(panelOf(card));
    }
  }
  return seen;
}

describe("a rule with a toggle isn't shown again in the Units panel", () => {
  it("The Green Knight's Guardian of the Sacred Sites: on Start of Turn Rolls only", () => {
    saveCharacterAssignments({});
    const army = startGame(loadArmy("bretonnian-exiles"));
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "start-of-turn"));
    renderGameScreen(army);
    const where = chipsByPanel().get(
      "The Green Knight | Guardian of the Sacred Sites",
    );
    expect([...(where ?? [])]).toEqual(["Start of Turn Rolls"]);
  });

  it.each(ARMIES)(
    "%s: no unit's rule or item is in two panels on any of your steps",
    (fx) => {
      const twice = [];
      for (const round of [1, 3]) {
        localStorage.clear();
        saveCharacterAssignments({});
        const army = startGame(loadArmy(fx));
        saveRound(round);
        all.forEach((s, idx) => {
          savePhaseIndex(idx);
          renderGameScreen(army);
          // a step this army skips forwards to the next: checked there
          if (getPhaseIndex() !== idx) return;
          for (const [key, panels] of chipsByPanel())
            if (panels.size > 1)
              twice.push(
                `${s.subPhase.id}: ${key} (${[...panels].join(" + ")})`,
              );
        });
      }
      expect(twice).toEqual([]);
    },
  );
});
