/**
 * What a magic banner changes for the unit that carries it: everyone in it.
 * A unit a Battle Standard Bearer has joined carries his banner too. Nothing
 * once the standard, or its bearer, is lost
 */
import { casualtiesOf } from "./casualties.js";

/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../../data/types").SpellChange} SpellChange */

/**
 * The characteristics a unit's banners change, each banner once
 * @param {{ host: Unit, joined: Unit[] }} group - the unit and everyone in it
 * @param {import("../../state.js").GameState} game
 * @returns {{ name: string, change: SpellChange }[]}
 */
export function bannersOf({ host, joined }, game) {
  const banners = [host, ...joined]
    .filter(
      (m) =>
        !game.unitStatuses[m.id]?.standardLost &&
        !casualtiesOf(m, {}, game).destroyed,
    )
    .flatMap((m) => m.magicItems ?? [])
    .filter((item) => item.type === "banner" && item.statMods);
  return [...new Map(banners.map((b) => [b.name, b])).values()].map((b) => ({
    name: b.name,
    change: Object.fromEntries(
      Object.entries(b.statMods ?? {}).map(([k, by]) => [k.toLowerCase(), by]),
    ),
  }));
}

/**
 * Only what they change
 * @param {Parameters<typeof bannersOf>[0]} group
 * @param {import("../../state.js").GameState} game
 * @returns {SpellChange[]}
 */
export const bannerChanges = (group, game) =>
  bannersOf(group, game).map((b) => b.change);
