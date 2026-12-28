/**
 * What an army has to spend over a game: its single-use items, its
 * once-per-game rules and its Wizards' Channelling dice, and what's left
 * of each
 */
import { RUSES } from "../../data/magic-items/ruses.js";
import { ruleKey } from "../../utils/rules.js";
import { casualtiesOf } from "./casualties.js";
import { ploysLeft, usesPloys } from "./ploys.js";
import { rulesOf } from "./characters.js";

/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../../types").Army} Army */
/** @typedef {import("../../state.js").GameState} GameState */
/** @typedef {import("../types").Spendable} Spendable */

/** Whose the army's own uses are saved as */
export const ARMY = "army";

/**
 * Whether an effect on the Command step is a use of this (a potion drunk, a
 * Waaagh! passed)
 * @param {string} unitId
 * @param {string} name
 */
export const isUseOf =
  (unitId, name) => (/** @type {import("../../state.js").ActiveEffect} */ e) =>
    e.source === "ability" && e.ownerId === unitId && e.name.startsWith(name);

/**
 * The rounds something was used in: as its button recorded, and as the
 * Command step did
 * @param {string} unitId
 * @param {string} name
 * @param {GameState} game
 */
const usedIn = (unitId, name, game) =>
  [
    ...(game.uses[unitId]?.[ruleKey(name)] ?? []),
    ...game.activeEffects.filter(isUseOf(unitId, name)).map((e) => e.round),
  ].sort((a, b) => a - b);

/**
 * @param {string} unitId
 * @param {string} name
 * @param {GameState} game
 * @param {number} [total]
 * @returns {Spendable}
 */
const spendable = (unitId, name, game, total = 1) => ({
  unitId,
  key: ruleKey(name),
  name,
  total,
  used: usedIn(unitId, name, game).slice(0, total),
});

/**
 * A unit's items, as things to spend
 * @param {string} unitId
 * @param {import("../../types").ResolvedMagicItem[]} items
 * @param {GameState} game
 */
export const spendablesFor = (unitId, items, game) =>
  items.map((i) => ({
    ...spendable(unitId, i.name, game, i.count),
    // what a ruse does: it's rolled for, so not one its player chose
    note: RUSES.find((r) => r.name === i.name)?.effect,
  }));

/**
 * What a unit has to spend: its items, then its rules
 * @param {Unit} unit
 * @param {GameState} game
 * @returns {Spendable[]}
 */
export function spendablesOf(unit, game) {
  const items = spendablesFor(
    unit.id,
    (unit.magicItems ?? []).filter((i) => i.singleUse || i.oncePerGame),
    game,
  );
  const rules = rulesOf(unit).flatMap(({ displayName, oncePerGame: once }) => {
    if (!once || (once === "general" && !unit.isGeneral)) return [];
    if (Array.isArray(once))
      return once.map((use) =>
        spendable(unit.id, `${displayName}: ${use}`, game),
      );
    return [spendable(once === "army" ? ARMY : unit.id, displayName, game)];
  });
  const seen = new Set();
  return [...items, ...rules].filter(
    ({ key }) => !seen.has(key) && seen.add(key),
  );
}

/**
 * The army's units that are left, each with what it has to spend; the
 * army's own first
 * @param {Army} army
 * @param {GameState} game
 * @returns {{ unit: Unit | null, spendables: Spendable[] }[]}
 */
export function armySpendables(army, game) {
  /** @type {Map<string, Spendable>} */
  const shared = new Map();
  const units = left(army, game).map((unit) => ({
    unit,
    spendables: spendablesOf(unit, game).filter((s) => {
      if (s.unitId === ARMY) shared.set(s.key, s);
      return s.unitId !== ARMY;
    }),
  }));
  return [{ unit: null, spendables: [...shared.values()] }, ...units].filter(
    ({ spendables }) => spendables.length,
  );
}

/** Its units that aren't destroyed @param {Army} army @param {GameState} game */
const left = (army, game) =>
  army.units.filter((u) => !casualtiesOf(u, {}, game).destroyed);

/**
 * The Wizards with a pool of Channelling dice, and what's left in it; none
 * if the game doesn't use them
 * @param {Army} army
 * @param {GameState} game
 */
export const channellers = (army, game) =>
  game.scenarioOptions.winds === "channelling"
    ? left(army, game)
        .filter((u) => u.wizardLevel)
        .map((unit) => ({ unit, dice: game.channelling[unit.id] ?? 0 }))
    : [];

/**
 * Whether there are ploys or Channelling dice to add before the game
 * @param {Army} army
 * @param {GameState} game
 */
export const hasWindsSetup = (army, game) =>
  usesPloys(game) || channellers(army, game).length > 0;

/**
 * What the army has left: its Channelling dice or ploys, and its items and rules not
 * used yet; null for what it never had
 * @param {Army} army
 * @param {GameState} game
 */
export function leftToSpend(army, game) {
  const pools = channellers(army, game);
  const all = armySpendables(army, game).flatMap((u) => u.spendables);
  return {
    ploys: usesPloys(game) ? ploysLeft(game) : null,
    dice: pools.length ? pools.reduce((n, p) => n + p.dice, 0) : null,
    uses: all.length
      ? all.reduce((n, s) => n + s.total - s.used.length, 0)
      : null,
  };
}
