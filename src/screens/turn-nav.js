import { PHASES, getAllSubPhases } from "../phases.js";
import { getFirstTurn, getRound, recordCurrentPhaseTime } from "../state.js";
import { navigate } from "../navigate.js";

/**
 * Go to a step of your turn or your opponent's, recording the time spent
 * on this one. Crossing forward into the turn of whoever went first starts
 * a new round; going back out of it returns to the last.
 * @param {{ fromOpponent: boolean, toOpponent: boolean, index: number, back: boolean }} step
 *   index: a sub-phase index on your turn, a phase index on theirs
 */
export function goToStep({ fromOpponent, toOpponent, index, back }) {
  recordCurrentPhaseTime(fromOpponent);
  const firstIsOpponent = getFirstTurn() === "opponent";
  const crossing = fromOpponent !== toOpponent;
  const round =
    getRound() +
    (crossing && !back && toOpponent === firstIsOpponent ? 1 : 0) -
    (crossing && back && fromOpponent === firstIsOpponent ? 1 : 0);
  if (toOpponent) {
    navigate(`/opponent/${round}/${PHASES[index].id}`);
  } else {
    const { phase, subPhase } = getAllSubPhases()[index];
    navigate(`/game/${round}/${phase.id}/${subPhase.id}`);
  }
}
