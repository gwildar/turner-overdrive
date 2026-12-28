/**
 * Your Arcane Magic ploys: those drawn, those you can still draw, and the
 * one ploy a phase
 */
import { PLOYS, PLOYS_DRAWN } from "../../data/ploys.js";
import { PHASES, getAllSubPhases } from "../../phases.js";

/** @typedef {import("../../state.js").GameState} GameState */
/** @typedef {import("../../state/types").DrawnPloy} DrawnPloy */

/** Whether the game uses them @param {GameState} game */
export const usesPloys = (game) => game.scenarioOptions.winds === "ploys";

/** Those not used yet @param {GameState} game */
export const ploysLeft = (game) => game.ploys.filter((p) => !p.used).length;

/**
 * The ploys you can still draw; none once you have all six
 * @param {GameState} game
 */
export const ploysToDraw = ({ ploys }) =>
  ploys.length >= PLOYS_DRAWN
    ? []
    : PLOYS.filter(
        ({ roll, max = PLOYS_DRAWN }) =>
          ploys.filter((p) => p.roll === roll).length < max,
      );

/**
 * The phase being played
 * @param {GameState} game
 * @returns {NonNullable<DrawnPloy["used"]>}
 */
export function phaseNow({ round, isOpponentTurn, stepIndex }) {
  const phase = isOpponentTurn
    ? PHASES[stepIndex]
    : getAllSubPhases()[stepIndex]?.phase;
  return { round, opponentTurn: isOpponentTurn, phaseId: phase?.id ?? "" };
}

/**
 * Whether you've used your one ploy of this phase
 * @param {GameState} game
 */
export function ployUsedNow(game) {
  const now = phaseNow(game);
  return game.ploys.some(
    ({ used }) =>
      used?.round === now.round &&
      used.opponentTurn === now.opponentTurn &&
      used.phaseId === now.phaseId,
  );
}
