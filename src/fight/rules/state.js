/** A fight in progress: who's left, and the Wounds dealt so far */

/**
 * A squad now: models left, Wounds lost by the one hurt, models lost
 * @typedef {{ left: number, hurt: number, lost: number }} Now
 */

/**
 * @typedef {{
 *   sides: [import("../types").Side, import("../types").Side],
 *   now: [Now[], Now[]],
 *   wounds: [number, number],
 *   overkill: [number, number],
 *   d: import("../types").Dice,
 * }} Fight
 */

/**
 * @param {[import("../types").Side, import("../types").Side]} sides
 * @param {import("../types").Dice} d
 * @returns {Fight}
 */
export function newFight(sides, d) {
  /** @param {import("../types").Side} side */
  const fresh = (side) =>
    side.squads.map((s) => ({ left: s.models, hurt: 0, lost: 0 }));
  return {
    sides,
    now: [fresh(sides[0]), fresh(sides[1])],
    wounds: [0, 0],
    overkill: [0, 0],
    d,
  };
}

/**
 * Whether a squad still counts: alive, and it hasn't refused a challenge
 * @param {import("../types").Squad} squad
 * @param {Now} now
 */
export const fights = (squad, now) => now.left > 0 && !squad.retired;

/** @param {Fight} fight @param {0 | 1} n */
export const isOver = (fight, n) => fight.now[n].every((s) => s.left === 0);

/**
 * Models a side has lost from its unit, not its characters
 * @param {Fight} fight
 * @param {0 | 1} n
 */
export const modelsLost = (fight, n) =>
  fight.now[n].reduce(
    (sum, now, k) =>
      sum + (fight.sides[n].squads[k].kind === "character" ? 0 : now.lost),
    0,
  );

/**
 * A side's Unit Strength now
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {"all" | "unit"} [whose] - "unit": without its characters
 */
export const unitStrengthOf = (fight, n, whose = "all") =>
  fight.now[n].reduce((sum, now, k) => {
    const squad = fight.sides[n].squads[k];
    const counts = whose === "all" || squad.kind !== "character";
    return sum + (counts ? now.left * squad.unitStrength : 0);
  }, 0);
