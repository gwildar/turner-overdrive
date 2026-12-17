import { formationsOf } from "./formations.js";
import { currentGame } from "../../state.js";
import { casualtiesOf } from "./casualties.js";
import { findRule } from "../../data/special-rules.js";
import { troopTypeEntry } from "../../data/troop-types.js";
import { normaliseRuleName } from "../../utils/rules.js";
import { present } from "../../utils/present.js";
import { troopTypeOf } from "./ranks.js";

/** Army list categories that hold characters */
const CHARACTER_CATEGORIES = new Set(["characters", "lords", "heroes"]);

/** @param {import("../../types").Unit} unit */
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
 * @param {import("../../types").Army} army
 * @param {{ keepDestroyed?: boolean }} [opts] - keepDestroyed: the
 *   assignments as saved (the Formations screen), dead units and all
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function joinedCharacters(
  army,
  { keepDestroyed = false } = {},
  game = currentGame(),
) {
  const unitById = new Map(army.units.map((u) => [u.id, u]));
  const joinedIds = new Set();
  /** @type {Map<string, import("../../types").Unit[]>} */
  const byHost = new Map();
  for (const [charId, hostId] of Object.entries(game.characterAssignments)) {
    if (!hostId) continue;
    // a unit with no models left: its characters go on alone (the
    // assignment stays, so undoing the losses joins them again)
    if (!keepDestroyed && unitById.has(hostId)) {
      const host = /** @type {import("../../types").Unit} */ (
        unitById.get(hostId)
      );
      if (casualtiesOf(host, {}, game).destroyed) continue;
    }
    joinedIds.add(charId);
    const char = unitById.get(charId);
    if (!char) continue;
    byHost.set(hostId, [...(byHost.get(hostId) ?? []), char]);
  }
  return {
    /** @param {string} unitId */
    isJoined: (unitId) => joinedIds.has(unitId),
    /** @param {string} hostId @returns {import("../../types").Unit[]} */
    joinedTo: (hostId) => byHost.get(hostId) ?? [],
  };
}

/**
 * A model's troop type: a mounted character takes its mount's
 * @param {import("../../types").Unit} u
 */
const modelTroopType = (u) => u.mount?.troopType ?? troopTypeOf(u);

/**
 * A model's rules with their data: its own and its mount's, without any
 * another of them replaces (a Grail Vow replaces the Knight's Vow, a Mark
 * of Nurgle the Mark of Chaos Undivided), and its troop type's (Lumbering,
 * Clumsy, Churning Wheels)
 * @param {import("../../types").Unit} u
 * @returns {import("../../types").ResolvedRule[]}
 */
export function rulesOf(u) {
  const all = [
    ...(u.specialRules ?? []).map(
      (r) =>
        findRule(r.id ?? "") ??
        findRule(normaliseRuleName(r.displayName ?? "")) ??
        r,
    ),
    ...(u.mount?.rules ?? []).map((name) => findRule(normaliseRuleName(name))),
    findRule(troopTypeEntry(modelTroopType(u))?.joiningRule ?? ""),
  ].filter(present);
  const replaced = new Set(all.flatMap((r) => r.joinRules?.replaces ?? []));
  const kept = all.filter((r) => !(r.id && replaced.has(r.id)));
  return [...new Map(kept.map((r) => [r.id ?? r.displayName, r])).values()];
}

/**
 * Whether any of a unit's rules has `field` set: what a rule does, read
 * from its data ("causesFear"), not its name
 * @param {import("../../types").Unit} u
 * @param {keyof import("../../data/types").SpecialRule} field
 */
export function hasRuleWith(u, field) {
  return rulesOf(u).some((r) => Boolean(r[field]));
}

/**
 * Whether any character could ever join this unit: not a Lumbering one
 * (a War Hydra, a monster, a heavy chariot)
 * @param {import("../../types").Unit} unit
 */
export function canBeJoined(unit) {
  return !rulesOf(unit).some((r) => r.joining === "none");
}

/**
 * Whether a model is what a joining rule names: a rule it has, a magic
 * item it carries (an Elven Honour), "general", or its unit ("slayers")
 * @param {import("../../types").Unit} u
 * @param {import("../../types").ResolvedRule[]} rules - rulesOf(u)
 * @param {string} token
 */
function isNamed(u, rules, token) {
  // a list's Renegade id is the same unit ("clanrats-renegade")
  const key = u.id.split(".")[0].replace(/-renegade$/, "");
  return (
    rules.some((r) => r.id === token) ||
    (u.magicItems ?? []).some((i) => i.name.toLowerCase() === token) ||
    (token === "general" && Boolean(u.isGeneral)) ||
    key === token ||
    key === `${token}s` ||
    key.replace(/s$/, "") === token
  );
}

/** @param {import("../../types").ResolvedRule[]} rules @param {string | null} id */
const has = (rules, id) => rules.some((r) => r.id === id);

/** A rule's name, or an item's (rules and items both block joining) */
const name = (/** @type {{ displayName?: string, name?: string }} */ r) =>
  r.displayName ?? r.name ?? "";

/**
 * The rulebook's pairs: Loner with Loner, Fly with Fly…, a rule that never
 * joins; the names of those that block
 * @param {import("../../types").ResolvedRule[]} charRules
 * @param {import("../../types").ResolvedRule[]} unitRules
 */
function rulebookPairs(charRules, unitRules) {
  /**
   * @param {import("../../types").ResolvedRule[]} own
   * @param {import("../../types").ResolvedRule[]} other
   * @param {string} side - "character" or "unit"
   */
  const unmatched = (own, other, side) =>
    own
      .filter(
        (r) =>
          r.joining === "none" ||
          ((r.joining === "both" || r.joining === side) && !has(other, r.id)),
      )
      .map(name);
  return [
    ...unmatched(charRules, unitRules, "character"),
    ...unmatched(unitRules, charRules, "unit"),
  ];
}

/**
 * Marks of Chaos, Daemonic Alignment: a character with one only joins a
 * unit with the same or none (Undivided goes with any)
 * @param {import("../../types").ResolvedRule[]} charRules
 * @param {import("../../types").ResolvedRule[]} unitRules
 * @returns {string[]}
 */
function groupClashes(charRules, unitRules) {
  return ["mark", "alignment"].flatMap((group) => {
    /** @param {import("../../types").ResolvedRule[]} rules */
    const own = (rules) =>
      rules.filter(
        (r) => r.joinRules?.group === group && !r.joinRules.wildcard,
      );
    const charOwn = own(charRules);
    const unitOwn = own(unitRules);
    return charOwn.length &&
      unitOwn.length &&
      !charOwn.some((r) => has(unitOwn, r.id))
      ? [name(charOwn[0])]
      : [];
  });
}

/**
 * Skirmishers take only a character of the same troop type (rulebook p.185)
 * @param {import("../../types").Unit} char
 * @param {import("../../types").Unit} unit
 */
function skirmishClash(char, unit) {
  const formations = formationsOf(unit);
  const skirmishOnly =
    formations.includes("skirmish") &&
    !formations.includes("close-order") &&
    !formations.includes("open-order");
  return skirmishOnly && modelTroopType(char) !== modelTroopType(unit);
}

/**
 * Why a character can't join a unit (the rulebook's Characters & Units,
 * and the rules each names): rule names, none if it may.
 * - rulebook pairs (rule.joining): Loner with Loner, Fly with Fly…; a
 *   Clumsy unit only takes Clumsy characters; Lumbering never
 * - army rules (rule.joinRules): vows and peasants, Elven Honours, Marks
 *   of Chaos, Daemonic Alignment, Zealots…
 * - Skirmishers: only a character of the same troop type
 * @param {import("../../types").Unit} char
 * @param {import("../../types").Unit} unit
 * @returns {string[]}
 */
export function joinBlockers(char, unit) {
  const charRules = rulesOf(char);
  const unitRules = rulesOf(unit);
  /** @param {string} t */
  const charIs = (t) => isNamed(char, charRules, t);
  /** @param {string} t */
  const unitIs = (t) => isNamed(unit, unitRules, t);
  // the character's rules and items with joining rules, each with its name
  const charJoin = [...charRules, ...(char.magicItems ?? [])].flatMap((r) =>
    r.joinRules ? [{ name: name(r), j: r.joinRules }] : [],
  );
  // one that lets this character join it anyway (Ungrim with Slayers, a
  // Virtue of Empathy with peasants)
  // a big base (Will of the Gods, Pushed Into Battle) only joins a unit of
  // Unit Strength 10+
  if (char.mount?.footprint && (unit.unitStrength ?? 0) < 10)
    return ["Unit Strength under 10"];
  if (charJoin.some(({ j }) => j.mayJoin?.some(unitIs))) return [];
  // a mount that may join these though Lumbering (Pushed Into Battle: the
  // Screaming Bell with Clanrats or Stormvermin)
  if (char.mount?.mayJoin?.some(unitIs)) return [];
  // a unit that takes only these characters, whatever else (Flagellants
  // and Sigmar's priests)
  const admits = unitRules.find((r) => r.joinRules?.admits);
  const admitted = admits?.joinRules?.admits;
  if (admits && admitted)
    return admitted.some(charIs) ? [] : [admits.displayName];
  const reasons = [
    ...rulebookPairs(charRules, unitRules),
    // army rules: what the character may join, and what the unit takes
    ...charJoin
      .filter(
        ({ j }) =>
          (j.joinsOnly && !j.joinsOnly.some(unitIs)) ||
          j.joinsNot?.some(unitIs),
      )
      .map((r) => r.name),
    ...unitRules
      .filter(
        ({ joinRules: j }) =>
          j &&
          ((j.joinedOnlyBy && !j.joinedOnlyBy.some(charIs)) ||
            j.joinedNotBy?.some(charIs)),
      )
      .map(name),
  ];
  reasons.push(...groupClashes(charRules, unitRules));
  if (skirmishClash(char, unit))
    reasons.push("Skirmishers of another troop type");
  return [...new Set(reasons)];
}
