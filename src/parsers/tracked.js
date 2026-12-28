/**
 * Items and rules that change their bearer for the rest of the game (the
 * Armour of Dust's lost Toughness, the Axe of Men's Terror): which a unit
 * has, and the rules it has gained. The numbers they change are worked out
 * on its card (core/rules/tracked.js)
 */
import { ruleKey } from "../utils/rules.js";
import { derive } from "./derive.js";
import { resolveSpecialRules, CORE_RULESET } from "./resolve.js";

/**
 * What the unit has to keep track of, each under the key it's saved by. Not
 * a champion's: its card shows the whole unit's characteristics
 * @param {import("../types").Unit} unit
 * @returns {{ key: string, name: string, tracks: import("../data/types").Tracks }[]}
 */
export function trackedSources(unit) {
  return [
    ...(unit.magicItems ?? [])
      .filter((item) => !item.championOnly)
      .map(({ name, tracks }) => ({ name, tracks })),
    ...(unit.specialRules ?? []).map(({ displayName, tracks }) => ({
      name: displayName,
      tracks,
    })),
  ].flatMap(({ name, tracks }) =>
    tracks
      ? [{ key: ruleKey(name), name: name.replace(/^The /, ""), tracks }]
      : [],
  );
}

/**
 * The army with the rules its units have gained this game, in place
 * @param {import("../types").Army} army
 * @param {Record<string, Record<string, number>>} tracked - by unit id
 * @param {Record<string, string[]>} [rolled] - by unit id, those a table gave
 */
export function applyGainedRules(army, tracked, rolled = {}) {
  for (const unit of army.units) {
    const has = new Set(unit.specialRules.map((r) => ruleKey(r.displayName)));
    const gained = trackedSources(unit)
      .filter(({ key }) => tracked[unit.id]?.[key])
      .map(({ tracks }) => tracks.rules ?? "")
      .concat(rolled[unit.id] ?? [])
      .flatMap((names) => resolveSpecialRules(names, CORE_RULESET))
      .filter((r) => !has.has(ruleKey(r.displayName)))
      .map((r) => ({ ...r, gained: /** @type {const} */ (true) }));
    if (!gained.length) continue;
    unit.specialRules = [...unit.specialRules, ...gained];
    derive(unit);
  }
  return army;
}
