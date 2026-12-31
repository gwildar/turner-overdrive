/** Sides for the fight's tests: 10 plain models, 5 wide, all in contact */

/** @param {Partial<import("../../fight/types").Strike>} [changes] */
export const strike = (changes = {}) => ({
  name: "Hand Weapon",
  i: 3,
  ws: 3,
  s: 3,
  ap: 0,
  attacks: "1",
  ...changes,
});

/**
 * @param {Partial<import("../../fight/types").Squad>} [changes]
 * @returns {import("../../fight/types").Squad}
 */
export const squad = (changes = {}) => ({
  name: "Spearmen",
  kind: "unit",
  models: 10,
  front: 5,
  contact: 5,
  t: 3,
  w: 1,
  ws: 3,
  ld: 7,
  as: 7,
  ward: null,
  regen: null,
  troopTypes: ["RI"],
  unitStrength: 1,
  bonus: 0,
  strikes: [strike()],
  impact: null,
  stomp: null,
  ...changes,
});

/** One model on its own: a duellist, a monster
 * @param {Partial<import("../../fight/types").Squad>} [changes] */
export const hero = (changes = {}) =>
  squad({
    name: "Hero",
    kind: "character",
    models: 1,
    front: 1,
    contact: 1,
    ...changes,
  });

/**
 * @param {Partial<import("../../fight/types").Squad>[]} squads
 * @param {Partial<import("../../fight/types").Side>} [changes]
 * @returns {import("../../fight/types").Side}
 */
export const side = (squads, changes = {}) => ({
  name: "Side",
  squads: squads.map((s) => squad(s)),
  charged: 0,
  rankBonus: [0],
  closeOrder: false,
  massed: false,
  musician: false,
  reroll: false,
  generalLd: null,
  ...changes,
});

/** The same roll again and again
 * @param {number} n @param {number} roll */
export const times = (n, roll) => Array.from({ length: n }, () => roll);

/**
 * Dice that give these rolls, then ones: enough to finish the round
 * @param {number[]} rolls
 */
export function rolls(...rolls) {
  let used = 0;
  const d = () => rolls[used++] ?? 1;
  return Object.assign(d, { used: () => used });
}
