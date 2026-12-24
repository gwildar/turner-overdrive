import { testUnit } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { findAnyRule } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { ruleParamValues } from "../utils/rule-params.js";
import { defenceOf } from "../combat/rules/combat-data.js";
import { parseArmyList } from "../army.js";
import { saveCasualties } from "../state.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import { currentGame } from "../state.js";

beforeEach(() => localStorage.clear());

describe("a rule's parameter, by what the rule says it means", () => {
  it("Magic Resistance (X) and Armoured Hide (X) say so", () => {
    expect(findAnyRule("magic resistance")?.param).toBe("mr");
    expect(findAnyRule("armoured hide")?.param).toBe("armouredHide");
  });

  it("reads the number of each rule whose parameter is that", () => {
    const names = ["Magic Resistance (-2)", "Fear", "Armoured Hide (1)"];
    expect(ruleParamValues(names, "mr")).toEqual([-2]);
    expect(ruleParamValues(names, "armouredHide")).toEqual([1]);
    expect(ruleParamValues(["Magic Resistance"], "mr")).toEqual([]);
  });

  it("no code reads Magic Resistance or Armoured Hide by name", () => {
    const resolve = fs
      .readFileSync("src/parsers/resolve.js", "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    // in a string or a regex, not a comment
    expect(resolve).not.toMatch(
      /["'`/][^"'`/\n]*(Magic Resistance|Armoured Hide)/,
    );
  });

  it("an item whose effect gives Magic Resistance has its mr", () => {
    const missing = MAGIC_ITEMS.filter((i) => {
      const m = /^Magic Resistance \((-\d)\)/.exec(i.effect ?? "");
      return m && Number(i.mr) !== Number(m[1]);
    }).map((i) => i.name);
    expect(missing).toEqual([]);
  });
});

describe("defenceOf: a unit's defences, worked out once", () => {
  it("a War Hydra's Ld is its handlers', then its own, as on its card", () => {
    const hydra = testUnit({
      stats: /** @type {any} */ ([
        { Name: "War Hydra", Ld: "6", crewed: true },
        { Name: "Beastmaster Handler", Ld: "8" },
      ]),
    });
    const army = /** @type {any} */ ({ units: [hydra] });
    expect(defenceOf(hydra, [], army, currentGame()).ld).toBe("8/6");
  });

  /** The exiles list, its Paladin with two Obsidian Lodestones */
  function army() {
    const json = structuredClone(/** @type {any} */ (exiles));
    const paladin = json.characters.find(
      (/** @type {any} */ c) => c.name_en === "Paladin",
    );
    paladin.items = [
      {
        selected: [
          {
            name_en: "Obsidian Lodestone*",
            type: "talisman",
            amount: 2,
          },
        ],
      },
    ];
    const a = parseArmyList(json);
    const find = (/** @type {string} */ n) =>
      /** @type {import("../types").Unit} */ (
        a.units.find((u) => u.name === n)
      );
    return { a, paladin: find("Paladin"), knights: find("Pegasus Knight") };
  }

  it("its own: T, W, saves, Ld", () => {
    const { a, knights } = army();
    const d = defenceOf(knights, [], a, currentGame());
    expect(Object.keys(d).sort()).toEqual(
      [
        "as",
        "hasEvasive",
        "ld",
        "mount",
        "mr",
        "regen",
        "t",
        "w",
        "ward",
      ].sort(),
    );
    expect(d.t).toBe(knights.stats?.[0]?.T);
    expect(d.mr).toBeNull();
  });

  it("Magic Resistance: the best of anyone living in it", () => {
    const { a, paladin, knights } = army();
    expect(defenceOf(knights, [paladin], a, currentGame()).mr).toBe("-2");
    saveCasualties(paladin.id, 99);
    expect(defenceOf(knights, [paladin], a, currentGame()).mr).toBeNull();
  });
});
