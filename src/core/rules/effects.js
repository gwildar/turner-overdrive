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
import { currentGame, saveActiveEffects } from "../../state.js";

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
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function isActive(e, game = currentGame()) {
  // these last until you end them
  if (e.until === "dispelled" || e.until === "moves") return true;
  const round = game.round;
  const opponent = game.isOpponentTurn;
  if (e.until === "turn") return round === e.round && !opponent;
  // until your next Start of Turn: your turn of its round, and the
  // opponent's turn after it (same round if you went first, the next if not)
  if (round === e.round) return !opponent || game.firstTurn !== "opponent";
  return round === e.round + 1 && opponent && game.firstTurn === "opponent";
}

/** Effects in play now (the ended ones are dropped) * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function activeEffects(game = currentGame()) {
  const all = game.activeEffects;
  const live = all.filter((e) => isActive(e, game));
  if (live.length !== all.length) saveActiveEffects(live);
  return live;
}

/**
 * Record an effect (replacing the same ability or spell from the same
 * source)
 * @param {Omit<ActiveEffect, "id" | "round">} e
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function addEffect(e, game = currentGame()) {
  const id = `${e.source}:${e.ownerId}:${e.name}`;
  saveActiveEffects([
    ...activeEffects(game).filter((x) => x.id !== id),
    { ...e, id, round: game.round },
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
