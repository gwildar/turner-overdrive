/**
 * Where "carry on with the game" goes: the step saved in the browser.
 *
 * The step is saved as its position in the turn. Before 5.1 the turn had
 * 14 steps; Combat Result, Break Test and Follow Up & Pursuit were then
 * folded into Choose & Fight, leaving 11. A game saved before that can
 * hold a position the turn no longer has, so those are read by the old
 * layout. (Position 10 was Combat Result then and is Scoring now: it's
 * read as Scoring.)
 */
import { PHASES, getAllSubPhases, subPhaseToIndex } from "./phases.js";
import { getIsOpponentTurn, getPhaseIndex, getRound } from "./state.js";

/** Steps 11–13 of the old 14-step turn, by position */
/** @type {Record<number, [string, string]>} */
const BEFORE_5_1 = {
  11: ["combat", "break-test"],
  12: ["combat", "pursuit"],
  13: ["scoring", "scoring"],
};

/** The saved step of your turn, as an index into today's steps */
export function savedStepIndex() {
  const steps = getAllSubPhases();
  const idx = getPhaseIndex();
  if (idx >= 0 && idx < steps.length) return idx;
  const old = BEFORE_5_1[idx];
  const migrated = old ? subPhaseToIndex(old[0], old[1]) : -1;
  return migrated >= 0 ? migrated : steps.length - 1;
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
