/**
 * Which formation a unit is in (rulebook, Formation Types): one of those
 * its rules allow (Close Order, Open Order, Skirmishers, Lance Formation),
 * chosen at deployment and changed by reforming. A character takes the
 * formation of the unit it joins; alone, a ridden monster's or chariot's
 * rider takes its mount's, and anyone else is a Skirmisher (p.205).
 */
import { findRule } from "../../data/special-rules.js";
import { normaliseRuleName } from "../../utils/rules.js";
import { mountKind } from "../../parsers/mounts.js";
import { isCharacter } from "../../utils/unit-profile.js";

/** Formations in rulebook order: the order the switch lists them */
const FORMATIONS = /** @type {const} */ ([
  "lance",
  "close-order",
  "open-order",
  "skirmish",
]);

/**
 * The order a unit starts in the first it has: one that may skirmish
 * starts as Skirmishers rather than in Open Order
 */
const STARTS_IN = ["lance", "close-order", "skirmish", "open-order"];

/** @type {Record<string, string>} */
export const FORMATION_NAMES = {
  lance: "Lance",
  "close-order": "Close Order",
  "open-order": "Open Order",
  skirmish: "Skirmish",
};

/** @type {Record<string, string>} the rule that allows each formation */
export const FORMATION_RULE = {
  lance: "Lance Formation",
  "close-order": "Close Order",
  "open-order": "Open Order",
  skirmish: "Skirmishers",
};

/** Those rules, for the chips the formation switch replaces */
export const FORMATION_RULES = Object.values(FORMATION_RULE);

/**
 * The formations a model's rules allow, in FORMATIONS order
 * @param {string[]} ruleNames
 * @param {string | null | undefined} version - the unit's rulesVersion
 */
function formationsIn(ruleNames, version) {
  const found = new Set(
    ruleNames
      .map((n) => findRule(normaliseRuleName(n), version)?.formation)
      .filter(Boolean),
  );
  return FORMATIONS.filter((f) => found.has(f));
}

/**
 * The formations a unit may adopt (none for a character: see
 * characterFormation)
 * @param {import("../../types").Unit} unit
 * @returns {string[]}
 */
export function formationsOf(unit) {
  if (isCharacter(unit)) return [];
  return formationsIn(
    (unit.specialRules ?? []).map((r) => r.displayName),
    unit.rulesVersion,
  );
}

/**
 * The formation a unit is in: the one chosen (Formations screen or its
 * card), else the first it may adopt in STARTS_IN order; null if its
 * rules name none
 * @param {import("../../types").Unit} unit
 * @returns {string | null}
 * @param {import("../../state.js").GameState} game
 */
export function formationNow(unit, game) {
  const options = formationsOf(unit);
  const chosen = game.formationModes[unit.id];
  if (options.includes(chosen)) return chosen;
  return STARTS_IN.find((f) => options.includes(f)) ?? null;
}

/**
 * A character on its own: a ridden monster's or chariot's rider takes its
 * mount's formation, anyone else is a Skirmisher
 * @param {import("../../types").Unit} char
 * @returns {string}
 */
export function characterFormation(char) {
  const ridden = ["monster", "howdah", "chariot"].includes(
    mountKind(char.mount) ?? "",
  );
  return (
    (ridden && formationsIn(char.mount?.rules ?? [], char.rulesVersion)[0]) ||
    "skirmish"
  );
}
