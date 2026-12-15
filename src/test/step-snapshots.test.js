/**
 * The safety net for the data-driven refactor: what every step of the turn
 * shows (yours and the opponent's, with each chip's info sheet), for ten
 * armies. A change here must be deliberate and explained.
 */
import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { importArmy, getCasters, convertArmyFile } from "../army.js";
import { LORES } from "../data/spells.js";
import { PHASES, getAllSubPhases } from "../phases.js";
import { installInfoModal } from "../context/chips.js";
import { renderGameScreen } from "../screens/game.js";
import { renderOpponentTurnScreen } from "../screens/opponent-turn.js";
import {
  savePhaseIndex,
  saveRound,
  saveIsOpponentTurn,
  saveSpellSelections,
  saveCharacterAssignments,
} from "../state.js";
import { getApp, startGame } from "./helpers.js";

const ARMIES = [
  "bretonnian-exiles",
  "trolls",
  "empire-grand-army",
  "high-elf-realms",
  "warriors-of-chaos",
  "wood-elves",
  "ogre-kingdoms",
  "de-renegade",
  "dwarfs-runes",
  "lizardmen",
];

const FIXTURES = path.resolve("src/test/fixtures");

/** An army from its Old World Builder file, else its Battle Builder one */
async function load(/** @type {string} */ name) {
  const file = [`${name}.owb.json`, `${name}.bb.json`].find((f) =>
    fs.existsSync(path.join(FIXTURES, f)),
  );
  if (!file) throw new Error(`no fixture ${name}`);
  const json = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
  );
}

/** Every caster knows every spell of its lore, so the magic panels show */
function chooseAllSpells(/** @type {import("../types").Army} */ army) {
  /** @type {Record<string, Record<string, boolean>>} */
  const selections = {};
  for (const c of getCasters(army)) {
    const lore = c.activeLore ?? c.lores?.[0];
    const spells = (lore && LORES[lore]?.spells) || [];
    selections[c.id] = Object.fromEntries(
      spells.map((s) => [`${lore}:${s.num}:${s.name}`, true]),
    );
  }
  saveSpellSelections(/** @type {any} */ (selections));
}

/** Whitespace runs don't count */
const normalise = (/** @type {string} */ s) => s.replace(/\s+/g, " ").trim();

/** The screen, then each distinct chip's info sheet */
function capture() {
  const out = [normalise(getApp().innerHTML)];
  const seen = new Set();
  for (const chip of [...getApp().querySelectorAll("[data-info]")]) {
    const key = /** @type {HTMLElement} */ (chip).dataset.info;
    if (seen.has(key)) continue;
    seen.add(key);
    /** @type {HTMLElement} */ (chip).click();
    const sheet = document.getElementById("info-sheet");
    out.push(`  [${key}] ${normalise(sheet?.textContent ?? "(no sheet)")}`);
    sheet?.remove();
  }
  return out.join("\n");
}

beforeAll(() => installInfoModal());

describe.each(ARMIES)("%s", (name) => {
  /** @returns {Promise<import("../types").Army>} */
  const setUp = async () => {
    localStorage.clear();
    const army = await load(name);
    chooseAllSpells(army);
    saveCharacterAssignments({});
    startGame(army);
    saveRound(2);
    return army;
  };

  it("your turn", async () => {
    const army = await setUp();
    const steps = getAllSubPhases().map(({ phase, subPhase }, i) => {
      saveIsOpponentTurn(false);
      savePhaseIndex(i);
      renderGameScreen(army);
      return `## ${phase.id} / ${subPhase.id}\n${capture()}`;
    });
    expect(steps.join("\n\n")).toMatchSnapshot();
  });

  it("the opponent's turn", async () => {
    const army = await setUp();
    const phases = PHASES.map((phase, i) => {
      saveIsOpponentTurn(true);
      savePhaseIndex(i);
      renderOpponentTurnScreen(army);
      return `## ${phase.id}\n${capture()}`;
    });
    expect(phases.join("\n\n")).toMatchSnapshot();
  });
});
