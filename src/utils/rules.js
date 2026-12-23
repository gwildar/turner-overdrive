/**
 * Whether a unit or weapon has a rule, by its id or name as the list writes it
 */
import { findAnyRule } from "../data/special-rules.js";
import { isWarMachine } from "./unit-profile.js";

/**
 * @param {string} name
 * @returns {string}
 */
export function normaliseRuleName(name) {
  // Strip parenthetical parameters: "Armour Bane (2)" → "Armour Bane",
  // and an army list's footnote mark: "*Giant Attacks" → "Giant Attacks"
  return name
    .replace(/\s*\(.*?\)\s*$/, "")
    .replace(/^\*+|\*+$/g, "")
    .trim();
}

/**
 * A rule's name as names are compared: "Armour Bane (2)" → "armour bane"
 * @param {string | null | undefined} name
 */
export const ruleKey = (name) => normaliseRuleName(name ?? "").toLowerCase();

/**
 * A rule's name as shown: with the profiles that have it, when not all the
 * unit's do ("Verminous Valour (Master Moulder only)")
 * @param {{ displayName: string, profiles?: string[] }} rule
 */
export function ruleLabel(rule) {
  return rule.profiles
    ? `${rule.displayName} (${rule.profiles.join(" & ")} only)`
    : rule.displayName;
}

/**
 * Whether a weapon has the rule `id` ("breath weapon", "armour bane"):
 * its `rules` are rule names, "Armour Bane (1)" included
 * @param {{ rules?: string[] } | null | undefined} weapon
 * @param {string} id - the rule's id
 */
export function hasWeaponRule(weapon, id) {
  return (weapon?.rules ?? []).some(
    (r) => findAnyRule(normaliseRuleName(r))?.id === id,
  );
}

/**
 * Whether a resolved special rule is the rule `id` ("terror", "random
 * movement"): by its id, its aliases, or its name without a parameter
 * ("Stomp Attacks (D3)" is "stomp attacks").
 * @param {{ id?: string | null, displayName?: string, aliases?: string[] }} rule
 * @param {string} id - lower case
 */
export function isRule(rule, id) {
  if (!rule) return false;
  if (rule.id === id) return true;
  if (ruleKey(rule.displayName) === id) return true;
  return (rule.aliases ?? []).some((a) => a.toLowerCase() === id);
}

/**
 * Whether a unit has the special rule `id`, its own or its mount's
 * (a character on a Dragon causes Terror).
 * @param {Pick<import("../types").Unit, "specialRules" | "mount">} unit
 * @param {string} id - lower case: "terror", "random movement"
 */
export function hasRule(unit, id) {
  return (
    (unit.specialRules ?? []).some((r) => isRule(r, id)) ||
    (unit.mount?.rules ?? []).some((name) => ruleKey(name) === id)
  );
}

/**
 * Whether a rule comes from a war machine's own shooting weapon (the
 * cannon's Multiple Wounds): it doesn't apply when its crew fight in
 * combat
 * @param {import("../types").Unit} unit
 * @param {string} ruleName
 */
export function isMachineWeaponRule(unit, ruleName) {
  if (!isWarMachine(unit)) return false;
  const target = ruleKey(ruleName);
  return (unit.shootingWeapons ?? []).some((w) =>
    (w.rules ?? []).some((r) => ruleKey(r) === target),
  );
}

/**
 * Whether a unit has a ranged attack: a shooting weapon, or a mount's breath
 * @param {import("../types").Unit} unit
 */
export function canShoot(unit) {
  return Boolean(unit.shootingWeapons?.length) || unit.mount?.breath != null;
}
