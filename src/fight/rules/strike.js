/** A batch of attacks, rolled: hits, wounds, saves and the Wounds lost */
import { toHit, toWound } from "./charts.js";
import { rollExpr } from "./dice.js";
import { fights, loseWounds } from "./standing.js";

/** @typedef {import("./standing.js").Fight} Fight */
/** @typedef {import("../types").Squad} Squad */
/** @typedef {import("../types").Strike} Strike */

/**
 * Attacks ready to roll, all alike: a side's, on the enemy's duellist or on
 * the rest
 * @typedef {{ n: 0 | 1, at: "duel" | "rest", strike: Strike, attacks: number }} Batch
 */

/**
 * Whom attacks fall on: the enemy's duellist; else the rank and file, then
 * a champion, then a character
 * @param {Fight} fight
 * @param {0 | 1} n - the side attacked
 * @param {Batch["at"]} at
 * @returns {number} its place among the side's squads; -1: no one
 */
function targetOf(fight, n, at) {
  const { squads } = fight.sides[n];
  if (at === "duel") return squads.findIndex((s) => s.duels);
  for (const kind of ["unit", "champion", "character"]) {
    const k = squads.findIndex(
      (s, place) =>
        s.kind === kind &&
        !(fight.duel && s.duels) &&
        fights(s, fight.now[n][place]),
    );
    if (k >= 0) return k;
  }
  return -1;
}

/**
 * Where excess wounds go: from the rank and file to their champion, never
 * to a character
 * @param {Fight} fight
 * @param {0 | 1} n
 * @param {Batch["at"]} at
 */
function spillTo(fight, n, at) {
  if (at === "duel") return -1;
  const next = targetOf(fight, n, at);
  return next >= 0 && fight.sides[n].squads[next].kind !== "character"
    ? next
    : -1;
}

/**
 * A roll To Hit or To Wound, with its re-roll
 * @param {number} needed
 * @param {import("../types").Reroll | undefined} reroll
 * @param {import("../types").Dice} d
 */
function rollFor(needed, reroll, d) {
  const roll = d();
  const again = reroll === "failed" ? roll < needed : reroll && roll === 1;
  return again ? d() : roll;
}

/**
 * @param {Batch} batch
 * @param {{ target: Squad, afraid: boolean }} on
 * @param {import("../types").Dice} d
 * @returns {{ plain: number, poisoned: number }} hits
 */
function rollHits({ strike, attacks }, { target, afraid }, d) {
  const { ws } = strike;
  if (ws === null || (target.ws < 1 && ws > 0))
    return { plain: attacks, poisoned: 0 };
  // a natural 6 always hits
  const needed =
    ws < 1 ? 7 : Math.min(6, toHit(ws, target.ws) + (afraid ? 1 : 0));
  const hits = { plain: 0, poisoned: 0 };
  for (let a = 0; a < attacks; a++) {
    const roll = rollFor(needed, strike.rerollHits, d);
    if (roll < needed) continue;
    if (strike.poisoned && roll === 6) hits.poisoned++;
    else hits.plain++;
  }
  return hits;
}

/**
 * @param {Strike} strike
 * @param {{ plain: number, poisoned: number }} hits
 * @param {number} t - the target's Toughness
 * @param {import("../types").Dice} d
 * @returns {number[]} the natural roll of each that wounds
 */
function rollWounds(strike, hits, t, d) {
  const chart = toWound(strike.s, t);
  const needed = Math.min(chart, strike.woundsOn ?? chart);
  const wounds = [];
  for (let h = 0; h < hits.plain + hits.poisoned; h++) {
    // +2 from poison, though a natural 1 fails and 7 can't be wounded
    const on = h >= hits.plain && needed < 7 ? Math.max(2, needed - 2) : needed;
    const roll = rollFor(on, strike.rerollWounds, d);
    if (roll >= on) wounds.push(roll);
  }
  return wounds;
}

/**
 * What a natural roll To Wound adds: better AP, no armour save, death
 * @param {Strike} strike
 * @param {number} roll
 * @param {Squad} target
 */
function blowOf(strike, roll, target) {
  const blow = { ap: strike.ap, bare: false, slays: false };
  for (const six of strike.onSix ?? []) {
    if (roll < (six.from ?? 6)) continue;
    blow.ap += six.ap ?? 0;
    if (!six.noArmour?.some((t) => target.troopTypes.includes(t))) continue;
    blow.bare = true;
    blow.slays ||= Boolean(six.slays);
  }
  return blow;
}

/** @typedef {ReturnType<typeof blowOf>} Blow */

/**
 * The Ward save a target has against a strike, if any
 * @param {import("../types").Ward | null} ward
 * @param {Strike} strike
 */
function wardAgainst(ward, strike) {
  if (!ward) return 7;
  const { magical, flaming } = strike;
  if (ward.only === "non-magical" && magical) return 7;
  if (ward.only === "flaming" && !flaming) return 7;
  if (ward.only === "magical or flaming" && !magical && !flaming) return 7;
  return strike.s >= 5 ? (ward.vsStrong ?? ward.base) : ward.base;
}

/**
 * @param {Squad} target
 * @param {Strike} strike
 * @param {Blow} blow
 * @param {import("../types").Dice} d
 */
function isSaved(target, strike, blow, d) {
  const armour =
    blow.bare || strike.noSaves ? 7 : Math.max(2, target.as + blow.ap);
  if (armour <= 6 && d() >= armour) return true;
  if (strike.noSaves === "armour and ward") return false;
  const ward = wardAgainst(target.ward, strike);
  return ward <= 6 && d() >= ward;
}

/**
 * One unsaved wound: the Wounds it takes from a model, which its
 * Regeneration may give back (they still count)
 * @param {Fight} fight
 * @param {{ n: 0 | 1, k: number }} at - the squad hurt
 * @param {Strike} strike
 * @param {Blow} blow
 */
function wound(fight, at, strike, blow) {
  const squad = fight.sides[at.n].squads[at.k];
  const now = fight.now[at.n][at.k];
  const left = now.left ? squad.w - now.hurt : 0;
  const caused = strike.multiply ? rollExpr(strike.multiply, fight.d) : 1;
  const taken = blow.slays ? left : Math.min(left, caused);
  const from = at.n ? 0 : 1;
  fight.wounds[from] += taken;
  const regen =
    blow.bare || (squad.flammable && strike.flaming) ? null : squad.regen;
  let lost = taken;
  if (regen) for (let w = 0; w < taken; w++) if (fight.d() >= regen) lost--;
  if (lost) loseWounds(fight, at, lost);
  if (now.left === 0 && fight.duel && squad.duels)
    fight.overkill[from] += Math.max(0, caused - taken);
}

/**
 * Roll a batch's attacks: hits, wounds and saves
 * @param {Fight} fight
 * @param {Batch} batch
 */
export function strikeAt(fight, batch) {
  const { n, at, strike } = batch;
  const { d } = fight;
  const foe = n ? 0 : 1;
  let k = targetOf(fight, foe, at);
  if (k < 0) return;
  const target = fight.sides[foe].squads[k];
  const hits = rollHits(batch, { target, afraid: fight.afraid[n] }, d);
  for (const roll of rollWounds(strike, hits, target.t, d)) {
    // the last of the rank and file is slain: their champion is next
    if (fight.now[foe][k].left === 0 && at !== "duel") {
      k = spillTo(fight, foe, at);
      if (k < 0) return;
    }
    const blow = blowOf(strike, roll, target);
    if (!isSaved(target, strike, blow, d))
      wound(fight, { n: foe, k }, strike, blow);
  }
}
