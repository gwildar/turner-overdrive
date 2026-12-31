/** The combat result and the loser's Break test */
import { fights, isOver, modelsLost, unitStrengthOf } from "./state.js";

/** @typedef {import("./state.js").Fight} Fight */

const MAX_OVERKILL = 5;

/**
 * A side's combat result before its opponent is looked at: Wounds dealt,
 * overkill, ranks, Close Order, standards
 * @param {Fight} fight
 * @param {0 | 1} n - whose
 */
function ownScore(fight, n) {
  const side = fight.sides[n];
  const ranks = side.rankBonus;
  const lost = Math.min(modelsLost(fight, n), ranks.length - 1);
  const banners = side.squads.reduce(
    (sum, squad, k) => sum + (fights(squad, fight.now[n][k]) ? squad.bonus : 0),
    0,
  );
  return (
    fight.wounds[n] +
    Math.min(fight.overkill[n], MAX_OVERKILL) +
    ranks[lost] +
    banners +
    (side.closeOrder && unitStrengthOf(fight, n, "unit") >= 10 ? 1 : 0)
  );
}

/**
 * Both sides' combat result, with Massed Infantry and a draw's musician
 * @param {Fight} fight
 * @returns {[number, number]}
 */
function combatScore(fight) {
  const [a, b] = fight.sides;
  /** @type {[number, number]} */
  const score = [ownScore(fight, 0), ownScore(fight, 1)];
  const more = unitStrengthOf(fight, 0) - unitStrengthOf(fight, 1);
  if (a.massed && more > 0) score[0]++;
  if (b.massed && more < 0) score[1]++;
  if (score[0] === score[1] && a.musician !== b.musician)
    score[a.musician ? 0 : 1]++;
  return score;
}

/**
 * Highest Leadership in a unit, or the General's
 * @param {Fight} fight
 * @param {0 | 1} n
 */
function leadershipOf(fight, n) {
  const side = fight.sides[n];
  return Math.max(
    side.generalLd ?? 0,
    ...side.squads.map((s, k) => (fights(s, fight.now[n][k]) ? s.ld : 0)),
  );
}

/**
 * @param {{ ld: number, by: number, outnumbered: boolean, reroll: boolean }} test
 *   - by: how much it lost by; outnumbered: the winner has more than twice
 *   its Unit Strength
 * @param {import("../types").Dice} d
 * @returns {import("../types").Outcome}
 */
export function breakTest(test, d) {
  const { ld, by, outnumbered, reroll } = test;
  const roll = d() + d();
  if (roll === 2 || roll + by <= ld) return "gives ground";
  if (roll <= ld && !outnumbered) return "falls back";
  return reroll ? breakTest({ ...test, reroll: false }, d) : "breaks";
}

/**
 * Who won, and what became of the loser
 * @param {Fight} fight
 * @returns {import("../types").Bout}
 */
export function resultOf(fight) {
  const { wounds, d } = fight;
  const gone = [isOver(fight, 0), isOver(fight, 1)];
  const score = combatScore(fight);
  if (gone[0] || gone[1])
    return {
      wounds,
      score,
      winner: gone[0] && gone[1] ? null : gone[0] ? 1 : 0,
      outcome: "destroyed",
    };
  if (score[0] === score[1])
    return { wounds, score, winner: null, outcome: null };
  const winner = score[0] > score[1] ? 0 : 1;
  const loser = winner ? 0 : 1;
  const outcome = breakTest(
    {
      ld: leadershipOf(fight, loser),
      by: score[winner] - score[loser],
      outnumbered:
        unitStrengthOf(fight, winner) > 2 * unitStrengthOf(fight, loser),
      reroll: fight.sides[loser].reroll,
    },
    d,
  );
  return { wounds, score, winner, outcome };
}
