/**
 * Victory Points from the scenario: Strategic Locations held at the end of a turn
 */
import {
  getScores,
  getRound,
  getIsOpponentTurn,
  getScenarioOptions,
} from "../../state.js";

/** Strategic Locations: VP for each location held at the end of a turn */
const STRATEGIC_LOCATION_VP = 30;

/**
 * Strategic locations (or objectives) held: yours this turn, and each
 * side's total, from the per-turn table on the Scoring step
 * Strategic Locations: 30 VP per location held at the end of each turn.
 * @returns {{ label: string, now: number, total: number, opponentTotal: number, vpEach: number | null } | null}
 */
export function locationsHeld() {
  const opts = getScenarioOptions();
  const sl = opts.strategicLocations;
  if (
    !opts.domination &&
    !opts.baggageTrains &&
    !sl.enabled &&
    !opts.specialFeatures
  )
    return null;
  const scores = getScores();
  const turn = getIsOpponentTurn() ? "opponent" : "you";
  const now = scores[getRound()]?.[turn]?.you ?? 0;
  /** @param {"you" | "opponent"} player */
  const totalFor = (player) =>
    Object.values(scores).reduce(
      (sum, round) =>
        sum + (round.you?.[player] ?? 0) + (round.opponent?.[player] ?? 0),
      0,
    );
  const total = totalFor("you");
  const opponentTotal = totalFor("opponent");
  return {
    label: sl.enabled ? "Strategic locations" : "Objectives",
    now,
    total,
    opponentTotal,
    vpEach: sl.enabled ? STRATEGIC_LOCATION_VP : null,
  };
}
