/**
 * Rules read the game they are given (a GameState), not the browser: a
 * test, or a "what if", passes its own. With none, they read the saved
 * game (currentGame), as before
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { partial, testUnit } from "./typed.js";
import { casualtiesOf } from "../core/rules/casualties.js";
import { formationNow } from "../core/rules/formations.js";
import { currentGame, saveCasualties, saveRound } from "../state.js";
import { importArmy } from "../army.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import royalClanJson from "./fixtures/royal-clan.owb.json";

/** A game: the saved one, with these fields in place of its own */
const gameWith = (/** @type {Record<string, unknown>} */ over) =>
  /** @type {import("../state.js").GameState} */ (
    Object.defineProperties(
      currentGame(),
      Object.fromEntries(
        Object.entries(over).map(([k, value]) => [k, { value }]),
      ),
    )
  );

const spearmen = () =>
  testUnit({
    id: "u.1",
    name: "Spearmen",
    category: "core",
    strength: 20,
    unitStrength: 20,
    points: 150,
    stats: [{ W: "1", T: "3" }],
  });

beforeEach(() => localStorage.clear());

describe("rules read the game they are given", () => {
  it("the combat cards and Your Units rows, from the game's casualties", () => {
    const army = importArmy(royalClanJson);
    const unit = army.units.find((u) => (u.strength ?? 1) > 5);
    expect(unit).toBeDefined();
    const id = unit?.id ?? "";
    // nothing saved: only the game given has the losses
    const game = gameWith({ casualties: { [id]: 3 } });
    const card = buildCombatEntries(army, game).find((c) => c.unitId === id);
    expect(card?.casualties?.lost).toBe(3);
    const row = buildDefensiveStatsEntries(army, game).find((r) => r.id === id);
    expect(row?.casualties?.lost).toBe(3);
  });

  it("currentGame reads the saved game", () => {
    saveRound(3);
    saveCasualties("u.1", 4);
    expect(currentGame().round).toBe(3);
    expect(currentGame().casualties).toEqual({ "u.1": 4 });
  });

  it("a unit's losses, from the game's casualties", () => {
    saveCasualties("u.1", 2);
    const c = casualtiesOf(
      spearmen(),
      {},
      gameWith({ casualties: { "u.1": 16 } }),
    );
    expect(c.lost).toBe(16);
  });

  it("a unit's formation, from the game's choices", () => {
    expect(
      formationNow(
        {
          ...spearmen(),
          specialRules: [
            partial({ displayName: "Close Order" }),
            partial({ displayName: "Open Order" }),
          ],
        },
        gameWith({ formationModes: { "u.1": "open-order" } }),
      ),
    ).toBe("open-order");
  });
});

/** @param {string} dir @returns {string[]} */
const filesIn = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory())
      return p === path.join("src", "test") ? [] : filesIn(p);
    return /\.js$/.test(e.name) ? [p] : [];
  });

/** What a file imports from state.js, by name */
const stateImports = (/** @type {string} */ file) =>
  [
    ...fs
      .readFileSync(file, "utf8")
      .matchAll(/import\s*\{([^}]*)\}\s*from\s*"[./]*state\.js"/g),
  ].flatMap((m) =>
    m[1]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

describe("rules and parsers read the game only through currentGame", () => {
  it("each imports nothing else from state.js", () => {
    const rules = filesIn("src")
      .map((f) => f.split(path.sep).join("/"))
      .filter((f) => /^src\/(\w+\/rules|parsers)\//.test(f));
    // effects.js is where effects are kept: it saves them as well
    const allowed = (/** @type {string} */ f) =>
      f === "src/core/rules/effects.js"
        ? ["currentGame", "saveActiveEffects"]
        : ["currentGame"];
    const extra = rules.flatMap((f) =>
      stateImports(f)
        .filter((name) => !allowed(f).includes(name))
        .map((name) => `${f}: ${name}`),
    );
    expect(extra).toEqual([]);
  });
});
