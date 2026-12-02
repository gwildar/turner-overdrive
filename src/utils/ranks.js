/**
 * Ranks and Rank Bonus (rulebook p. 151, troop type table p. 105).
 *
 * A unit claims +1 combat result for each extra rank behind the first, up
 * to its troop type's maximum. A rank only counts if it has at least the
 * troop type's "models per rank" (an incomplete rear rank counts if it has
 * that many). Horde raises the maximum by one (p. 171). Skirmishers (p. 185)
 * and Disrupted units claim no Rank Bonus.
 */
import { hasRule } from "../helpers.js";
import { isCharacter } from "./characters.js";
import { formationNow, formationsOf } from "./formations.js";

/** Models a rank needs to count, and the maximum Rank Bonus, by troop type */
/** @type {Record<string, { perRank: number, max: number }>} */
const TROOP_RANKS = {
  RI: { perRank: 5, max: 2 }, // Regular Infantry
  HI: { perRank: 4, max: 2 }, // Heavy Infantry
  MI: { perRank: 3, max: 2 }, // Monstrous Infantry
  LC: { perRank: 5, max: 1 }, // Light Cavalry
  HC: { perRank: 4, max: 1 }, // Heavy Cavalry
  MCa: { perRank: 3, max: 1 }, // Monstrous Cavalry
  WB: { perRank: 5, max: 1 }, // War Beasts
  LCh: { perRank: 3, max: 1 }, // Light Chariots
  // Swarms, Heavy Chariots, monsters and war machines: no Rank Bonus
};

/** Character markers in a troopType list, not the troop type itself */
const CHARACTER_MARKERS = new Set(["Ch", "NCh"]);

/**
 * A model's troop type ("RI", "HC"…), ignoring the character marker
 * @param {import("../types").Unit} unit
 * @returns {string | null}
 */
export function troopTypeOf(unit) {
  const types = unit.stats?.[0]?.troopType ?? [];
  return types.find((t) => !CHARACTER_MARKERS.has(t)) ?? null;
}

const INFANTRY = new Set(["RI", "HI", "MI"]);
const CAVALRY = new Set(["LC", "HC", "MCa"]);

/**
 * How a model fights: "infantry", "cavalry" or null (monsters, chariots…).
 * A character's mount decides it: on a horse or pegasus, cavalry.
 * @param {import("../types").Unit} unit
 */
function fightsAs(unit) {
  const type = (unit.mount ? unit.mount.troopType : troopTypeOf(unit)) ?? "";
  if (INFANTRY.has(type)) return "infantry";
  if (CAVALRY.has(type)) return "cavalry";
  return null;
}

/**
 * Whether a joined character takes a place in the unit's ranks: when it
 * fights the same way (on foot with infantry, mounted with cavalry).
 * Characters on monsters or chariots don't.
 * @param {import("../types").Unit} character
 * @param {import("../types").Unit} unit
 */
export function joinsRanks(character, unit) {
  const way = fightsAs(character);
  return way !== null && way === fightsAs(unit);
}

/**
 * What a unit needs to claim a Rank Bonus, or null if it can't: models per
 * rank and the maximum bonus (Horde +1), and whether it may form a Lance.
 * @param {import("../types").Unit} unit
 * @returns {{ perRank: number, max: number, horde: boolean, canLance: boolean } | null}
 */
export function rankRules(unit) {
  if (isCharacter(unit)) return null;
  // Skirmishers claim no Rank Bonus (p.185)
  if (formationNow(unit) === "skirmish") return null;
  const table = TROOP_RANKS[troopTypeOf(unit) ?? ""];
  if (!table) return null;
  const horde = hasRule(unit, "horde");
  return {
    perRank: table.perRank,
    max: table.max + (horde ? 1 : 0),
    horde,
    canLance: formationsOf(unit).includes("lance"),
  };
}

/**
 * Ranks and Rank Bonus for a block of models at a width
 * @param {number} models
 * @param {number} width - models per rank
 * @param {{ perRank: number, max: number }} rules
 */
export function rankBonus(models, width, { perRank, max }) {
  if (models <= 0 || width <= 0) return { ranks: 0, counting: 0, bonus: 0 };
  const full = Math.floor(models / width);
  const rear = models % width;
  const ranks = full + (rear > 0 ? 1 : 0);
  const counting = width < perRank ? 0 : full + (rear >= perRank ? 1 : 0);
  return { ranks, counting, bonus: Math.max(0, Math.min(counting - 1, max)) };
}

/**
 * Models in each rank of a block at a width, front first
 * @param {number} models
 * @param {number} width
 */
export function rankSizes(models, width) {
  const sizes = [];
  for (let left = models; left > 0; left -= width)
    sizes.push(Math.min(width, left));
  return sizes;
}

/**
 * Ranks and Rank Bonus with a big base in the middle (a Cauldron of Blood,
 * a Screaming Bell): it fills block.files places in each of the first
 * block.ranks ranks and the rank and file fill the rest, front to back.
 * Its ranks are there even if the models run out. Its places aren't
 * models of the unit's troop type (FAQ: the majority's troop type decides
 * the Rank Bonus), so a rank counts only with enough rank and file of its
 * own, and the bonus is +1 for each such rank behind the first.
 * @param {number} models - rank and file (and characters in the ranks)
 * @param {number} width
 * @param {{ perRank: number, max: number }} rules
 * @param {import("../types").Footprint | null} block
 * @returns {{ sizes: number[], ranks: number, counting: number, bonus: number }}
 */
export function blockRanks(models, width, { perRank, max }, block) {
  /** @type {number[]} places in each rank */
  const sizes = [];
  /** @type {number[]} rank and file in each rank */
  const inRank = [];
  if (width > 0)
    for (let r = 0, left = models; left > 0 || r < (block?.ranks ?? 0); r++) {
      const inBlock = block && r < block.ranks ? block.files : 0;
      const taken = Math.max(0, Math.min(width - inBlock, left));
      left -= taken;
      sizes.push(taken + inBlock);
      inRank.push(taken);
    }
  const counts = inRank.map((n) => width >= perRank && n >= perRank);
  return {
    sizes,
    ranks: sizes.length,
    counting: counts.filter(Boolean).length,
    bonus: Math.min(counts.slice(1).filter(Boolean).length, max),
  };
}

/**
 * A Lance (Forces of Fantasy p. 110): ranks of 1, 2, 3… models. It claims
 * +1 for each rank with enough models for its troop type (so the front
 * ranks rarely count), up to the troop type's maximum. "complete" ranks
 * are those with their full count: a blunted Lance reforms that many wide.
 * @param {number} models
 * @param {{ perRank: number, max: number }} rules
 */
export function lanceRanks(models, { perRank, max }) {
  const sizes = [];
  for (let n = 1, left = models; left > 0; n++) {
    sizes.push(Math.min(n, left));
    left -= n;
  }
  const counting = sizes.filter((size) => size >= perRank).length;
  const complete = sizes.filter((size, i) => size === i + 1).length;
  return {
    sizes,
    ranks: sizes.length,
    counting,
    complete,
    bonus: Math.min(counting, max),
  };
}

/**
 * The fewest models that claim +1, and how wide they must be: two ranks
 * of perRank, or with a big base perRank beside it (xx ▮▮▮ xxx)
 * @param {{ perRank: number, max: number }} rules
 * @param {import("../types").Footprint | null} [block]
 * @returns {{ models: number, width: number }}
 */
export function firstBonus(rules, block = null) {
  const width = rules.perRank + (block?.files ?? 0);
  for (let models = 1; ; models++)
    if (blockRanks(models, width, rules, block).bonus > 0)
      return { models, width };
}

/**
 * Casualties a unit can take before its bonus drops, or null when it has
 * none to lose
 * @param {number} models
 * @param {(models: number) => number} bonusAt - the bonus at a model count
 */
export function casualtiesBefore(models, bonusAt) {
  const now = bonusAt(models);
  if (now === 0) return null;
  let lost = 0;
  while (models - lost - 1 > 0 && bonusAt(models - lost - 1) === now) lost++;
  return lost;
}

/**
 * The widest the block can be and still claim its best Rank Bonus (more
 * models fighting for the same combat result)
 * @param {number} models
 * @param {{ perRank: number, max: number }} rules
 * @param {import("../types").Footprint | null} [block] - a big base in it
 */
export function widestAtBestBonus(models, rules, block = null) {
  const best = blockRanks(models, rules.perRank, rules, block).bonus;
  let widest = rules.perRank;
  for (let w = rules.perRank; w <= models; w++)
    if (blockRanks(models, w, rules, block).bonus === best) widest = w;
  return widest;
}
