/**
 * Abilities and spells in effect: recorded when they happen (a Command
 * ability's Leadership test passed, an enchantment cast) and shown as a
 * reminder on the affected unit until they end.
 *
 * - "turn": until the end of your turn
 * - "next-start": until your next Start of Turn (through your opponent's
 *   turn)
 * - "dispelled": Remains in Play, until you end it
 */
import {
  getActiveEffects,
  saveActiveEffects,
  getRound,
  getIsOpponentTurn,
  getFirstTurn,
} from "../../state.js";

import { joinedCharacters } from "./characters.js";

import { troopTypeEntry } from "../../data/troop-types.js";

/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */

/** Monstrous creatures and behemoths (not chariots, howdahs or cavalry) */
const isMonsterType = (/** @type {string | null | undefined} */ t) =>
  troopTypeEntry(t)?.group === "monster";

/**
 * A monster: a monstrous creature or behemoth, or a model riding one
 * @param {import("../../types").Unit} unit
 */
/**
 * A monstrous creature or behemoth, or a model riding one
 * @param {import("../../types").Unit} unit
 */
export const isMonster = (unit) =>
  (unit.stats?.[0]?.troopType ?? []).some(isMonsterType) ||
  isMonsterType(unit.mount?.troopType);

/**
 * Whether an effect still applies now
 * @param {ActiveEffect} e
 */
export function isActive(e) {
  // these last until you end them
  if (e.until === "dispelled" || e.until === "moves") return true;
  const round = getRound();
  const opponent = getIsOpponentTurn();
  if (e.until === "turn") return round === e.round && !opponent;
  // until your next Start of Turn: your turn of its round, and the
  // opponent's turn after it (same round if you went first, the next if not)
  if (round === e.round) return !opponent || getFirstTurn() !== "opponent";
  return round === e.round + 1 && opponent && getFirstTurn() === "opponent";
}

/** Effects in play now (the ended ones are dropped) */
export function activeEffects() {
  const all = getActiveEffects();
  const live = all.filter(isActive);
  if (live.length !== all.length) saveActiveEffects(live);
  return live;
}

/**
 * Record an effect (replacing the same ability or spell from the same
 * source)
 * @param {Omit<ActiveEffect, "id" | "round">} e
 */
export function addEffect(e) {
  const id = `${e.source}:${e.ownerId}:${e.name}`;
  saveActiveEffects([
    ...activeEffects().filter((x) => x.id !== id),
    { ...e, id, round: getRound() },
  ]);
}

/** @param {string} id */
export function endEffect(id) {
  saveActiveEffects(activeEffects().filter((x) => x.id !== id));
}

/**
 * The effects on these units (a unit and the characters with it)
 * @param {string[]} unitIds
 * @param {(e: ActiveEffect) => boolean} [only]
 */
function effectsOn(unitIds, only = () => true) {
  return activeEffects().filter((e) => unitIds.includes(e.unitId) && only(e));
}

/**
 * Effects on a unit and the characters with it
 * @param {import("../../types").Army} army
 * @param {string} unitId
 * @param {(e: ActiveEffect) => boolean} [only]
 * @returns {ActiveEffect[]}
 */
export function unitEffects(army, unitId, only) {
  const { joinedTo } = joinedCharacters(army);
  return effectsOn([unitId, ...joinedTo(unitId).map((c) => c.id)], only);
}

/** Effects that change how a unit moves (their spell or ability says so) */
export const movesUnit = (/** @type {ActiveEffect} */ e) => Boolean(e.moves);
