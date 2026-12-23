/**
 * A unit's charge: the rules that change its charge roll, and whether it
 * ignores Fear
 */
import { hasRuleWith } from "../../core/rules/characters.js";
import { findRule } from "../../data/special-rules.js";
import { ruleKey } from "../../utils/rules.js";

/**
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Mount | null} mountData
 * @returns {import("../../types").ChargeMod[]}
 */
export function detectChargeMods(unit, mountData) {
  const chargeModOf = (/** @type {string} */ name) =>
    findRule(name, unit.rulesVersion)?.chargeMod;
  const mods = [];
  const seen = new Set();

  // From special rules (resolved array of objects)
  for (const rule of unit.specialRules || []) {
    const norm = ruleKey(rule.displayName);
    const mod = chargeModOf(rule.id ?? "") ?? chargeModOf(norm);
    if (mod && !seen.has(mod.tag)) {
      seen.add(mod.tag);
      mods.push({ ...mod, source: rule.displayName });
    }
  }

  // From mount
  if (mountData?.rules.includes("Swiftstride")) {
    const mod = chargeModOf("swiftstride");
    if (mod && !seen.has(mod.tag)) {
      seen.add(mod.tag);
      mods.push({ ...mod, source: "Swiftstride" });
    }
  }

  // From magic items (already resolved objects; includes banner chargeMods)
  for (const item of unit.magicItems || []) {
    if (item.chargeMod && !seen.has(item.chargeMod.tag)) {
      seen.add(item.chargeMod.tag);
      mods.push({ ...item.chargeMod, source: item.name });
    }
  }

  mods.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  return mods;
}

/**
 * Rules that matter when charging but don't change its range: Terror (its
 * own or its mount's) and Impetuous (its own, or from an item it or a
 * joined character carries: the Virtue of the Impetuous Knight…)
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined
 * @returns {import("../../types").ChargeMod[]}
 */
export function chargeFlags(unit, joined) {
  // a unit that includes one or more Impetuous models (items grant it)
  const models = [unit, ...joined];
  const impetuous = models.some((m) => hasRuleWith(m, "impetuous"));
  const ldMod = Math.min(...models.map((m) => m.impetuousLdMod ?? 0));
  /** @type {import("../../types").ChargeMod[]} */
  const flags = [];
  if (hasRuleWith(unit, "causesTerror"))
    flags.push({
      range: 0,
      tag: "Terror",
      color: "red",
      order: 20,
      source: "Terror",
    });
  if (impetuous)
    flags.push({
      range: 0,
      tag: ldMod ? `Impetuous (${ldMod} Ld)` : "Impetuous",
      color: "amber",
      order: 21,
      source: "Impetuous",
    });
  return flags;
}

/**
 * Why a unit doesn't take a Fear test before charging a Fear-causing
 * enemy, or null if it does: models that cause Fear (or Terror, which
 * causes Fear) are immune to it, and a unit that is Immune to Psychology
 * passes it. A joined character's Fear doesn't make their unit immune.
 * @param {import("../../types").Unit} u
 * @returns {string | null}
 */
export function fearImmunity(u) {
  if (hasRuleWith(u, "immuneToPsychology")) return "Immune to Psychology";
  if (hasRuleWith(u, "causesTerror")) return "causes Terror";
  if (hasRuleWith(u, "causesFear")) return "causes Fear";
  return null;
}
