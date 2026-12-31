/**
 * An undead army whose General, Hierophant or Master of the Dead is slain:
 * its undead lose Regeneration, and test Leadership each Start of Turn
 */
import fs from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { getApp, startGame } from "../helpers.js";
import { defined } from "../typed.js";
import { convertArmyFile, importArmy, loadStoredArmy } from "../../army.js";
import { regenNow } from "../../core/rules/animus.js";
import { defensiveView } from "../../combat/views/your-units.js";
import { undeadTestsView } from "../../combat/views/undead-tests.js";
import { getAllSubPhases } from "../../phases.js";
import { renderGameScreen } from "../../screens/game.js";
import { stepShown } from "../../steps/views/panels.js";
import { hasRule } from "../../utils/rules.js";
import {
  currentGame,
  getCasualties,
  saveCharacterAssignments,
  saveSupplementVersion,
  savePhaseIndex,
  saveUnitStatus,
} from "../../state.js";

const steps = getAllSubPhases();
const START = steps.findIndex((s) => s.subPhase.id === "start-of-turn");
const army = () => defined(loadStoredArmy());
const load = async (/** @type {string} */ file) => {
  // the draft, not v1.5 (whose rule is the General's)
  saveSupplementVersion("vc-renegade", "v1.5.3.1");
  const json = JSON.parse(
    fs.readFileSync(`src/test/fixtures/${file}.json`, "utf8"),
  );
  importArmy(await convertArmyFile(json));
  startGame(army());
  saveCharacterAssignments({});
};
const slay = (/** @type {string} */ id, on = true) =>
  saveUnitStatus(id, "destroyed", on);
/** Who animates the army, by name */
const animators = () =>
  army().units.filter((u) => u.specialRules.some((r) => r.animates));
const shown = () => stepShown(army(), steps[START].subPhase);

beforeEach(() => localStorage.clear());

describe("who animates the army", () => {
  it.each([
    ["vampire-counts.owb", (u) => u.isGeneral],
    ["tomb-kings.bb", (u) => /Priest/.test(u.name)],
    ["nehekharan-royal-hosts.owb", (u) => /Settra/.test(u.name)],
    ["barrow-kingdoms.owb", (u) => /Mortuary Priest/.test(u.name)],
  ])("%s: one model", async (file, is) => {
    await load(file);
    expect(animators()).toHaveLength(1);
    expect(is(animators()[0])).toBe(true);
  });

  it("the Vampire Counts draft: its highest-level Wizards", async () => {
    await load("vc-renegade.owb");
    const top = Math.max(...army().units.map((u) => u.wizardLevel ?? 0));
    expect(animators().length).toBeGreaterThan(0);
    for (const u of animators()) {
      expect(u.wizardLevel).toBe(top);
      expect(hasRule(u, "master of the dead")).toBe(true);
    }
  });

  it("no one, in a living army", async () => {
    await load("bretonnia.owb");
    expect(animators()).toEqual([]);
  });
});

describe.each([["vampire-counts.owb"], ["tomb-kings.bb"], ["vc-renegade.owb"]])(
  "%s: once they're slain",
  (file) => {
    beforeEach(() => load(file));

    it("Start of Turn shows, with a test for each undead unit not exempt", () => {
      expect(shown()).toBe(false);
      expect(undeadTestsView(army())).toBeNull();
      for (const u of animators()) slay(u.id);
      expect(shown()).toBe(true);
      const due = army().units.filter(
        (u) =>
          (hasRule(u, "necromantic undead") ||
            hasRule(u, "nehekharan undead")) &&
          !hasRule(u, "dark vitality") &&
          !u.specialRules.some((r) => r.animates),
      );
      expect(due.length).toBeGreaterThan(0);
      const rows = defined(undeadTestsView(army())).rows;
      expect(rows.map((r) => r.unitId).sort()).toEqual(
        due.map((u) => u.id).sort(),
      );
      for (const u of animators()) slay(u.id, false);
      expect(shown()).toBe(false);
    });

    it("its units' Regeneration goes, but not that of Dark Vitality", () => {
      const regen = () =>
        new Map(
          defined(defensiveView(army())).rows.map((r) => [
            r.unitId,
            r.lines.some((l) => l.text.includes("Regen:")),
          ]),
        );
      const before = regen();
      const slain = animators().map((u) => u.id);
      slain.forEach((id) => slay(id));
      const after = regen();
      for (const u of army().units) {
        if (slain.includes(u.id) || !before.get(u.id)) continue;
        expect(after.get(u.id), u.name).toBe(hasRule(u, "dark vitality"));
      }
    });
  },
);

it("a card doesn't list a Regeneration that's lost", async () => {
  await load("vampire-counts.owb");
  const listed = () => {
    savePhaseIndex(steps.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army());
    const zombies = defined(army().units.find((u) => /Zombie/.test(u.name)));
    return defined(
      getApp().querySelector(`[data-row="${zombies.id}"]`)?.parentElement,
    );
  };
  const zombie = () => {
    const at = listed().textContent.indexOf("Zombies");
    const text = listed().textContent.slice(at);
    return text.slice(0, text.indexOf("The Newly Dead"));
  };
  expect(zombie()).toContain("Regeneration (6+)");
  slay(animators()[0].id);
  expect(zombie()).toContain("Necromantic Undead");
  expect(zombie()).not.toContain("Regeneration");
});

it("records the Wounds a unit loses, on the panel", async () => {
  await load("vampire-counts.owb");
  slay(animators()[0].id);
  savePhaseIndex(START);
  renderGameScreen(army());
  const { unitId } = defined(undeadTestsView(army())).rows[0];
  const minus = /** @type {HTMLButtonElement} */ (
    defined(
      getApp().querySelector(
        `[data-casualty-unit="${unitId}"][data-delta="1"]`,
      ),
    )
  );
  minus.click();
  expect(getCasualties()[unitId]).toBe(1);
});

it("two Wizards tie, and the list marks neither: the panel once one is slain, Regeneration lost once both are", async () => {
  const json = JSON.parse(
    fs.readFileSync("src/test/fixtures/tomb-kings.bb.json", "utf8"),
  );
  const { units } = json.list ?? json;
  const priest = units.find((/** @type {any} */ u) =>
    u.unitEntryId.endsWith("/mortuary-priest"),
  );
  priest.selectedOptions = priest.selectedOptions.filter(
    (/** @type {any} */ o) => o.optionId !== "hierophant",
  );
  units.push({ ...structuredClone(priest), id: "second-priest" });
  importArmy(await convertArmyFile(json));
  startGame(army());
  saveCharacterAssignments({});

  const [one, two, ...others] = animators();
  expect(others).toEqual([]);
  const undead = defined(
    army().units.find((u) => u.regen && u !== one && !u.isCaster),
  );
  const regen = () => regenNow(undead, army(), currentGame());
  slay(one.id);
  expect(shown()).toBe(true);
  expect(defined(undeadTestsView(army())).intro).toContain(
    "if they were the one",
  );
  expect(regen()).toBe(undead.regen);
  slay(two.id);
  expect(defined(undeadTestsView(army())).intro).not.toContain(
    "if they were the one",
  );
  expect(regen()).toBeNull();
});
