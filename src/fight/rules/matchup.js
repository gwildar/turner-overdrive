/**
 * Two units set up to fight: what the player starts from and may choose,
 * and the two sides it makes
 */
import { canBeJoined, joinBlockers } from "../../core/rules/characters.js";
import { formationNow, formationsOf } from "../../core/rules/formations.js";
import { isCharacter } from "../../utils/unit-profile.js";
import { baseOf } from "./base.js";
import { inContact } from "./contact.js";
import { oddsOf } from "./odds.js";
import { ownGame } from "./own-game.js";
import { optionsOf, sideOf } from "./side.js";

/** @typedef {import("../../types").Army} Army */
/** @typedef {import("../../types").Unit} Unit */
/** @typedef {import("../types").Choice} Choice */
/** @typedef {import("../types").Charge} Charge */

/**
 * A unit as its player has set it up: its formation, its width and the
 * characters with it
 * @param {Army} army
 * @param {Unit} unit
 * @param {Pick<import("../../state.js").GameState, "formations" | "formationModes" | "characterAssignments">} game
 * @returns {Choice}
 */
export const startingChoice = (army, unit, game) => ({
  unitId: unit.id,
  charIds: army.units
    .filter((u) => game.characterAssignments[u.id] === unit.id)
    .map((u) => u.id),
  weapon: null,
  charWeapons: {},
  mode: game.formationModes[unit.id] ?? null,
  width: game.formations[unit.id] ?? null,
  contact: null,
  duellist: null,
  retired: null,
  bsbNear: false,
  generalNear: false,
});

/** The unit chosen @param {Army} army @param {Choice} choice */
export const unitOf = (army, { unitId }) =>
  army.units.find((u) => u.id === unitId) ?? army.units[0];

/** Those who may stand with a unit, and those who do
 * @param {Army} army @param {Choice} choice */
function mayStandWith(army, choice) {
  const unit = unitOf(army, choice);
  if (isCharacter(unit)) return [];
  return army.units.filter(
    (u) =>
      choice.charIds.includes(u.id) ||
      (isCharacter(u) && canBeJoined(unit) && !joinBlockers(u, unit).length),
  );
}

/**
 * What a player may choose for their unit
 * @param {Army} army
 * @param {Choice} choice
 * @param {number} charged - inches it charged, 0 when it didn't
 */
export function choicesFor(army, choice, charged) {
  const unit = unitOf(army, choice);
  const formationModes = choice.mode ? { [unit.id]: choice.mode } : {};
  const options = optionsOf(army, choice, charged);
  const isAlone = (unit.strength ?? 1) + choice.charIds.length < 2;
  return {
    ...options,
    // no rear ranks to hide in
    mayRetire: isAlone ? [] : options.duellists,
    characters: mayStandWith(army, choice),
    formations: formationsOf(unit),
    formation: formationNow(unit, ownGame({ formationModes })),
    hasGeneral: army.units.some((u) => u.isGeneral),
    hasBsb: army.units.some((u) => u.isBSB),
  };
}

/**
 * What one side knows of the charge
 * @param {[Unit, Unit]} units
 * @param {Charge} charge
 * @param {0 | 1} n
 * @returns {import("../types").Situation}
 */
const situationOf = (units, { charger, inches }, n) => ({
  charged: charger === n ? inches : 0,
  wasCharged: charger !== n,
  enemy: units[n ? 0 : 1],
});

/**
 * The fight as set up, and its odds for the first side
 * @param {[Army, Army]} armies
 * @param {[Choice, Choice]} choices
 * @param {Charge} charge
 */
export function matchup(armies, choices, charge) {
  /** @type {[Unit, Unit]} */
  const units = [unitOf(armies[0], choices[0]), unitOf(armies[1], choices[1])];
  /** @param {0 | 1} n @param {number | null} contact */
  const build = (n, contact) =>
    sideOf(
      armies[n],
      { ...choices[n], contact },
      situationOf(units, charge, n),
    );
  // how wide each stands decides who reaches the enemy
  const plain = [build(0, null), build(1, null)];
  /** @param {0 | 1} n */
  const touching = (n) => {
    const { width, across } = plain[n];
    const { contact } = choices[n];
    if (contact !== null) return Math.min(contact, width);
    // all of a Lance's outside fights
    if (width !== across) return width;
    return inContact(
      { width, base: baseOf(units[n]) },
      { width: plain[n ? 0 : 1].across, base: baseOf(units[n ? 0 : 1]) },
    );
  };
  const contacts = /** @type {const} */ ([touching(0), touching(1)]);
  const made = [build(0, contacts[0]), build(1, contacts[1])];
  return {
    sides: made.map((m, n) => ({ ...m, contact: contacts[n] })),
    odds: oddsOf([made[0].side, made[1].side]),
  };
}
