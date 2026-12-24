/**
 * Abilities and spells in effect: recorded when they happen (a Command
 * ability's Leadership test passed, an enchantment cast) and shown as a
 * reminder on the affected unit until they end.
 *
 * - "turn": until the end of your turn
 * - "next-start": until your next Start of Turn (through your opponent's
 *   turn)
 * - "next-start-end": the same, and that Start of Turn step
 * - "dispelled": Remains in Play, until you end it
 */
import { joinedCharacters } from "./characters.js";
import { casualtiesOf } from "./casualties.js";

import { troopTypeEntry } from "../../data/troop-types.js";
import { troopTypesOf } from "../../utils/unit-profile.js";

/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */

/** Monstrous creatures and behemoths (not chariots, howdahs or cavalry) */
const isMonsterType = (/** @type {string | null | undefined} */ t) =>
  troopTypeEntry(t)?.group === "monster";

/**
 * A monstrous creature or behemoth, or a model riding one
 * @param {import("../../types").Unit} unit
 */
export const isMonster = (unit) =>
  troopTypesOf(unit).some(isMonsterType) ||
  isMonsterType(unit.mount?.troopType);

/**
 * A turn's place in the game: 0 for the first turn of round 1, 1 for the
 * second, 2 for the first of round 2 and so on
 * @param {number} round
 * @param {boolean} opponentTurn
 * @param {import("../../state.js").GameState["firstTurn"]} firstTurn
 */
const turnNumber = (round, opponentTurn, firstTurn) =>
  (round - 1) * 2 + (opponentTurn === (firstTurn === "opponent") ? 0 : 1);

/**
 * Whether an effect applies on the turn shown (not before the turn it was
 * recorded in: stepping back past it hides it)
 * @param {ActiveEffect} e
 * @param {import("../../state.js").GameState} game
 */
export function isActive(e, game) {
  const { firstTurn } = game;
  const now = turnNumber(game.round, game.isOpponentTurn, firstTurn);
  if (now < turnNumber(e.round, e.opponentTurn, firstTurn)) return false;
  // these last until you end them
  if (e.until === "dispelled" || e.until === "moves") return true;
  const round = game.round;
  const opponent = game.isOpponentTurn;
  if (e.until === "turn") return round === e.round && !opponent;
  if (e.until === "next-start-end" && round === e.round + 1 && !opponent)
    return game.stepIndex === 0;
  // until your next Start of Turn: your turn of its round, and the
  // opponent's turn after it (same round if you went first, the next if not)
  if (round === e.round) return !opponent || game.firstTurn !== "opponent";
  return round === e.round + 1 && opponent && game.firstTurn === "opponent";
}

/**
 * Effects in play now (not the ended ones)
 * @param {import("../../state.js").GameState} game
 */
export const activeEffects = (game) =>
  game.activeEffects.filter((e) => isActive(e, game));

/**
 * Effects in play now, without the Remains in Play spells whose caster has
 * been slain
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 */
export function effectsInPlay(army, game) {
  const slain = (/** @type {string} */ id) => {
    const caster = army.units.find((u) => u.id === id);
    return Boolean(caster && casualtiesOf(caster, {}, game).destroyed);
  };
  return activeEffects(game).filter(
    (e) =>
      !(e.source === "spell" && e.until === "dispelled" && slain(e.ownerId)),
  );
}

/**
 * Whether an effect is the one in play now with this id
 * @param {string} id
 * @param {import("../../state.js").GameState} game
 */
const isLive = (id, game) => (/** @type {ActiveEffect} */ x) =>
  x.id === id && isActive(x, game);

/**
 * Every recorded effect with one more (replacing the same ability or spell
 * from the same source, if it's in play): for the caller to save. Ended
 * ones are kept, so stepping back into their turn brings them back
 * @param {Omit<ActiveEffect, "id" | "round" | "opponentTurn">} e
 * @param {import("../../state.js").GameState} game
 * @returns {ActiveEffect[]}
 */
export function withEffect(e, game) {
  const id = `${e.source}:${e.ownerId}:${e.name}`;
  return [
    ...game.activeEffects.filter((x) => !isLive(id, game)(x)),
    { ...e, id, round: game.round, opponentTurn: game.isOpponentTurn },
  ];
}

/**
 * Every recorded effect without the one in play with this id: for the
 * caller to save
 * @param {string} id
 * @param {import("../../state.js").GameState} game
 * @returns {ActiveEffect[]}
 */
export const withoutEffect = (id, game) =>
  game.activeEffects.filter((x) => !isLive(id, game)(x));

/**
 * Effects on a unit and the characters with it
 * @param {import("../../types").Army} army
 * @param {string} unitId
 * @param {(e: ActiveEffect) => boolean} only - which of its effects
 * @param {import("../../state.js").GameState} game
 * @returns {ActiveEffect[]}
 */
export function unitEffects(army, unitId, only, game) {
  const { joinedTo } = joinedCharacters(army, {}, game);
  const ids = [unitId, ...joinedTo(unitId).map((c) => c.id)];
  return effectsInPlay(army, game).filter(
    (e) => ids.includes(e.unitId) && only(e),
  );
}

/** Effects that change how a unit moves (their spell or ability says so) */
export const movesUnit = (/** @type {ActiveEffect} */ e) => Boolean(e.moves);

/**
 * Effects on the whole unit their owner is with, not the owner alone (their
 * spell or ability says so)
 */
export const onWholeUnit = (/** @type {ActiveEffect} */ e) =>
  Boolean(e.wholeUnit || e.all);
