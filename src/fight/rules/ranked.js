/** How a unit stands in a fight: who's in its front rank and in contact,
 * who's behind, and its Rank Bonus as it loses models */
import { blockRanks, joinsRanks, lanceRanks } from "../../core/rules/ranks.js";

/** @typedef {import("../../core/types").Formation} Formation */
/** @typedef {{ front: number, contact: number, second: number, support: number }} Place */

/**
 * Models on the outside of a Lance, who all fight: not those between
 * others in a middle rank
 * @param {number[]} sizes - its ranks, front first
 */
export const outsideOf = (sizes) =>
  sizes.reduce(
    (sum, size, rank) =>
      sum + (rank > 0 && rank < sizes.length - 1 ? Math.min(size, 2) : size),
    0,
  );

/**
 * A unit's Rank Bonus with each number of models lost
 * @param {Formation | null | undefined} formation
 * @returns {number[]}
 */
export function rankBonusesOf(formation) {
  if (!formation || !inCombatOrder(formation)) return [0];
  const { mode, startModels, width, block } = formation;
  return Array.from({ length: startModels + 1 }, (_, lost) =>
    mode === "lance"
      ? lanceRanks(startModels - lost, formation).bonus
      : blockRanks(startModels - lost, width, formation, block).bonus,
  );
}

/**
 * Whether it's at least as wide as it's deep: a Marching Column has no Rank
 * Bonus, Close Order or Press of Battle
 * @param {Formation | null | undefined} formation
 */
export const inCombatOrder = (formation) =>
  !formation ||
  formation.mode === "lance" ||
  formation.width >= formation.ranks;

/**
 * The narrowest combat order: as wide as it's deep
 * @param {number} models
 */
export const squareOf = (models) => Math.ceil(Math.sqrt(models));

/**
 * How many places its front rank has, and the two ranks behind
 * @param {import("../../combat/types").CombatCard} card
 * @param {number} models - the unit's and the characters' in its ranks
 * @param {number | null} width
 */
function ranksOf(card, models, width) {
  const { formation } = card;
  if (formation?.mode === "lance")
    return {
      front: outsideOf(formation.rankSizes),
      across: Math.max(...formation.rankSizes),
      behind: [0, 0],
    };
  if (formation)
    return {
      front: formation.rankSizes[0],
      across: formation.rankSizes[0],
      // the places a big base covers aren't theirs
      behind: [1, 2].map(
        (r) =>
          (formation.rankSizes[r] ?? 0) -
          (formation.block && r < formation.block.ranks
            ? formation.block.files
            : 0),
      ),
    };
  const front = Math.min(models, width ?? models);
  return {
    front,
    across: front,
    behind: [1, 2].map((r) => Math.max(0, Math.min(front, models - r * front))),
  };
}

/**
 * Places for a unit and those with it. Characters and champions are in
 * front and in contact first; a character on a big base takes the places
 * it covers, one on a monster stands beside the unit
 * @param {{ card: import("../../combat/types").CombatCard, unit: import("../../types").Unit, joined: import("../../types").Unit[] }} of
 *   - joined: those who haven't retired
 * @param {{ champions: number, width: number | null, contact: number | null, press: boolean }} set
 *   - press: its second rank fights too
 * @returns {Place & { width: number, across: number }} the rank and file's
 *   place; width: all who may be in contact; across: how many models wide
 */
export function placesOf(
  { card, unit, joined },
  { champions, width, contact, press },
) {
  const inRanks = joined.filter((c) => joinsRanks(c, unit)).length;
  const covered = card.formation?.block?.files ?? 0;
  const { front, across, behind } = ranksOf(
    card,
    card.strength + inRanks,
    width,
  );
  const taken = champions + inRanks + covered;
  const rank = Math.max(0, Math.min(card.strength - champions, front - taken));
  const touching = Math.max(0, Math.min(rank, (contact ?? front) - taken));
  const left = card.strength - champions - rank;
  const presses =
    press && Boolean(card.formation) && inCombatOrder(card.formation);
  const second = presses ? Math.min(behind[0], left) : 0;
  // Skirmishers who can't reach the enemy stand behind those who do
  const skirmishing = card.formationNow === "skirmish";
  return {
    front: skirmishing ? touching : rank,
    contact: touching,
    second,
    support: Math.min(behind[presses ? 1 : 0], left - second),
    width: front,
    across,
  };
}
