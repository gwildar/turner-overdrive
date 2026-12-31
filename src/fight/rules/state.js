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
 *   afraid: [boolean, boolean],
 *   duel: boolean,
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
    afraid: [false, false],
    // begins after Impact Hits, if both duellists live
    duel: false,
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

/**
 * A side's Rank Bonus now: fewer ranks as it loses models, none when the
 * enemy's charge has Disrupted it
 * @param {Fight} fight
 * @param {0 | 1} n
 */
export function rankBonusOf(fight, n) {
  const foe = fight.sides[n ? 0 : 1];
  if (foe.disrupts && foe.charged) return 0;
  const ranks = fight.sides[n].rankBonus;
  return ranks[Math.min(modelsLost(fight, n), ranks.length - 1)];
}

/**
 * The highest Leadership in a unit (a Warband's with its ranks), or the
 * General's when he's near
 * @param {Fight} fight
 * @param {0 | 1} n
 */
export function leadershipOf(fight, n) {
  const side = fight.sides[n];
  const ranks = side.warband ? rankBonusOf(fight, n) : 0;
  const own = side.squads.map((s, k) =>
    !fights(s, fight.now[n][k])
      ? 0
      : s.kind === "unit"
        ? Math.min(10, s.ld + ranks)
        : s.ld,
  );
  return Math.max(side.generalLd ?? 0, ...own);
}

/**
 * A model of a squad loses Wounds; what it loses past its last does nothing
 * @param {Fight} fight
 * @param {{ n: 0 | 1, k: number }} at - the squad
 * @param {number} amount
 */
export function loseWounds(fight, { n, k }, amount) {
  const now = fight.now[n][k];
  now.hurt += amount;
  if (now.hurt < fight.sides[n].squads[k].w) return;
  now.hurt = 0;
  now.left--;
  now.lost++;
}
