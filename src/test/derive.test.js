/**
 * What follows from a unit's profile, weapons and rules is worked out in
 * one place (parsers/derive.js), after anything changes them: its
 * composition, a Chaos Reward, a weapon's roll
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { importArmy } from "../army.js";
import { derive } from "../parsers/derive.js";
import { resolveSpecialRules, getRuleset } from "../parsers/resolve.js";
import { computeStomp } from "../parsers/mounts.js";
import { computeArmourSave } from "../parsers/defences.js";
import { computePoisonedAttacks } from "../parsers/weapons.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { supplementVersions } from "../data/supplements/index.js";
import { findAnyRule, SPECIAL_RULES } from "../data/special-rules.js";
import { COMBAT_WEAPONS } from "../data/weapons.js";
import { defined } from "./typed.js";
import menAtArms from "./fixtures/bretonnia-men-at-arms.owb.json";

/** A unit with no items, given these rules instead of its own @param {string} rules */
function unitWith(rules) {
  localStorage.clear();
  const army = importArmy(/** @type {any} */ (menAtArms));
  const unit = defined(
    army.units.find((u) => u.id.startsWith("knights-of-the-realm")),
  );
  unit.specialRules = resolveSpecialRules(rules);
  derive(unit);
  return unit;
}

describe("derive", () => {
  it("gives what a unit's rules give it", () => {
    const unit = unitWith(
      "Regeneration (5+), Magic Resistance (-2), Impact Hits (D3), Warriors of Faith",
    );
    expect(unit).toMatchObject({
      regen: "5+",
      magicResistance: "-2",
      impactHits: "D3",
      ward: "5+",
    });
  });

  it("takes them away with the rules", () => {
    const unit = unitWith("Regeneration (5+), Impact Hits (D3)");
    unit.specialRules = [];
    derive(unit);
    expect(unit).toMatchObject({
      regen: null,
      magicResistance: null,
      impactHits: null,
      ward: null,
    });
  });

  it("changes nothing when nothing changed", () => {
    const unit = unitWith("Regeneration (5+), Impact Hits (D3)");
    const before = structuredClone(unit);
    derive(unit);
    expect(unit).toEqual(before);
  });
});

/**
 * Every rule given to a unit after its list is read, with its data
 * @returns {{ name: string, rule: import("../types").ResolvedRule }[]}
 */
function rulesGivenLater() {
  const given = new Set(
    [
      ...SPECIAL_RULES.flatMap((r) => r.phases ?? [])
        .flatMap((p) => (typeof p === "object" && p.table?.rows) || [])
        .flatMap((row) => /** @type {any} */ (row).reward?.rules ?? []),
      ...Object.values(COMBAT_WEAPONS)
        .flatMap((w) => /** @type {any} */ (w).rollTable ?? [])
        .flatMap((row) => [
          ...(row.bearerRules ?? []),
          ...(row.wizard?.bearerRules ?? []),
        ]),
    ].map((name) => /** @type {const} */ ([name, getRuleset("", null)])),
  );
  for (const [composition, { rules = [] }] of Object.entries(ARMY_COMPOSITIONS))
    for (const version of [null, ...supplementVersions(composition)]) {
      const ruleset = getRuleset(composition, version?.id ?? null);
      for (const { rule, optional } of [...rules, ...ruleset.rules])
        if (rule && !optional) given.add([rule, ruleset]);
    }
  return [...given].flatMap(([name, ruleset]) =>
    resolveSpecialRules(name, ruleset).map((rule) => ({ name, rule })),
  );
}

describe("a rule given after the list is read", () => {
  it("changes nothing that's worked out only from the list", () => {
    const later = rulesGivenLater();
    expect(later.length).toBeGreaterThan(20);
    const stats = [/** @type {any} */ ({ Name: "Model", AS: "5" })];
    const kit = { equipment: [], armour: [], magicItems: [] };
    const missed = later
      .filter(({ rule }) => {
        const data = { ...findAnyRule(rule.id ?? ""), ...rule };
        return (
          computeArmourSave(kit, null, [rule], stats) !== "5+" ||
          computePoisonedAttacks([rule]) ||
          computeStomp(null, [rule]) ||
          data.statMods ||
          data.statSets ||
          data.weaponRules ||
          data.weaponRulesRemoved ||
          data.grantsRules ||
          data.grantsRulesTo
        );
      })
      .map(({ name }) => name);
    expect(missed).toEqual([]);
  });
});

it("only derive.js of the parsers works out what follows from a unit's rules", () => {
  const files = /** @type {string[]} */ (
    fs.readdirSync("src/parsers", { recursive: true })
  ).filter((f) => f.endsWith(".js"));
  const users = files.filter((f) =>
    /\b(computeWard|computeRegen|computeMR|computeUnitStrength)\(/.test(
      fs
        .readFileSync(`src/parsers/${f}`, "utf8")
        .replace(/export function \w+\(/g, ""),
    ),
  );
  expect(users).toEqual(["derive.js"]);
});
