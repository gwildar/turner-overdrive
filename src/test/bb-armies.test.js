import { defined, findAll } from "./typed.js";
import { FORMATION_RULES } from "../core/rules/formations.js";
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import catalog from "../data/battle-builder-catalog.json";
import { bbToList } from "../parsers/from-battle-builder.js";
import { parseArmyList } from "../army.js";
import { renderGameScreen } from "../screens/game.js";
import { renderOpponentTurnScreen } from "../screens/opponent-turn.js";
import { stepInfo, opponentPhaseInfo } from "../core/rules/step-chips.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveIsOpponentTurn,
  saveRound,
  saveCasualties,
  getPhaseIndex,
} from "../state.js";
import { getAllSubPhases, PHASES } from "../phases.js";
import { findAnyRule } from "../data/special-rules.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { getApp, startGame } from "./helpers.js";
import { currentGame } from "../state.js";

const dir = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "fixtures",
);
/** A Battle Builder list, converted and parsed as the app does */
const loadBB = (name) =>
  parseArmyList(
    bbToList(
      JSON.parse(fs.readFileSync(path.join(dir, `${name}.bb.json`), "utf8")),
      catalog,
    ),
  );
const LISTS = {
  "renegade-crowns": 2200,
  daemons: 1944,
  "daemons-khorne": 1996,
  "daemons-renegade": 2598,
  "tomb-kings": 2000,
  skaven: 2400,
  // a unit's Chaotic Traits cost per model
  "warriors-of-chaos": 2200,
  "beastmen-minotaurs": 2600,
  "beastmen-a": 2000,
  "empire-grand-army": 1984,
  "empire-nuln": 2170,
  "grand-cathay": 1998,
};
const all = getAllSubPhases();

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("Battle Builder lists from many armies", () => {
  it.each(Object.entries(LISTS))("%s imports at %i points", (name, pts) => {
    const army = loadBB(name);
    expect(army.units.reduce((s, u) => s + u.points, 0)).toBe(pts);
  });

  it("a Hatred list stays one rule; a Wizard's level and lore aren't rules", () => {
    const army = loadBB("empire-grand-army");
    const gm = defined(army.units.find((u) => u.name === "Grand Master"));
    const names = gm.specialRules.map((r) => r.displayName);
    expect(names).toContain("Hatred (enemy Wizards, Orcs & Goblins)");
    expect(names.some((n) => /^Orcs & Goblins\)/.test(n))).toBe(false);
    for (const name of Object.keys(LISTS))
      for (const u of loadBB(name).units)
        expect(
          u.specialRules.filter((r) =>
            /^wizard$|^lore of /i.test(r.displayName),
          ),
        ).toEqual([]);
  });

  it("an Empire list's Engineer is the Empire Engineer, not the Dwarf one", () => {
    const engineer = defined(
      loadBB("empire-nuln").units.find((u) =>
        u.id.startsWith("empire-engineer"),
      ),
    );
    expect(engineer.stats[0]).toMatchObject({
      Name: "Empire Engineer",
      T: "3",
      BS: "4",
    });
  });

  it("the Empire rules from these lists are known", () => {
    for (const n of [
      "“Hold the Line!”",
      "Fiery Heart",
      "Order of the Fiery Heart",
      "Big Guns Know No Fear",
      "Veteran Outriders",
    ])
      expect(findAnyRule(n.replace(/[“”]/g, "")), n).toBeTruthy();
    const general = defined(
      loadBB("empire-nuln").units.find(
        (u) => u.name === "General of the Empire",
      ),
    );
    expect(general.specialRules.map((r) => r.id)).toContain("hold the line!");
  });

  it.each([
    ...Object.keys(LISTS),
    "dwarfs",
    "dwarfs-expeditionary",
    "beastmen-minotaurs",
    "beastmen-a",
    "beastmen-b",
    "chaos-dwarfs",
    "chaos-dwarfs-garrison",
  ])(
    "%s: every step shows its rules and items as chips, with no errors",
    (name) => {
      const army = loadBB(name);
      startGame(army);
      saveRound(2);
      const missing = [];
      for (const [i, { subPhase, phase }] of all.entries()) {
        savePhaseIndex(i);
        renderGameScreen(army);
        // a step this army skips forwards to the next: checked there
        if (getPhaseIndex() !== i) continue;
        const keys = new Set(
          findAll(getApp(), "[data-info]").map((b) => b.dataset.info),
        );
        const names = findAll(getApp(), "[data-info]").map((b) =>
          b.textContent.trim(),
        );
        for (const [, chips] of stepInfo(
          army,
          subPhase.id,
          phase.id,
          currentGame(),
        ))
          for (const c of chips)
            if (
              !FORMATION_RULES.includes(c.name.replace(/ \(.*\)$/, "")) &&
              !keys.has(c.key) &&
              !names.some((n) => n.includes(c.name))
            )
              missing.push(`${subPhase.id}: ${c.name}`);
      }
      saveIsOpponentTurn(true);
      PHASES.forEach((phase, i) => {
        savePhaseIndex(i);
        renderOpponentTurnScreen(army);
        const keys = new Set(
          findAll(getApp(), "[data-info]").map((b) => b.dataset.info),
        );
        const names = findAll(getApp(), "[data-info]").map((b) =>
          b.textContent.trim(),
        );
        for (const [, chips] of opponentPhaseInfo(army, phase, currentGame()))
          for (const c of chips)
            if (
              !FORMATION_RULES.includes(c.name.replace(/ \(.*\)$/, "")) &&
              !keys.has(c.key) &&
              !names.some((n) => n.includes(c.name))
            )
              missing.push(`opponent ${phase.id}: ${c.name}`);
      });
      expect(missing).toEqual([]);
    },
  );
});

describe("Dwarfs from Battle Builder", () => {
  const cardChips = (army, unitName, opponent = false) => {
    startGame(army);
    if (opponent) {
      saveIsOpponentTurn(true);
      savePhaseIndex(PHASES.findIndex((p) => p.id === "combat"));
      renderOpponentTurnScreen(army);
    } else {
      savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
      renderGameScreen(army);
    }
    const card = defined(
      findAll(getApp(), "main [data-card]").find((el) =>
        el.textContent.includes(unitName),
      ),
    );
    return findAll(card, "[data-info]").map((b) => b.textContent.trim());
  };

  it("Deathblow is on a Doomseeker's card in both turns' combat", () => {
    expect(cardChips(loadBB("dwarfs"), "Doomseeker")).toContain("Deathblow");
    expect(cardChips(loadBB("dwarfs"), "Doomseeker", true)).toContain(
      "Deathblow",
    );
  });

  it("Function Over Form is on the Cannon's combat card", () => {
    expect(cardChips(loadBB("dwarfs-expeditionary"), "Cannon")).toContain(
      "Function Over Form",
    );
  });

  it('"Dig In!" is a Command ability that lasts until the unit moves', () => {
    const army = loadBB("dwarfs-expeditionary");
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
    renderGameScreen(army);
    const toggle = defined(
      findAll(getApp(), "[data-effect-toggle]").find((b) =>
        defined(b.dataset.effectToggle).includes("Dig In"),
      ),
    );
    expect(toggle).toBeTruthy();
    toggle.click();
    expect(getApp().textContent).toContain("until the unit moves");
  });
});

it("a Renegade unit keeps the options its template moves into a new group", () => {
  // the Bull Centaurs' great weapons and shields (3 × (4 + 3) points)
  const army = loadBB("chaos-dwarfs-garrison");
  const bulls = defined(army.units.find((u) => /bull centaur/i.test(u.name)));
  expect(bulls.points).toBe(195);
});

it("a unit named after its rider keeps its own name: Bloodcrushers of Khorne", () => {
  const names = loadBB("daemons").units.map((u) => u.name);
  expect(names).toContain("Bloodcrushers of Khorne");
  expect(names).not.toContain("Bloodletter");
});

it("a Renegade unit has a profile under the default v1.5 too (the Despot)", () => {
  localStorage.clear();
  const despot = defined(
    loadBB("chaos-dwarfs-garrison").units.find((u) => /despot/i.test(u.name)),
  );
  expect(despot.stats.length).toBeGreaterThan(0);
});

describe("monsters' attacks", () => {
  /** @param {import("../types").Army} army @param {string} name */
  const card = (army, name) => {
    const d = document.createElement("div");
    d.innerHTML = renderCombatWeaponsContext(army);
    return defined(
      findAll(d, "[data-card]").find((c) => c.textContent?.includes(name)),
    ).textContent?.replace(/\s+/g, " ");
  };

  it("a War Hydra: 2 Wicked Claws; Serrated Maws, one per Wound left", () => {
    const army = loadBB("dark-elves-monster-mash");
    const hydra = defined(army.units.find((u) => /hydra/i.test(u.name)));
    expect(card(army, "War Hydra")).toMatch(/A2 WS4 S5 AP-2 Wicked Claws/);
    expect(card(army, "War Hydra")).toMatch(/A5 WS4 S5 - Serrated Maws/);
    saveCasualties(hydra.id, 2);
    expect(card(army, "War Hydra")).toMatch(/A3 WS4 S5 - Serrated Maws/);
    localStorage.clear();
  });

  it("a Merwyrm (no kit in the list): its talons and tail, one tail attack", () => {
    const text = card(loadBB("dark-elves-monster-mash"), "Merwyrm");
    expect(text).toMatch(/Lashing Talons/);
    expect(text).toMatch(/A1 WS6 S8 AP-2 Serpentine Tail/);
  });
});
