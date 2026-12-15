import { isDiceMovement } from "./parsers/resolve.js";

/**
 * A random mover's dice (Random Movement): `null` if the unit moves
 * normally. The dice are its Movement characteristic ("3D6", "2D6+1") —
 * its own profiles' or its mount's. Several different dice in one unit
 * (a character on a different random mover): roll each, use the lowest.
 * @param {import("./types").Unit} unit
 * @returns {{ dice: string[] } | null}
 */
export function randomMovement(unit) {
  if (!hasRule(unit, "random movement")) return null;
  const dice = new Set();
  for (const p of unit.stats || [])
    if (isDiceMovement(p.M)) dice.add(String(p.M).replace(/\s+/g, ""));
  if (unit.mount?.mDice) dice.add(unit.mount.mDice);
  // "Random Movement (2D6)" in the list's own rule text
  for (const r of unit.specialRules || []) {
    const m = (r.displayName ?? "").match(/^random movement\s*\(([^)]+)\)/i);
    if (m && isDiceMovement(m[1])) dice.add(m[1].replace(/\s+/g, ""));
  }
  return { dice: [...dice] };
}

/**
 * A unit's Movement in inches for move and charge ranges: its mount's if
 * it has one (a mount's Movement replaces the rider's), else its own M,
 * else the M of a mount line in its profiles (Blood Knights' Nightmares).
 * Null if unknown, or for a mount that moves randomly (see randomMovement).
 * @param {import("./types").Unit} unit
 * @returns {number | null}
 */
export function baseMovement(unit) {
  if (unit.mount) return unit.mount.m;
  const own = unit.stats?.[0]?.M;
  if (own && own !== "-") return Number(own);
  const mountLine = (unit.stats ?? [])
    .slice(1)
    .find((s) => s.M && s.M !== "-" && s.Ld === "-");
  return mountLine ? Number(mountLine.M) : null;
}

// Phase colour maps — full class names so Tailwind can detect them at build time
/** @type {Record<string, string>} */
export const PHASE_BG = {
  "wh-phase-strategy": "bg-wh-phase-strategy",
  "wh-phase-movement": "bg-wh-phase-movement",
  "wh-phase-shooting": "bg-wh-phase-shooting",
  "wh-phase-combat": "bg-wh-phase-combat",
  "wh-phase-scoring": "bg-wh-phase-scoring",
};
/** @type {Record<string, string>} */
export const PHASE_TEXT = {
  "wh-phase-strategy": "text-wh-phase-strategy",
  "wh-phase-movement": "text-wh-phase-movement",
  "wh-phase-shooting": "text-wh-phase-shooting",
  "wh-phase-combat": "text-wh-phase-combat",
  "wh-phase-scoring": "text-wh-phase-scoring",
};

/**
 * @param {string} slug
 * @returns {string}
 */
export function formatSlug(slug) {
  // small words stay lower-case after the first ("Kingdom of Bretonnia")
  const SMALL = new Set(["of", "the", "and", "in", "on", "a", "an", "to"]);
  return slug
    .split("-")
    .map((w, i) =>
      i > 0 && SMALL.has(w.toLowerCase())
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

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
 * @param {import("./types").Unit} unit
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
 * Extract fly movement value from a unit's specialRules or mount data.
 * Returns the numeric fly distance, or null if the unit cannot fly.
 * @param {import("./types").Unit} unit
 * @returns {number | null}
 */
export function extractFlyMovement(unit) {
  if (unit.mount) {
    const flyRuleStr = (unit.mount.rules || [])
      .map((r) => r || "")
      .find((d) => /^fly\s*\(/i.test(d.trim()));
    const flyMatch = flyRuleStr ? flyRuleStr.match(/\((\d+)\)/) : null;
    return flyMatch ? Number(flyMatch[1]) : null;
  }
  const flyRuleStr = (unit.specialRules || [])
    .map((r) => r.displayName || "")
    .find((d) => /^fly\s*\(/i.test(d.trim()));
  const flyMatch = flyRuleStr ? flyRuleStr.match(/\((\d+)\)/) : null;
  return flyMatch ? Number(flyMatch[1]) : null;
}

/**
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Whether a rule comes from a war machine's own shooting weapon (the
 * cannon's Multiple Wounds): it doesn't apply when its crew fight in
 * combat
 * @param {import("./types").Unit} unit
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
 * For filter: keeps the values that are there (not null or undefined), and
 * tells the type checker so, which filter(Boolean) doesn't
 * @template T
 * @param {T} value
 * @returns {value is NonNullable<T>}
 */
export const present = (value) => value != null;

/**
 * Whether a unit has a ranged attack: a shooting weapon, or a mount's breath
 * @param {import("./types").Unit} unit
 */
export function canShoot(unit) {
  return Boolean(unit.shootingWeapons?.length) || unit.mount?.breath != null;
}
