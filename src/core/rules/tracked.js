/**
 * How often each thing that changes a unit for the rest of the game has
 * happened, and what that changes on its card
 */
import { trackedSources } from "../../parsers/tracked.js";

/**
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").Tracked[]}
 */
export const trackedOf = (unit, game) =>
  trackedSources(unit).map(({ key, name, tracks }) => ({
    key,
    name,
    tracks,
    count: tracks.fromWounds
      ? (game.casualties[unit.id] ?? 0)
      : (game.tracked[unit.id]?.[key] ?? 0),
  }));

/**
 * The changes to the unit's own characteristics so far, not its mount's:
 * -1 Toughness, twice, is -2
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} game
 * @returns {import("../../data/types").SpellChange[]}
 */
export const trackedChanges = (unit, game) =>
  trackedOf(unit, game)
    .filter(({ count, tracks }) => count && tracks.change)
    .map(({ count, tracks }) =>
      Object.fromEntries(
        Object.entries(tracks.change ?? {}).map(([k, by]) => [k, by * count]),
      ),
    );
