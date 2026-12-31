/** The odds of a fight: its first round played many times, and counted */
import { randomDice } from "./dice.js";
import { fightRound } from "./round.js";

/** The loser runs, or there's nothing left of it
 * @param {import("../types").Outcome | null} outcome */
const isGone = (outcome) => outcome === "breaks" || outcome === "destroyed";

/**
 * @param {[import("../types").Side, import("../types").Side]} sides - yours
 *   first
 * @param {number} [runs]
 * @param {import("../types").Dice} [d]
 * @returns {import("../types").Odds}
 */
export function oddsOf(sides, runs = 10000, d = randomDice()) {
  const won = [0, 0];
  const gone = [0, 0];
  const wounds = [0, 0];
  for (let n = 0; n < runs; n++) {
    const bout = fightRound(sides, d);
    wounds[0] += bout.wounds[0];
    wounds[1] += bout.wounds[1];
    if (bout.winner === null) continue;
    won[bout.winner]++;
    if (isGone(bout.outcome)) gone[bout.winner]++;
  }
  return {
    win: won[0] / runs,
    draw: (runs - won[0] - won[1]) / runs,
    lose: won[1] / runs,
    theyBreak: gone[0] / runs,
    youBreak: gone[1] / runs,
    wounds: [wounds[0] / runs, wounds[1] / runs],
    runs,
  };
}
