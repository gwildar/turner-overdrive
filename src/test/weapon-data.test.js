/**
 * Weapon data says what it means: `rules` holds rule names only (each one
 * the app knows), `notes` holds the text that isn't a rule
 */
import { describe, it, expect } from "vitest";
import { RANGED_WEAPONS, COMBAT_WEAPONS } from "../data/weapons.js";
import { findAnyRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";
import {
  SUPPLEMENT_VERSIONS,
  SUPPLEMENT_RULES,
} from "../data/supplements/index.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";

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
  return (
    Boolean(findAnyRule(base)) || supplementRuleNames.has(base.toLowerCase())
  );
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

/**
 * Magic weapons (not runes, which are Task 5's) and where each states
 * rules: the item if it has a combat profile, each profile, its shot
 * @returns {[string, Stated & { missing?: boolean }][]}
 */
const magicWeaponsStated = () =>
  MAGIC_ITEMS.filter(
    (i) =>
      i.type === "weapon" &&
      !i.rune &&
      (i.s || i.profiles || i.ranged || i.phases?.includes("shooting")),
  ).flatMap((i) => [
    ...(i.s || i.profiles || !i.ranged
      ? [/** @type {[string, any]} */ ([i.name, i])]
      : []),
    ...(i.profiles ?? []).map(
      (/** @type {any} */ p) =>
        /** @type {[string, any]} */ ([`${i.name}/${p.name}`, p]),
    ),
    ...(i.ranged
      ? [/** @type {[string, any]} */ ([`${i.name} (shot)`, i.ranged])]
      : []),
  ]);

/** @param {string} n */
const optionA = (n) => /^S[+\d]|^AP /.test(n) || / only\.$/.test(n);

describe("weapon data", () => {
  it("ranged weapons state their rules and notes", () =>
    expect(checkStated(statedIn(RANGED_WEAPONS))).toEqual([]));
  it("ranged weapon notes are short enough to show in full on the army list", () => {
    const long = Object.values(RANGED_WEAPONS)
      .flatMap((w) => /** @type {Stated} */ (w).notes ?? [])
      .filter((n) => n.length > 100);
    expect(long).toEqual([]);
  });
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
  it("magic weapons state their rules and notes", () => {
    const stated = magicWeaponsStated();
    expect(
      stated.filter(([, s]) => !Array.isArray(s.rules)).map(([w]) => w),
    ).toEqual([]);
    expect(checkStated(stated)).toEqual([]);
    expect(
      stated.flatMap(([w, s]) =>
        (s.notes ?? []).filter(optionA).map((n) => `${w}: ${n}`),
      ),
    ).toEqual([]);
  });
  it("every magic weapon states its rules, one with no profile too", () =>
    expect(
      MAGIC_ITEMS.filter(
        (i) =>
          i.type === "weapon" &&
          !i.rune &&
          !i.ranged &&
          !Array.isArray(i.rules),
      ).map((i) => i.name),
    ).toEqual([]));
});
