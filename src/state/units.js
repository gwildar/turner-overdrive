/**
 * What happened to the army's units this game: statuses, the Blessing,
 * blunted Lances, casualties, disruption, effects in play
 */
import { KEYS, load, save } from "./storage.js";
import { getRound, getIsOpponentTurn } from "./game.js";

// ─── Unit status: fleeing, destroyed, standard lost ─────────────────────────

/** @returns {Record<string, import("../types").UnitStatus>} */
export function getUnitStatuses() {
  return load(KEYS.unitStatus, {});
}

/**
 * @param {string} unitId
 * @param {keyof import("../types").UnitStatus} flag
 * @param {boolean} on
 */
export function saveUnitStatus(unitId, flag, on) {
  const all = getUnitStatuses();
  all[unitId] = { ...all[unitId], [flag]: on };
  save(KEYS.unitStatus, all);
}

// ─── Blessings of the Lady ──────────────────────────────────────────────────

/**
 * The Blessing of the Lady as saved: whether the army prayed, and the
 * units that gained or lost it
 * @typedef {{ prayed?: boolean, gained?: string[], lost?: string[] }} SavedBlessing
 */

/** @returns {SavedBlessing | null} */
const loadBlessing = () =>
  load(KEYS.blessing, /** @type {SavedBlessing | null} */ (null));

/**
 * Whether the army knelt and prayed this game, or null if not chosen yet
 * @returns {boolean | null}
 */
export function getPrayed() {
  return loadBlessing()?.prayed ?? null;
}

/** @param {boolean} prayed */
export function savePrayed(prayed) {
  save(KEYS.blessing, { lost: [], ...load(KEYS.blessing, {}), prayed });
}

/** @returns {Set<string>} Exiles units that have gained the Blessing (Reclaimed Glory) */
export function getBlessingGained() {
  return new Set(loadBlessing()?.gained ?? []);
}

/** @param {string} unitId */
export function saveBlessingGained(unitId) {
  const ids = getBlessingGained();
  ids.add(unitId);
  save(KEYS.blessing, { ...load(KEYS.blessing, {}), gained: [...ids] });
}

/** @returns {Set<string>} units that have lost the Blessing this game */
export function getBlessingLost() {
  return new Set(loadBlessing()?.lost ?? []);
}

/**
 * @param {string} unitId
 * @param {boolean} lost
 */
export function saveBlessingLost(unitId, lost) {
  const ids = getBlessingLost();
  if (lost) ids.add(unitId);
  else ids.delete(unitId);
  save(KEYS.blessing, { ...load(KEYS.blessing, {}), lost: [...ids] });
}

/** @returns {Record<string, number>} blunted Lances: the width they reformed at */
export function getBlunted() {
  return load(KEYS.blunted, {});
}

/**
 * @param {string} unitId
 * @param {number | null} width - the Close Order width it reformed at, or
 *   null when it forms a Lance again
 */
export function saveBlunted(unitId, width) {
  const blunted = { ...getBlunted() };
  if (width == null) delete blunted[unitId];
  else blunted[unitId] = width;
  save(KEYS.blunted, blunted);
}

/** @returns {Record<string, number>} models lost this game, by unit id */
export function getCasualties() {
  return load(KEYS.casualties, {});
}

/**
 * @param {string} unitId
 * @param {number} lost
 */
export function saveCasualties(unitId, lost) {
  save(KEYS.casualties, { ...getCasualties(), [unitId]: lost });
}

/** The combat phase now: a unit is Disrupted only for the one it was set in */
function currentCombatPhase() {
  return `${getRound()}:${getIsOpponentTurn() ? "opponent" : "you"}`;
}

/** @returns {Set<string>} ids of units Disrupted in this combat phase */
export function getDisruptedUnits() {
  const saved = load(
    KEYS.disrupted,
    /** @type {{ phase: string, unitIds: string[] } | null} */ (null),
  );
  return new Set(saved?.phase === currentCombatPhase() ? saved.unitIds : []);
}

/**
 * @param {string} unitId
 * @param {boolean} disrupted
 */
export function saveDisrupted(unitId, disrupted) {
  const ids = getDisruptedUnits();
  if (disrupted) ids.add(unitId);
  else ids.delete(unitId);
  save(KEYS.disrupted, { phase: currentCombatPhase(), unitIds: [...ids] });
}

// ─── Abilities and spells in effect ─────────────────────────────────────────

/**
 * @typedef {{ id: string, source: "ability" | "spell", name: string,
 *   effect: string, ownerId: string, unitId: string,
 *   until: "turn" | "next-start" | "next-start-end" | "dispelled" | "moves" | "game",
 *   round: number, opponentTurn: boolean, moves?: true, all?: true,
 *   wholeUnit?: true, gaze?: number }} ActiveEffect -
 *   round and opponentTurn: the turn it was recorded in; moves: it
 *   changes how the unit moves (shown on the Movement and Charge panels);
 *   all: on every unit in the owner's range, not unitId alone;
 *   wholeUnit: on the unit its owner has joined too;
 *   gaze: the D6 it rolled on the Gaze of the Gods table
 */

/** @returns {ActiveEffect[]} */
export function getActiveEffects() {
  return load(KEYS.effects, []);
}

/** @param {ActiveEffect[]} effects */
export function saveActiveEffects(effects) {
  save(KEYS.effects, effects);
}

/**
 * Chaos Rewards taken this game, by unit id
 * @returns {Record<string, import("../parsers/chaos-rewards.js").TakenReward[]>}
 */
export function getChaosRewards() {
  return load(KEYS.chaosRewards, {});
}

/**
 * @param {string} unitId
 * @param {import("../parsers/chaos-rewards.js").TakenReward[]} taken
 */
export function saveChaosRewards(unitId, taken) {
  save(KEYS.chaosRewards, { ...getChaosRewards(), [unitId]: taken });
}

/**
 * What each unit rolled for its weapon this game (a Darkforged weapon),
 * by unit id
 * @returns {Record<string, number>}
 */
export function getWeaponRolls() {
  return load(KEYS.weaponRolls, {});
}

/**
 * @param {string} unitId
 * @param {number | null} roll - null takes it back
 */
export function saveWeaponRoll(unitId, roll) {
  const rolls = { ...getWeaponRolls() };
  if (roll) rolls[unitId] = roll;
  else delete rolls[unitId];
  save(KEYS.weaponRolls, rolls);
}

/**
 * The Sorcerous Ruse each Wizard rolled, by unit id
 * @returns {Record<string, number>}
 */
export function getRuses() {
  return load(KEYS.ruses, {});
}

/**
 * @param {string} unitId
 * @param {number} roll - 0: none
 */
export function saveRuse(unitId, roll) {
  save(KEYS.ruses, { ...getRuses(), [unitId]: roll });
}

/**
 * How often what changes a unit for the rest of the game has happened, by
 * unit id and item or rule
 * @returns {Record<string, Record<string, number>>}
 */
export function getTracked() {
  return load(KEYS.tracked, {});
}

/**
 * @param {string} unitId
 * @param {string} key - the item's or rule's (parsers/tracked.js)
 * @param {number} count
 */
export function saveTracked(unitId, key, count) {
  const all = getTracked();
  save(KEYS.tracked, { ...all, [unitId]: { ...all[unitId], [key]: count } });
}

/**
 * The rounds each single-use item and once-per-game rule was used in, by
 * unit id and item or rule
 * @returns {Record<string, Record<string, number[]>>}
 */
export function getUses() {
  return load(KEYS.uses, {});
}

/**
 * @param {string} unitId
 * @param {string} key - the item's or rule's (core/rules/spendables.js)
 * @param {number[]} rounds
 */
export function saveUses(unitId, key, rounds) {
  const all = getUses();
  save(KEYS.uses, { ...all, [unitId]: { ...all[unitId], [key]: rounds } });
}

/**
 * The Channelling dice each Wizard has left, by unit id
 * @returns {Record<string, number>}
 */
export function getChannelling() {
  return load(KEYS.channelling, {});
}

/** @param {string} unitId @param {number} dice */
export function saveChannelling(unitId, dice) {
  save(KEYS.channelling, { ...getChannelling(), [unitId]: dice });
}

/**
 * Your Arcane Magic ploys, in the order drawn
 * @returns {import("./types").DrawnPloy[]}
 */
export function getPloys() {
  return load(KEYS.ploys, []);
}

/** @param {import("./types").DrawnPloy[]} ploys */
export function savePloys(ploys) {
  save(KEYS.ploys, ploys);
}
