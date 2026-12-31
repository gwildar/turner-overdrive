/** The To Hit and To Wound charts */

/** Attacker's Weapon Skill 1 to 10, then the target's 1 to 10 */
const HIT = [
  [4, 4, 5, 5, 5, 5, 5, 5, 5, 5],
  [3, 4, 4, 4, 5, 5, 5, 5, 5, 5],
  [2, 3, 4, 4, 4, 4, 5, 5, 5, 5],
  [2, 3, 3, 4, 4, 4, 4, 4, 5, 5],
  [2, 2, 3, 3, 4, 4, 4, 4, 4, 4],
  [2, 2, 3, 3, 3, 4, 4, 4, 4, 4],
  [2, 2, 2, 3, 3, 3, 4, 4, 4, 4],
  [2, 2, 2, 3, 3, 3, 3, 4, 4, 4],
  [2, 2, 2, 2, 3, 3, 3, 3, 4, 4],
  [2, 2, 2, 2, 3, 3, 3, 3, 3, 4],
];

/** Strength 1 to 10, then Toughness 1 to 10; 7: it can't wound */
const WOUND = [
  [4, 5, 6, 6, 6, 6, 7, 7, 7, 7],
  [3, 4, 5, 6, 6, 6, 6, 7, 7, 7],
  [2, 3, 4, 5, 6, 6, 6, 6, 7, 7],
  [2, 2, 3, 4, 5, 6, 6, 6, 6, 7],
  [2, 2, 2, 3, 4, 5, 6, 6, 6, 6],
  [2, 2, 2, 2, 3, 4, 5, 6, 6, 6],
  [2, 2, 2, 2, 2, 3, 4, 5, 6, 6],
  [2, 2, 2, 2, 2, 2, 3, 4, 5, 6],
  [2, 2, 2, 2, 2, 2, 2, 3, 4, 5],
  [2, 2, 2, 2, 2, 2, 2, 2, 3, 4],
];

/** @param {number} n */
const row = (n) => Math.min(n, 10) - 1;

/**
 * The roll needed to hit: 7 for a model that can't, 1 against one that
 * can't defend itself
 * @param {number} ws
 * @param {number} targetWs
 */
export function toHit(ws, targetWs) {
  if (ws < 1) return 7;
  if (targetWs < 1) return 1;
  return HIT[row(ws)][row(targetWs)];
}

/**
 * The roll needed to wound: 7 when it can't
 * @param {number} s
 * @param {number} t
 */
export function toWound(s, t) {
  if (s < 1) return 7;
  return WOUND[row(s)][row(Math.max(t, 1))];
}
