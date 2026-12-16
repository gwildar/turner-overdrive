/**
 * Whether a unit or weapon has a rule, by its id or name as the list writes it
 */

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
 * Whether a weapon has the rule `id` ("breath weapon", "charge turn
 * only"), however its rules are written: "Armour Bane (1, Cold One only)",
 * "Fight In Extra Rank. Charge turn only."
 * @param {{ rules?: string[] } | null | undefined} weapon
 * @param {string} id - lower case
 */
export function weaponHasRule(weapon, id) {
  return (weapon?.rules ?? []).some((rule) =>
    String(rule)
      .replace(/\([^)]*\)/g, "")
      .split(/[.,]/)
      .some((part) => normaliseRuleName(part).toLowerCase() === id),
  );
}

/**
 * A weapon's rules, with those a rule of theirs brings: a Bombardment
 * weapon may fire indirectly (Indirect Fire, Rulebook p. 225)
 * @param {string[]} rules
 * @returns {string[]}
 */
export function withImpliedRules(rules) {
  const weapon = { rules };
  return weaponHasRule(weapon, "bombardment") &&
    !weaponHasRule(weapon, "indirect fire")
    ? [...rules, "Indirect Fire"]
    : rules;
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
  if (normaliseRuleName(rule.displayName ?? "").toLowerCase() === id)
    return true;
  return (rule.aliases ?? []).some((a) => a.toLowerCase() === id);
}

/**
 * Whether a unit has the special rule `id`, its own or its mount's
 * (a character on a Dragon causes Terror).
 * @param {import("../types").Unit} unit
 * @param {string} id - lower case: "terror", "random movement"
 */
export function hasRule(unit, id) {
  return (
    (unit.specialRules ?? []).some((r) => isRule(r, id)) ||
    (unit.mount?.rules ?? []).some(
      (name) => normaliseRuleName(name).toLowerCase() === id,
    )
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
  if (!unit.stats?.[0]?.troopType?.includes("WM")) return false;
  /** @param {string} n */
  const base = (n) =>
    String(n)
      .replace(/\s*\(.*\)$/, "")
      .toLowerCase();
  const target = base(ruleName);
  return (unit.shootingWeapons ?? []).some((w) =>
    (w.rules ?? []).some((r) => base(r) === target),
  );
}

/**
 * Whether a unit has a ranged attack: a shooting weapon, or a mount's breath
 * @param {import("../types").Unit} unit
 */
export function canShoot(unit) {
  return Boolean(unit.shootingWeapons?.length) || unit.mount?.breath != null;
}
