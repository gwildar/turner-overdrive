/**
 * The whole army's losses and the Victory Points they give your opponent
 * (rulebook p. 286): each unit's (casualties.js), +100 if the General is
 * slain, fled or fleeing, +50 for the Battle Standard Bearer and +50 for
 * each standard taken as a trophy
 */
import { joinedCharacters, rulesOf } from "./characters.js";
import { casualtiesOf } from "./casualties.js";

/**
 * The army's running totals: points still on the table, VP conceded and
 * the bonuses in it, and each unit's losses
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 */
export function armyLosses(army, game) {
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

/**
 * Whether a unit has a rule at this step that acts once it's slain (the
 * Green Knight's roll to be awakened again)
 * @param {import("../../types").Unit} unit
 * @param {string} [stepId]
 */
const actsWhenSlain = (unit, stepId) =>
  rulesOf(unit).some(
    (r) =>
      r.whenSlain === "after" &&
      r.phases.some(
        (p) => (typeof p === "string" ? p : p.subPhaseId) === stepId,
      ),
  );

/**
 * The army without its destroyed units: what a step has to show. Not where
 * losses are recorded, so one can be taken back
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @param {string} [stepId] - your turn's step: a destroyed unit with a rule
 *   that still acts then stays
 * @returns {import("../../types").Army}
 */
export const armyLeft = (army, game, stepId) => ({
  ...army,
  units: army.units.filter(
    (u) => !casualtiesOf(u, {}, game).destroyed || actsWhenSlain(u, stepId),
  ),
});
