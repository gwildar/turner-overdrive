import { getCharacterAssignments } from "../state.js";
import { casualtiesOf } from "../context/casualties.js";
import { findRule } from "../data/special-rules.js";
import { TROOP_TYPE_JOINING_RULES } from "../data/troop-types.js";
import { hasRule, normaliseRuleName } from "../helpers.js";
import { troopTypeOf } from "./ranks.js";

/** Army list categories that hold characters */
export const CHARACTER_CATEGORIES = new Set(["characters", "lords", "heroes"]);

/** @param {import("../types").Unit} unit */
export function isCharacter(unit) {
  return CHARACTER_CATEGORIES.has(unit.category);
}

/**
 * Which characters have joined which units (chosen on the Unit Assignment
 * screen).
 *
 *   const { isJoined, joinedTo } = joinedCharacters(army);
 *   if (isJoined(unit.id)) continue;       // shown with their unit instead
 *   for (const char of joinedTo(unit.id))  // characters with this unit
 *
 * @param {import("../types").Army} army
 * @param {{ keepDestroyed?: boolean }} [opts] - keepDestroyed: the
 *   assignments as saved (the Formations screen), dead units and all
 */
export function joinedCharacters(army, { keepDestroyed = false } = {}) {
  const unitById = new Map(army.units.map((u) => [u.id, u]));
  const joinedIds = new Set();
  /** @type {Map<string, import("../types").Unit[]>} */
  const byHost = new Map();
  for (const [charId, hostId] of Object.entries(getCharacterAssignments())) {
    if (!hostId) continue;
    // a unit with no models left: its characters go on alone (the
    // assignment stays, so undoing the losses joins them again)
    if (!keepDestroyed && unitById.has(hostId)) {
      const host = /** @type {import("../types").Unit} */ (
        unitById.get(hostId)
      );
      if (casualtiesOf(host).destroyed) continue;
    }
    joinedIds.add(charId);
    const char = unitById.get(charId);
    if (!char) continue;
    byHost.set(hostId, [...(byHost.get(hostId) ?? []), char]);
  }
  return {
    /** @param {string} unitId */
    isJoined: (unitId) => joinedIds.has(unitId),
    /** @param {string} hostId @returns {import("../types").Unit[]} */
    joinedTo: (hostId) => byHost.get(hostId) ?? [],
  };
}

/** A model's troop type: a mounted character takes its mount's */
const modelTroopType = (u) => u.mount?.troopType ?? troopTypeOf(u);

/**
 * The rules a model has that limit joining: its own, and its troop type's
 * (Lumbering, Clumsy, Churning Wheels)
 * @param {import("../types").Unit} u
 * @returns {import("../types").SpecialRule[]}
 */
function joiningRulesOf(u) {
  const own = [
    ...(u.specialRules ?? []).map(
      (r) =>
        findRule(r.id ?? "") ??
        findRule(normaliseRuleName(r.displayName ?? "")) ??
        r,
    ),
    ...(u.mount?.rules ?? []).map((name) => findRule(normaliseRuleName(name))),
  ];
  const troop = findRule(TROOP_TYPE_JOINING_RULES[modelTroopType(u)] ?? "");
  const rules = [...own, troop].filter((r) => r?.joining);
  return [...new Map(rules.map((r) => [r.id, r])).values()];
}

/**
 * Why a character can't join a unit (rulebook, Characters & Units and the
 * rules each names): rule names, none if it may. A rule both have is no
 * bar (Loner with Loner); one only the other side has may be (Fly).
 * @param {import("../types").Unit} char
 * @param {import("../types").Unit} unit
 * @returns {string[]}
 */
export function joinBlockers(char, unit) {
  const charRules = joiningRulesOf(char);
  const unitRules = joiningRulesOf(unit);
  const has = (rules, id) => rules.some((r) => r.id === id);
  const reasons = [
    ...charRules
      .filter(
        (r) =>
          r.joining === "none" ||
          ((r.joining === "both" || r.joining === "character") &&
            !has(unitRules, r.id)),
      )
      .map((r) => r.displayName),
    ...unitRules
      .filter(
        (r) =>
          r.joining === "none" ||
          ((r.joining === "both" || r.joining === "unit") &&
            !has(charRules, r.id)),
      )
      .map((r) => r.displayName),
  ];
  // Skirmishers: only a character of the same troop type (rulebook p.185)
  const skirmishOnly =
    hasRule(unit, "skirmishers") &&
    !hasRule(unit, "close order") &&
    !hasRule(unit, "open order");
  if (skirmishOnly && modelTroopType(char) !== modelTroopType(unit))
    reasons.push("Skirmishers of another troop type");
  return [...new Set(reasons)];
}
