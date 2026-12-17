/**
 * A unit's formation now: its width (Formations screen), the characters in
 * its ranks, casualties and disruption this game, and the Rank Bonus that
 * gives.
 */
import { currentGame } from "../../state.js";
import {
  rankRules,
  blockRanks,
  lanceRanks,
  joinsRanks,
  casualtiesBefore,
  widestAtBestBonus,
} from "./ranks.js";
import { formationNow } from "./formations.js";

/**
 * A big base in the middle of a unit's ranks (a Cauldron of Blood, a
 * Screaming Bell), from a joined character's mount: never wider than the
 * unit
 * @param {import("../../types").Unit[]} joined
 */
function bigBaseOf(joined) {
  const mount = joined.find((c) => c.mount?.footprint)?.mount;
  return mount?.footprint ? { name: mount.name, ...mount.footprint } : null;
}

/**
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} [joined] - characters with the unit
 * @param {{ atStart?: boolean }} [opts] - atStart: as deployed, before any
 *   casualties, disruption or blunting (the Formations screen)
 * @returns {import("../types").Formation | null} null for units that can't
 *   claim a Rank Bonus (monsters, war machines, skirmishers, characters)
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function formationOf(
  unit,
  joined = [],
  { atStart = false } = {},
  game = currentGame(),
) {
  const rules = rankRules(unit, game);
  if (!rules) return null;
  const charactersInRanks = joined.filter((c) => joinsRanks(c, unit)).length;
  const startModels = (unit.strength ?? 1) + charactersInRanks;
  // casualties come from the rank and file; characters aren't tracked
  const lost = atStart
    ? 0
    : Math.min(game.casualties[unit.id] ?? 0, unit.strength ?? 1);
  const models = startModels - lost;
  const disrupted = !atStart && game.disruptedUnits.has(unit.id);
  // the formation chosen: a unit that may form a Lance starts in one
  const formation = formationNow(unit, game);
  const chosen = formation === "lance" ? "lance" : "ranks";
  // a blunted Lance reformed into Close Order: that many wide from then on
  const bluntedWidth =
    !atStart && chosen === "lance" ? (game.blunted[unit.id] ?? null) : null;
  const mode = chosen === "lance" && bluntedWidth == null ? "lance" : "ranks";
  const block = mode === "ranks" ? bigBaseOf(joined) : null;
  const width = Math.max(
    bluntedWidth ?? game.formations[unit.id] ?? rules.perRank,
    block?.files ?? 1,
  );

  /** @type {(n: number) => number} */
  const bonusAt =
    mode === "lance"
      ? (n) => lanceRanks(n, rules).bonus
      : (n) => blockRanks(n, width, rules, block).bonus;
  const shape =
    mode === "lance"
      ? lanceRanks(models, rules)
      : blockRanks(models, width, rules, block);
  // a Lance of Unit Strength 5+ claims +1 combat result
  const perModel = unit.strength ? (unit.unitStrength ?? 0) / unit.strength : 0;
  const lanceBonus = mode === "lance" && models * perModel >= 5 ? 1 : 0;
  return {
    ...rules,
    formation,
    mode,
    blunted: bluntedWidth != null,
    width,
    startModels,
    models,
    lost,
    charactersInRanks,
    ranks: shape.ranks,
    rankSizes: shape.sizes,
    countingRanks: shape.counting,
    // a Lance's complete ranks: how wide it reforms if blunted
    completeRanks:
      mode === "lance" ? lanceRanks(models, rules).complete : shape.ranks,
    disrupted,
    bonus: disrupted ? 0 : shape.bonus,
    lanceBonus,
    casualtiesBeforeDrop: casualtiesBefore(models, bonusAt),
    widestAtBest: widestAtBestBonus(models, rules, block),
    block,
  };
}
