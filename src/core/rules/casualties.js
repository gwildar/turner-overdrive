/**
 * Your army's losses and the Victory Points they give your opponent
 * (rulebook p. 286), as if the game ended now:
 * - destroyed, or fled off the battlefield: the unit's full points;
 * - fleeing at the end, or at or below 25% of its starting Unit Strength
 *   (of its starting Wounds, for a single model whose Unit Strength equals
 *   its Wounds): half its points, rounded up;
 * - +100 if the General is slain, fled or fleeing; +50 for the Battle
 *   Standard Bearer; +50 for each standard taken as a trophy.
 * Units track models lost; single models (characters, monsters, war
 * machines) track Wounds lost.
 */
import { currentGame } from "../../state.js";
import { joinedCharacters } from "./characters.js";
import { isBigMount, mountedTW } from "../../parsers/mounts.js";
import { companionsOf, companionUS } from "../../parsers/unit-strength.js";
import { hasRule } from "../../utils/rules.js";
import { mainProfile } from "../../utils/unit-profile.js";

/**
 * A single model's starting Wounds (a ridden monster's with its mount's)
 * @param {import("../../types").Unit} unit
 */
function startingWounds(unit) {
  const stats = mainProfile(unit);
  const w = parseInt(stats?.W ?? "") || 1;
  if (!isBigMount(unit.mount)) return w;
  return mountedTW(parseInt(stats?.T ?? "") || 0, w, unit.mount).w || w;
}

/**
 * The key a war machine's crew Wounds are saved under
 * @param {string} unitId
 */
export const crewKey = (unitId) => `${unitId}:crew`;

/**
 * The key a unit's companions' losses are saved under (Orion's Hounds)
 * @param {string} unitId
 */
export const companionsKey = (unitId) => `${unitId}:companions`;

/**
 * A war machine's crew Wounds (split profile: its second profile), or
 * null for anything else
 * @param {import("../../types").Unit} unit
 */
function warMachineCrewWounds(unit) {
  const [machine, crew] = unit.stats ?? [];
  if (!machine?.troopType?.includes("WM") || !crew) return null;
  return parseInt(crew.W) || null;
}

/**
 * Whether the unit carries a standard that can be lost as a trophy (not a
 * Peasantry unit's)
 * @param {import("../../types").Unit} unit
 */
function trophyStandard(unit) {
  return Boolean(unit.hasStandard) && !hasRule(unit, "peasantry");
}

/**
 * A war machine's crew: its own Wounds (lost in combat), or null
 * @param {import("../../types").Unit} unit
 * @param {Record<string, number>} all - every unit's losses
 */
function crewLosses(unit, all) {
  const max = warMachineCrewWounds(unit);
  if (max == null) return null;
  const lost = Math.min(all[crewKey(unit.id)] ?? 0, max);
  return { max, lost, left: max - lost };
}

/**
 * Models beside the first, lost apart from it (Orion's Hounds), or null
 * @param {import("../../types").Unit} unit
 * @param {Record<string, number>} all - every unit's losses
 */
function companionLosses(unit, all) {
  const profiles = companionsOf(unit);
  const max = profiles.reduce((n, s) => n + (s.count ?? 1), 0);
  if (!max) return null;
  const lost = Math.min(all[companionsKey(unit.id)] ?? 0, max);
  return {
    max,
    lost,
    left: max - lost,
    label: profiles[0].lossLabel ?? "Models",
  };
}

/**
 * A unit's losses, status and the VP it gives away now
 * @param {import("../../types").Unit} unit
 * @param {{ unitFleeing?: boolean }} [opts] - a joined character flees
 *   with its unit
 * @returns {import("../types").Casualties}
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function casualtiesOf(
  unit,
  { unitFleeing = false } = {},
  game = currentGame(),
) {
  const kind = (unit.strength ?? 1) > 1 ? "models" : "wounds";
  const max = kind === "models" ? (unit.strength ?? 1) : startingWounds(unit);
  const all = game.casualties;
  const lost = Math.min(all[unit.id] ?? 0, max);
  const crew = crewLosses(unit, all);
  // the model goes when either is at zero; the fuller loss counts
  const left = Math.min(max - lost, crew ? crew.left * (max / crew.max) : max);
  // the unit is gone when the first model and its companions all are
  const companions = companionLosses(unit, all);
  const status = game.unitStatuses[unit.id] ?? {};
  const destroyed =
    Boolean(status.destroyed) || (left <= 0 && !(companions?.left ?? 0));
  const fleeing = !destroyed && (Boolean(status.fleeing) || unitFleeing);
  // the 25% rule: a unit's models, or a single model's Wounds when its
  // Unit Strength is its Wounds (monsters); not a lone character
  // with companions, by Unit Strength (Orion 3, a Hound 1)
  const usStart = unit.unitStrength ?? 0;
  const usLeft = companions
    ? unitStrengthLeft(unit, left, companions.left)
    : usStart;
  const quarterApplies = !companions && (kind === "models" || usStart === max);
  const quarterAt = Math.floor(max * 0.25);
  const quarter = companions
    ? !destroyed && usLeft <= Math.floor(usStart * 0.25)
    : quarterApplies && !destroyed && left <= quarterAt;
  const points = unit.points ?? 0;
  const half = Math.ceil(points / 2);
  const reason = destroyed
    ? "destroyed"
    : fleeing
      ? "fleeing"
      : quarter
        ? "quarter"
        : "";
  return {
    kind,
    max,
    lost,
    left,
    fleeing,
    destroyed,
    // Peasantry: their standard can't be taken as a trophy of war
    standardLost: trophyStandard(unit) && Boolean(status.standardLost),
    hasStandard: trophyStandard(unit),
    quarter,
    vp: destroyed ? points : fleeing || quarter ? half : 0,
    reason,
    toQuarter:
      quarterApplies && !destroyed && !quarter && quarterAt > 0
        ? left - quarterAt
        : null,
    points,
    ...(crew ? { crew } : {}),
    ...(companions ? { companions, unitStrengthLeft: usLeft } : {}),
  };
}

/**
 * A unit with companions' Unit Strength now: the first model's while it
 * has Wounds, and each companion left's (Orion 3, each Hound 1)
 * @param {import("../../types").Unit} unit
 * @param {number} left - the first model's Wounds left
 * @param {number} companionsLeft
 */
function unitStrengthLeft(unit, left, companionsLeft) {
  const profiles = companionsOf(unit);
  const per = profiles.length ? companionUS(profiles[0]) : 1;
  const all = profiles.reduce((n, s) => n + companionUS(s) * (s.count ?? 1), 0);
  const first = (unit.unitStrength ?? 0) - all;
  return (left > 0 ? first : 0) + companionsLeft * per;
}

/**
 * The army's running totals: points still on the table, VP conceded and
 * the bonuses in it, and each unit's losses
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function armyLosses(army, game = currentGame()) {
  const { joinedTo } = joinedCharacters(army, {}, game);
  /** @type {Map<string, string>} character id → its unit's id */
  const hostOf = new Map();
  for (const u of army.units)
    for (const c of joinedTo(u.id)) hostOf.set(c.id, u.id);
  const statuses = game.unitStatuses;

  const rows = army.units.map((unit) => ({
    unit,
    c: casualtiesOf(
      unit,
      { unitFleeing: Boolean(statuses[hostOf.get(unit.id) ?? ""]?.fleeing) },
      game,
    ),
  }));

  /** @type {{ label: string, vp: number }[]} */
  const bonuses = [];
  for (const { unit, c } of rows) {
    const gone = c.destroyed || c.fleeing;
    if (unit.isGeneral && gone)
      bonuses.push({ label: `General (${unit.name})`, vp: 100 });
    if (unit.isBSB && gone)
      bonuses.push({ label: `Battle Standard Bearer (${unit.name})`, vp: 50 });
    if (c.standardLost)
      bonuses.push({ label: `Standard lost (${unit.name})`, vp: 50 });
  }

  const totalPoints = rows.reduce((sum, r) => sum + r.c.points, 0);
  const unitsVP = rows.reduce((sum, r) => sum + r.c.vp, 0);
  const bonusVP = bonuses.reduce((sum, b) => sum + b.vp, 0);
  return {
    totalPoints,
    pointsLeft: totalPoints - unitsVP,
    conceded: unitsVP + bonusVP,
    bonuses,
    rows,
  };
}
