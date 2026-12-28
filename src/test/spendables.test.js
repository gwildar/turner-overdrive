/**
 * What an army has left to spend: Channelling dice, single-use items and
 * once-per-game rules
 */
import { beforeEach, describe, expect, it } from "vitest";
import { CORE_RULES } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { armySpendables, leftToSpend } from "../core/rules/spendables.js";
import { openSpendSheet } from "../tools/spend-sheet.js";
import {
  currentGame,
  getScenarioOptions,
  resetGame,
  saveActiveEffects,
  saveRound,
  saveScenarioOptions,
  saveUses,
} from "../state.js";
import { convertArmyFile, importArmy, loadStoredArmy } from "../army.js";
import { renderGameHeader } from "../screens/game-header.js";
import { defined } from "./typed.js";
import warriors from "./fixtures/warriors-of-chaos.bb.json";

const ONCE = /once per (game|battle)|one use each/i;

/** @param {string} name */
const find = (name) =>
  armySpendables(army(), currentGame())
    .flatMap((g) => g.spendables)
    .filter((s) => s.name === name);

const army = () => defined(loadStoredArmy());

/** @param {string} text */
const rowOf = (text) =>
  defined(
    [...document.querySelectorAll("[data-spend-row]")].find((r) =>
      r.textContent.includes(text),
    ),
  );
const tap = (/** @type {string} */ row, sel = "button") =>
  /** @type {HTMLElement} */ (rowOf(row).querySelector(sel)).click();

const header = () =>
  renderGameHeader({
    army: army(),
    round: 1,
    activePhaseIndex: 0,
    isOpponentTurn: false,
  });

describe("what's flagged", () => {
  it("an item or rule is oncePerGame exactly when its text says so", () => {
    const wrongItems = MAGIC_ITEMS.filter(
      (i) => Boolean(i.oncePerGame) !== ONCE.test(i.effect ?? ""),
    ).map((i) => i.name);
    const wrongRules = CORE_RULES.filter((r) => {
      const text = [
        r.description,
        ...r.phases.map((p) => (typeof p === "object" ? p.description : "")),
      ].join(" ");
      return (
        Boolean(r.oncePerGame) !== (ONCE.test(text) || /single use/i.test(text))
      );
    }).map((r) => r.id);
    expect([wrongItems, wrongRules]).toEqual([[], []]);
  });
});

describe("an army's list", () => {
  beforeEach(async () => {
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.clear();
    importArmy(await convertArmyFile(warriors));
    saveRound(2);
  });

  it("counts each of two uses, and gives them back", () => {
    const [favour] = find("Favour of the Gods");
    expect(favour).toMatchObject({ total: 2, used: [] });
    const before = leftToSpend(army(), currentGame()).uses ?? 0;
    openSpendSheet();
    tap("Favour of the Gods");
    expect(rowOf("Favour of the Gods").textContent).toMatch(
      /used in round 2\s*Use \(1 left\)/,
    );
    tap("Favour of the Gods");
    expect(leftToSpend(army(), currentGame()).uses).toBe(before - 2);
    expect(rowOf("Favour of the Gods").querySelector("s")).not.toBeNull();
    tap("Favour of the Gods");
    expect(find("Favour of the Gods")[0].used).toEqual([]);
  });

  it("a use on the Command step counts, and can be taken back", () => {
    const [s] = find("Favour of the Gods");
    saveActiveEffects([
      {
        id: "x",
        source: "ability",
        name: s.name,
        effect: "",
        ownerId: s.unitId,
        unitId: s.unitId,
        until: "turn",
        round: 1,
        opponentTurn: false,
      },
    ]);
    saveUses(s.unitId, s.key, [2]);
    expect(find(s.name)[0].used).toEqual([1, 2]);
    openSpendSheet();
    tap(s.name);
    expect(find(s.name)[0].used).toEqual([]);
    expect(currentGame().activeEffects).toEqual([]);
  });

  it("shows Channelling dice only when the game uses them", () => {
    expect(header()).toContain("&#10022; ");
    openSpendSheet();
    expect(document.body.textContent).not.toContain("Channelling");
    saveScenarioOptions({ ...getScenarioOptions(), winds: "channelling" });
    openSpendSheet();
    tap("before the game", '[data-by="1"]');
    tap("before the game", '[data-by="1"]');
    tap("before the game", '[data-by="-1"]');
    expect(leftToSpend(army(), currentGame()).dice).toBe(1);
    expect(header()).toContain("1 Channelling dice left");
  });

  it("a new game clears it", () => {
    const [s] = find("Favour of the Gods");
    saveUses(s.unitId, s.key, [1]);
    resetGame();
    expect(find(s.name)[0].used).toEqual([]);
  });

  it("Escape closes the sheet", () => {
    openSpendSheet();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.getElementById("spend-sheet")).toBeNull();
  });
});
