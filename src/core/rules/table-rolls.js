/**
 * Rolls on the Gaze of the Gods table: who may roll and when, those
 * recorded (effects: core/rules/effects.js), and what they change on the
 * model or unit that rolled. The same result twice counts twice
 */
import { findRule } from "../../data/special-rules.js";
import { ruleKey } from "../../utils/rules.js";
import { isCharacter } from "../../utils/unit-profile.js";
import { raised } from "./changes.js";
import { rulesOf } from "./characters.js";
import { activeEffects } from "./effects.js";
import { getUnitLd } from "./leadership.js";
import { trackedChanges } from "./tracked.js";

/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../../state.js").GameState} GameState */
/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */
/** @typedef {import("../../data/types").SpellChange} SpellChange */

export const GAZE = "gaze of the gods";

/** The table's rows @returns {import("../../data/types").RulesTable["rows"]} */
export const gazeRows = () =>
  (findRule(GAZE, null)?.phases ?? []).flatMap((p) =>
    typeof p === "object" ? (p.table?.rows ?? []) : [],
  );

/** What a recorded roll gives @param {ActiveEffect} e */
const rewardOf = (e) =>
  gazeRows().find((r) => r.roll === `${e.gaze}`)?.reward ?? {};

/**
 * What makes a unit roll in combat, from its army's rules: a character's
 * challenge won, a unit's trophy taken (Wolves of the Sea); null if nothing
 * @param {Unit} unit
 * @returns {string | null}
 */
export function gazeInCombat(unit) {
  const when = rulesOf(unit).find((r) => r.gazeWhen)?.gazeWhen;
  return (isCharacter(unit) ? when?.character : when?.unit) ?? null;
}

/**
 * Every recorded effect with a roll added: for the caller to save
 * @param {string} unitId
 * @param {number} roll
 * @param {GameState} game
 * @returns {ActiveEffect[]}
 */
export function withGazeRoll(unitId, roll, game) {
  const row = gazeRows().find((r) => r.roll === `${roll}`);
  if (!row?.reward) return game.activeEffects;
  const { statMods, until } = row.reward;
  const change = Object.entries(statMods ?? {}).map(([k, by]) => `+${by} ${k}`);
  // each has its own id, so that one can be taken off
  const last = Math.max(
    0,
    ...game.activeEffects
      .filter((e) => e.gaze && e.ownerId === unitId)
      .map((e) => Number(e.id.split(":").pop())),
  );
  return [
    ...game.activeEffects,
    {
      id: `gaze:${unitId}:${last + 1}`,
      source: "ability",
      gaze: roll,
      name: row.result,
      effect: change.join(", ") || "Stupidity (-1 Ld if already Stupid)",
      ownerId: unitId,
      unitId,
      until: until ?? "game",
      round: game.round,
      opponentTurn: game.isOpponentTurn,
    },
  ];
}

/**
 * The rules rolls have given, by unit id (Damned by Chaos: Stupidity)
 * @param {GameState} game
 * @returns {Record<string, string[]>}
 */
export function rulesFromRolls(game) {
  /** @type {Record<string, string[]>} */
  const gained = {};
  for (const e of activeEffects(game))
    if (e.gaze && rewardOf(e).rules) gained[e.unitId] = rewardOf(e).rules ?? [];
  return gained;
}

/**
 * What a unit's rolls change. A rule it already has is -1 Ld instead: every
 * time if it's the unit's own, else from the second
 * @param {Unit} unit
 * @param {GameState} game
 * @returns {SpellChange[]}
 */
export function rolledChanges(unit, game) {
  const has = new Set(
    unit.specialRules
      .filter((r) => !r.gained)
      .map((r) => ruleKey(r.displayName)),
  );
  return activeEffects(game)
    .filter((e) => e.gaze && e.unitId === unit.id)
    .flatMap((e) => {
      const { statMods, rules } = rewardOf(e);
      if (!rules)
        return [
          Object.fromEntries(
            Object.entries(statMods ?? {}).map(([k, by]) => [
              k.toLowerCase(),
              by,
            ]),
          ),
        ];
      const again = rules.every((name) => has.has(ruleKey(name)));
      rules.forEach((name) => has.add(ruleKey(name)));
      return again ? [{ ld: -1 }] : [];
    });
}

/**
 * A character's own changes, not their mount's: tracked for the game, and
 * rolled
 * @param {Unit} unit
 * @param {GameState} game
 */
export const ownChanges = (unit, game) => [
  ...trackedChanges(unit, game),
  ...(isCharacter(unit) ? rolledChanges(unit, game) : []),
];

/**
 * What a unit rolled for all its models, not their mounts
 * @param {Unit} unit
 * @param {GameState} game
 */
export const unitChanges = (unit, game) =>
  isCharacter(unit) ? [] : rolledChanges(unit, game);

/** The Leadership alone of some changes @param {SpellChange[]} changes */
export const ldOnly = (changes) =>
  changes.filter((c) => c.ld).map(({ ld }) => ({ ld }));

/**
 * A unit's own Leadership with what it rolled
 * @param {Unit} unit
 * @param {GameState} game
 */
export const ldNow = (unit, game) =>
  raised(getUnitLd(unit), rolledChanges(unit, game), "ld");
