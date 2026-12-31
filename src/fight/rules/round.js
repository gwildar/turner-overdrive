/**
 * One round of combat between two sides: Fear, Impact Hits, each Initiative
 * in turn, Stomp Attacks, then the combat result and the Break test
 */
import { rollExpr } from "./dice.js";
import { strikeAt } from "./strike.js";
import {
  fights,
  isOver,
  leadershipOf,
  newFight,
  unitStrengthOf,
} from "./standing.js";
import { resultOf } from "./result.js";

/** @typedef {import("./standing.js").Fight} Fight */
/** @typedef {import("../types").Squad} Squad */
/** @typedef {import("../types").Strike} Strike */

/**
 * A squad's models that can still strike: slain ones came off the end of
 * the first fighting rank, those out of contact before the rest; then the
 * second goes, then those behind. Apart: they fight, but touch no enemy
 * @param {Squad} squad
 * @param {import("./standing.js").Now} now
 */
function strikers(squad, now) {
  if (!fights(squad, now)) return { contact: 0, apart: 0, support: 0 };
  const rank = Math.max(0, squad.front - now.lost);
  const contact = Math.min(squad.contact, rank);
  const { second = 0, support = 0 } = squad;
  const past = Math.max(0, now.lost - squad.front);
  return {
    contact,
    apart: rank - contact + Math.max(0, second - past),
    support: Math.max(0, support - Math.max(0, past - second)),
  };
}

/**
 * How many attacks a squad makes with a weapon now
 * @param {Squad} squad
 * @param {Strike} strike
 * @param {import("./standing.js").Now} now
 * @param {import("../types").Dice} d
 */
function attacksOf(squad, strike, now, d) {
  const { contact, apart, support } = strikers(squad, now);
  const times = strike.times ?? 1;
  let attacks = strike.contactOnly ? 0 : apart * times;
  if (strike.supports) attacks += support;
  for (let m = 0; m < contact * times; m++)
    attacks += rollExpr(strike.attacks, d);
  return attacks;
}

/**
 * Where a squad strikes: a duellist its rival, once the challenge has
 * begun; anyone else the rest
 * @param {Fight} fight
 * @param {Squad} squad
 */
const placeOf = (fight, squad) => (fight.duel && squad.duels ? "duel" : "rest");

/** Whether a duellist has no one left to strike: its attacks are lost
 * @param {Fight} fight @param {0 | 1} n - whose @param {"duel" | "rest"} at */
const isLost = (fight, n, at) =>
  at === "duel" && !hasDuellist(fight, n ? 0 : 1);

/** @param {Fight} fight @param {0 | 1} n */
const hasDuellist = (fight, n) =>
  fight.sides[n].squads.some((s, k) => s.duels && fight.now[n][k].left > 0);

/**
 * Impact Hits or Stomp Attacks: automatic hits, from each model in contact
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {"impact" | "stomp"} which
 */
function autoHits(fight, n, which) {
  fight.sides[n].squads.forEach((squad, k) => {
    const from = squad[which];
    if (!from) return;
    const strike = { name: which, i: 0, ws: null, attacks: from.hits, ...from };
    const { contact } = strikers(squad, fight.now[n][k]);
    let attacks = 0;
    for (let m = 0; m < contact; m++) attacks += rollExpr(from.hits, fight.d);
    const at = placeOf(fight, squad);
    if (attacks && !isLost(fight, n, at))
      strikeAt(fight, { n, at, strike, attacks });
  });
}

/** A strike's Initiative in this round: +1 for each inch charged, to 10
 * @param {Strike} strike @param {import("../types").Side} side */
const initiativeOf = (strike, side) => Math.min(10, strike.i + side.charged);

/**
 * Everyone who strikes at one Initiative, counted before any of them does:
 * those slain by the same Initiative still strike
 * @param {Fight} fight
 * @param {number} i
 */
function batchesAt(fight, i) {
  /** @type {import("./strike.js").Batch[]} */
  const batches = [];
  for (const n of /** @type {const} */ ([0, 1])) {
    const side = fight.sides[n];
    side.squads.forEach((squad, k) => {
      for (const strike of squad.strikes) {
        if (initiativeOf(strike, side) !== i) continue;
        const attacks = attacksOf(squad, strike, fight.now[n][k], fight.d);
        const at = placeOf(fight, squad);
        if (attacks && !isLost(fight, n, at))
          batches.push({ n, at, strike, attacks });
      }
    });
  }
  return batches;
}

/**
 * Whether a side fails its Fear test: against a stronger unit that causes
 * Fear (or Terror, for one that causes Fear itself)
 * @param {Fight} fight
 * @param {0 | 1} n
 */
function isAfraid(fight, n) {
  const side = fight.sides[n];
  const foe = fight.sides[n ? 0 : 1];
  if (!foe.fear || side.fearless || side.terror) return false;
  if (side.fear && !foe.terror) return false;
  if (unitStrengthOf(fight, n ? 0 : 1) <= unitStrengthOf(fight, n))
    return false;
  const ld = leadershipOf(fight, n);
  const fails = () => fight.d() + fight.d() > ld;
  return fails() && (!side.rerollFear || fails());
}

/**
 * @param {[import("../types").Side, import("../types").Side]} sides - the
 *   active player's first
 * @param {import("../types").Dice} d
 * @returns {import("../types").Bout}
 */
export function fightRound(sides, d) {
  const fight = newFight(sides, d);
  const both = /** @type {const} */ ([0, 1]);
  fight.afraid = [isAfraid(fight, 0), isAfraid(fight, 1)];
  for (const n of both)
    if (sides[n].charged === 3) autoHits(fight, n, "impact");
  fight.duel = hasDuellist(fight, 0) && hasDuellist(fight, 1);
  for (let i = 10; i >= 0; i--) {
    if (isOver(fight, 0) || isOver(fight, 1)) break;
    for (const batch of batchesAt(fight, i)) strikeAt(fight, batch);
  }
  for (const n of both) autoHits(fight, n, "stomp");
  return resultOf(fight);
}
