/** The combat result and the loser's Break test */
import {
  fights,
  isOver,
  leadershipOf,
  loseWounds,
  rankBonusOf,
  unitStrengthOf,
} from "./standing.js";

/** @typedef {import("./standing.js").Fight} Fight */

const MAX_OVERKILL = 5;

/**
 * A side's combat result before its opponent is looked at: Wounds dealt,
 * overkill, ranks, Close Order, standards
 * @param {Fight} fight
 * @param {0 | 1} n - whose
 */
function ownScore(fight, n) {
  const side = fight.sides[n];
  const banners = side.squads.reduce(
    (sum, squad, k) => sum + (fights(squad, fight.now[n][k]) ? squad.bonus : 0),
    0,
  );
  return (
    fight.wounds[n] +
    Math.min(fight.overkill[n], MAX_OVERKILL) +
    rankBonusOf(fight, n) +
    banners +
    (side.closeOrder && unitStrengthOf(fight, n) >= 10 ? 1 : 0)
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
 * The Wounds a side loses for losing: Unstable, Daemonic Instability
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {number} by - how much it lost by
 */
function crumble(fight, n, by) {
  const { unstable, instability, steadies = 0 } = fight.sides[n];
  let wounds = unstable ? by - steadies : 0;
  if (instability) {
    const roll = fight.d() + fight.d();
    wounds =
      roll === 12
        ? Infinity
        : Math.max(wounds, roll + by - leadershipOf(fight, n) - steadies);
  }
  fight.now[n].forEach((now, k) => {
    for (; wounds > 0 && now.left > 0; wounds--) loseWounds(fight, { n, k }, 1);
  });
}

/**
 * What becomes of the loser
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {number} by
 * @returns {import("../types").Outcome}
 */
function fateOf(fight, n, by) {
  const side = fight.sides[n];
  const winner = n ? 0 : 1;
  crumble(fight, n, by);
  if (isOver(fight, n)) return "destroyed";
  if (side.holds === "unbreakable") return "gives ground";
  // those who cause Fear aren't troubled by Terror
  const shaken =
    fight.sides[winner].terrifies && !side.fear && !side.terror ? 1 : 0;
  const outcome =
    side.holds === "stubborn"
      ? "falls back"
      : breakTest(
          {
            ld: leadershipOf(fight, n) - shaken,
            by,
            outnumbered:
              unitStrengthOf(fight, winner) > 2 * unitStrengthOf(fight, n),
            reroll:
              side.reroll ||
              side.squads.some((s, k) => s.bsb && fights(s, fight.now[n][k])),
          },
          fight.d,
        );
  return outcome === "falls back" && side.shieldwall ? "gives ground" : outcome;
}

/**
 * Who won, and what became of the loser
 * @param {Fight} fight
 * @returns {import("../types").Bout}
 */
export function resultOf(fight) {
  const { wounds } = fight;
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
  const outcome = fateOf(fight, loser, score[winner] - score[loser]);
  return { wounds, score, winner, outcome };
}
