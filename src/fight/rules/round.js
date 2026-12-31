/**
 * One round of combat between two sides: Impact Hits, each Initiative in
 * turn, Stomp Attacks, then the combat result and the Break test
 */
import { toHit, toWound } from "./charts.js";
import { rollExpr } from "./dice.js";
import { fights, isOver, newFight } from "./state.js";
import { resultOf } from "./result.js";

/** @typedef {import("./state.js").Fight} Fight */
/** @typedef {import("../types").Squad} Squad */
/** @typedef {import("../types").Strike} Strike */

/** Attacks ready to roll: a squad's, with one weapon, at one Initiative
 * @typedef {{ n: 0 | 1, squad: Squad, strike: Strike, attacks: number }} Batch */

/** @param {0 | 1} n @returns {0 | 1} */
const other = (n) => (n ? 0 : 1);

/**
 * Whom a squad's attacks fall on: its duellist's opponent; else the rank
 * and file, then a champion, then a character, not one in a challenge
 * @param {Fight} fight
 * @param {0 | 1} n - the side attacked
 * @param {boolean} duel
 * @returns {number} its place among the side's squads; -1: no one
 */
function targetOf(fight, n, duel) {
  const { squads } = fight.sides[n];
  if (duel) return squads.findIndex((s) => s.duels);
  for (const kind of ["unit", "champion", "character"]) {
    const k = squads.findIndex(
      (s, at) => s.kind === kind && !s.duels && fights(s, fight.now[n][at]),
    );
    if (k >= 0) return k;
  }
  return -1;
}

/**
 * A squad's models that can still strike: slain ones came off the end of
 * the fighting rank, so those out of contact go first
 * @param {Squad} squad
 * @param {import("./state.js").Now} now
 */
function strikers(squad, now) {
  const rank = fights(squad, now) ? Math.max(0, squad.front - now.lost) : 0;
  const contact = Math.min(squad.contact, rank);
  return { contact, apart: rank - contact };
}

/**
 * How many attacks a squad makes with a weapon now
 * @param {Squad} squad
 * @param {Strike} strike
 * @param {import("./state.js").Now} now
 * @param {import("../types").Dice} d
 */
function attacksOf(squad, strike, now, d) {
  const { contact, apart } = strikers(squad, now);
  let attacks = strike.contactOnly ? 0 : apart;
  for (let m = 0; m < contact; m++) attacks += rollExpr(strike.attacks, d);
  return attacks;
}

/**
 * Whether a wound is saved by armour or Ward
 * @param {Squad} target
 * @param {Strike} strike
 * @param {import("../types").Dice} d
 */
function isSaved(target, strike, d) {
  const armour = Math.max(2, target.as + strike.ap);
  if (armour <= 6 && d() >= armour) return true;
  const { ward } = target;
  if (!ward || ward.only) return false;
  const needed = strike.s >= 5 ? (ward.vsStrong ?? ward.base) : ward.base;
  return d() >= needed;
}

/**
 * Lose the Wounds of one unsaved wound: a model's Regeneration may give
 * them back, though they still count
 * @param {Fight} fight
 * @param {{ n: 0 | 1, k: number }} at - the squad hurt
 */
function wound(fight, { n, k }) {
  const squad = fight.sides[n].squads[k];
  const now = fight.now[n][k];
  fight.wounds[other(n)]++;
  if (squad.regen && fight.d() >= squad.regen) return;
  now.hurt++;
  if (now.hurt < squad.w) return;
  now.hurt = 0;
  now.left--;
  now.lost++;
}

/**
 * Roll a batch's attacks against a squad: hits, wounds and saves
 * @param {Fight} fight
 * @param {Batch} batch
 */
function strikeAt(fight, { n, squad, strike, attacks }) {
  const foe = other(n);
  let k = targetOf(fight, foe, Boolean(squad.duels));
  if (k < 0) return;
  const { d } = fight;
  const target = fight.sides[foe].squads[k];
  const hitOn = strike.ws === null ? 0 : toHit(strike.ws, target.ws);
  let hits = 0;
  for (let a = 0; a < attacks; a++) if (hitOn === 0 || d() >= hitOn) hits++;
  const woundOn = toWound(strike.s, target.t);
  let wounds = 0;
  for (let h = 0; h < hits; h++) if (d() >= woundOn) wounds++;
  for (let w = 0; w < wounds; w++) {
    // the last of the rank and file is slain: their champion is next
    if (fight.now[foe][k].left === 0 && !squad.duels) {
      k = spillTo(fight, foe, k);
      if (k < 0) return;
    }
    if (isSaved(target, strike, d)) continue;
    if (fight.now[foe][k].left === 0) fight.overkill[n]++;
    else wound(fight, { n: foe, k });
  }
}

/**
 * Where excess wounds go: from the rank and file to their champion, never
 * to a character
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {number} k - the squad slain
 */
function spillTo(fight, n, k) {
  const { squads } = fight.sides[n];
  const next = targetOf(fight, n, false);
  return next >= 0 &&
    squads[k].kind !== "character" &&
    squads[next].kind !== "character"
    ? next
    : -1;
}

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
    if (attacks) strikeAt(fight, { n, squad, strike, attacks });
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
  /** @type {Batch[]} */
  const batches = [];
  for (const n of /** @type {const} */ ([0, 1])) {
    const side = fight.sides[n];
    side.squads.forEach((squad, k) => {
      for (const strike of squad.strikes) {
        if (initiativeOf(strike, side) !== i) continue;
        const attacks = attacksOf(squad, strike, fight.now[n][k], fight.d);
        if (attacks) batches.push({ n, squad, strike, attacks });
      }
    });
  }
  return batches;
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
  for (const n of both)
    if (sides[n].charged === 3) autoHits(fight, n, "impact");
  for (let i = 10; i >= 0; i--) {
    if (isOver(fight, 0) || isOver(fight, 1)) break;
    for (const batch of batchesAt(fight, i)) strikeAt(fight, batch);
  }
  for (const n of both) autoHits(fight, n, "stomp");
  return resultOf(fight);
}
