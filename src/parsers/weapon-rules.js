/**
 * A weapon's rules, parsed once: each known rule with its parameter
 * ("Armour Bane (1)"), and the rest of its string as one note
 */
import { findRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";

/** @typedef {import("../types").WeaponRule} WeaponRule */

/** A full stop or comma, then space, outside brackets */
const SPLIT = /[.,]\s+(?![^()]*\))/g;

/** @param {string} s */
const clean = (s) => s.trim().replace(/\.$/, "");

/**
 * @param {string[]} rules
 * @returns {WeaponRule[]}
 */
export function parseWeaponRules(rules) {
  /** @type {WeaponRule[]} */
  const parsed = [];
  for (const s of rules) {
    const starts = [
      0,
      ...[...s.matchAll(SPLIT)].map((m) => m.index + m[0].length),
    ];
    for (const [i, start] of starts.entries()) {
      const text = clean(s.slice(start, starts[i + 1] ?? s.length));
      if (!text) continue;
      const known = findRule(normaliseRuleName(text));
      if (!known) {
        parsed.push({ text: clean(s.slice(start)), id: null, param: null });
        break;
      }
      const param = text.match(/\(([^)]*)\)$/)?.[1] ?? null;
      parsed.push({ text, id: known.id, param });
    }
  }
  if (
    parsed.some((r) => r.id === "bombardment") &&
    !parsed.some((r) => r.id === "indirect fire")
  )
    parsed.push({ text: "Indirect Fire", id: "indirect fire", param: null });
  return parsed;
}

/**
 * The weapon, with its rules parsed (once)
 * @template {{ rules?: string[] }} W
 * @param {W} w
 * @returns {W & { parsedRules: WeaponRule[] }}
 */
export function withParsedRules(w) {
  if ("parsedRules" in w) return /** @type {any} */ (w);
  return { ...w, parsedRules: parseWeaponRules(w.rules ?? []) };
}
