/**
 * Where "carry on with the game" goes: the step saved in the browser, as
 * its position in the turn.
 */
import { PHASES, getAllSubPhases } from "./phases.js";
import { getIsOpponentTurn, getPhaseIndex, getRound } from "./state.js";

/** The saved step of your turn, as an index into today's steps */
export function savedStepIndex() {
  const steps = getAllSubPhases();
  const idx = getPhaseIndex();
  return idx >= 0 && idx < steps.length ? idx : steps.length - 1;
}

/** The URL of the game step to return to (your turn or the opponent's) */
export function resumeGamePath() {
  const round = getRound();
  if (getIsOpponentTurn()) {
    const phase = PHASES[getPhaseIndex()] ?? PHASES[0];
    return `/opponent/${round}/${phase.id}`;
  }
  const { phase, subPhase } = getAllSubPhases()[savedStepIndex()];
  return `/game/${round}/${phase.id}/${subPhase.id}`;
}
