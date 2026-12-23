/**
 * Monstrous Ranks: a Renegade v1.5 rule only. The Ogre Kingdoms' Monstrous
 * Infantry regiments (not the Yhetees) have it; the drafts and the legacy
 * rules don't
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { parseArmyList } from "../army.js";
import {
  saveSupplementVersion,
  savePhaseIndex,
  currentGame,
} from "../state.js";
import { defined } from "./typed.js";
import { getApp, startGame } from "./helpers.js";
import { getAllSubPhases } from "../phases.js";
import { renderGameScreen } from "../screens/game.js";
import { staticCombatResult } from "../combat/rules/combat-data.js";
import okDraft from "../data/supplements/ok-renegade.js";

/** @param {string | null} version - the list's rules version */
function ogres(version) {
  if (version) saveSupplementVersion("ok-renegade", version);
  // the rule from the data alone, not from the list's text
  const text = fs
    .readFileSync("src/test/fixtures/ogre-kingdoms.owb.json", "utf8")
    .replaceAll(", Monstrous Ranks {renegade}", "")
    .replaceAll(", Monstrous Ranks", "");
  return parseArmyList(JSON.parse(text));
}

/** @param {any} army @param {string} key */
const unit = (army, key) =>
  army.units.find((/** @type {any} */ u) => u.id.startsWith(`${key}.`));
/** @param {any} u */
const hasRanks = (u) =>
  u.specialRules.some(
    (/** @type {any} */ r) => r.displayName === "Monstrous Ranks",
  );

describe("Monstrous Ranks", () => {
  beforeEach(() => localStorage.clear());

  it("v1.5: the Ironguts have it", () => {
    expect(hasRanks(unit(ogres("v1.5"), "ironguts"))).toBe(true);
  });

  it("v1.5: on its combat card, with Massed Infantry in the combat result", () => {
    const cardOf = (/** @type {string} */ version) => {
      const army = ogres(version);
      startGame(army);
      savePhaseIndex(
        getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
      );
      renderGameScreen(army);
      const card = defined(
        [...getApp().querySelectorAll("main [data-card]")].find((c) =>
          /Ironguts/.test(c.textContent ?? ""),
        ),
      );
      const ironguts = unit(army, "ironguts");
      return {
        rule: /Monstrous Ranks/.test(card.textContent ?? ""),
        extras: staticCombatResult(ironguts, [], undefined, currentGame())
          .extras,
      };
    };
    expect(cardOf("v1.5")).toEqual({
      rule: true,
      extras: ["Massed Infantry: +1 if your side has the higher Unit Strength"],
    });
    expect(cardOf("v1.5.2.2")).toEqual({ rule: false, extras: [] });
  });

  it("legacy: no unit has it", () => {
    const text = fs
      .readFileSync("src/test/fixtures/ogre-kingdoms.owb.json", "utf8")
      .replaceAll(", Monstrous Ranks {renegade}", "")
      .replaceAll(", Monstrous Ranks", "")
      .replaceAll('"ok-renegade"', '""');
    const army = parseArmyList(JSON.parse(text));
    expect(army.units.filter(hasRanks)).toEqual([]);
  });

  it("v1.5: the characters don't", () => {
    const army = ogres("v1.5");
    for (const key of ["tyrant", "bruiser"])
      expect(hasRanks(unit(army, key)), key).toBe(false);
  });

  it("the draft's own data doesn't define it", () => {
    const draft = okDraft.specialRules ?? [];
    expect(draft.map((r) => r.displayName)).not.toContain("Monstrous Ranks");
  });

  it("the draft: no unit has it", () => {
    const army = ogres("v1.5.2.2");
    expect(army.units.filter(hasRanks).map((u) => u.name)).toEqual([]);
  });
});
