/**
 * Weapon data says what it means: `rules` holds rule names only (each one
 * the app knows), `notes` holds the text that isn't a rule
 */
import { describe, it, expect } from "vitest";
import { RANGED_WEAPONS, COMBAT_WEAPONS } from "../data/weapons.js";
import { findRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";
import {
  SUPPLEMENT_VERSIONS,
  SUPPLEMENT_RULES,
} from "../data/supplements/index.js";

/** @typedef {{ rules?: string[], notes?: string[] }} Stated */

/** Rule names the supplements add, lower case */
const supplementRuleNames = new Set(
  SUPPLEMENT_RULES.flatMap((r) => [r.id, r.displayName ?? ""]).map((n) =>
    n.toLowerCase(),
  ),
);

/** @param {string} name */
const known = (name) => {
  const base = normaliseRuleName(name);
  return Boolean(findRule(base)) || supplementRuleNames.has(base.toLowerCase());
};

/** Every supplement layer any version uses, once each */
const layers = [
  ...new Set(
    Object.values(SUPPLEMENT_VERSIONS).flatMap((vs) =>
      vs.flatMap((v) => v.layers),
    ),
  ),
];

/**
 * Each place a weapon states rules: the weapon, its profiles, its
 * per-army versions
 * @param {Record<string, any>} table
 * @returns {[string, Stated][]}
 */
const statedIn = (table) =>
  Object.entries(table).flatMap(([key, w]) => [
    [key, w],
    ...(w.profiles ?? []).map((/** @type {any} */ p) => [
      `${key}/${p.name}`,
      p,
    ]),
    ...Object.entries(w.byArmy ?? {}).map(([army, o]) => [`${key}@${army}`, o]),
  ]);

/** @param {[string, Stated][]} entries */
function checkStated(entries) {
  /** @type {string[]} */
  const problems = [];
  for (const [where, s] of entries) {
    for (const r of s.rules ?? [])
      if (!known(r)) problems.push(`${where}: rule "${r}" is not a known rule`);
    for (const n of s.notes ?? [])
      if (known(n.replace(/\.$/, "")))
        problems.push(`${where}: note "${n}" is a rule name`);
    const rules = s.rules ?? [];
    if (rules.some((r) => normaliseRuleName(r) === "Bombardment"))
      if (!rules.includes("Indirect Fire"))
        problems.push(`${where}: Bombardment without Indirect Fire`);
  }
  return problems;
}

describe("weapon data", () => {
  it("ranged weapons state their rules and notes", () =>
    expect(checkStated(statedIn(RANGED_WEAPONS))).toEqual([]));
  it("combat weapons state their rules and notes", () =>
    expect(checkStated(statedIn(COMBAT_WEAPONS))).toEqual([]));
  it("supplement weapons state their rules and notes", () =>
    expect(
      layers.flatMap((l) =>
        checkStated([
          ...statedIn(l.ranged_weapons ?? {}),
          ...statedIn(l.combat_weapons ?? {}),
        ]),
      ),
    ).toEqual([]));
});
