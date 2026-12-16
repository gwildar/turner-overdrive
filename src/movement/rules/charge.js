/**
 * A unit's charge: the rules that change its charge roll, and whether it
 * ignores Fear
 */
import { hasRuleWith } from "../../core/rules/characters.js";
import { SPECIAL_RULES } from "../../data/special-rules.js";
import { normaliseRuleName } from "../../utils/rules.js";

// Build lookup: normalised rule name → chargeMod object
const CHARGE_MOD_RULES = new Map();
for (const rule of SPECIAL_RULES) {
  if (rule.chargeMod) {
    CHARGE_MOD_RULES.set(rule.id, rule.chargeMod);
    if (rule.aliases) {
      for (const a of rule.aliases)
        CHARGE_MOD_RULES.set(a.toLowerCase(), rule.chargeMod);
    }
  }
}

/**
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Mount | null} mountData
 * @returns {import("../../types").ChargeMod[]}
 */
export function detectChargeMods(unit, mountData) {
  const mods = [];
  const seen = new Set();

  // From special rules (resolved array of objects)
  for (const rule of unit.specialRules || []) {
    const norm = normaliseRuleName(rule.displayName || "").toLowerCase();
    const mod = CHARGE_MOD_RULES.get(rule.id) ?? CHARGE_MOD_RULES.get(norm);
    if (mod && !seen.has(mod.tag)) {
      seen.add(mod.tag);
      mods.push({ ...mod, source: rule.displayName });
    }
  }

  // From mount
  if (mountData?.rules.includes("Swiftstride")) {
    const mod = CHARGE_MOD_RULES.get("swiftstride");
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
  const impetuous = [unit, ...joined].some((m) => hasRuleWith(m, "impetuous"));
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
      tag: "Impetuous",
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
