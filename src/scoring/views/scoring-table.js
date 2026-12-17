import { formatDuration } from "../../utils/format.js";

/**
 * What a row's score cells are drawn from
 * @typedef {{ r: number, turn: "you" | "opponent",
 *   s: import("../../state/types").TurnScore, isCurrent: boolean, isFuture: boolean,
 *   scoreOptions: number[], noObjectives: boolean }} ScoreCellsArgs
 */

/**
 * What the scenario scores: nothing (only turn times), its Strategic
 * Locations, or objectives (0 to 4 a turn)
 * @param {import("../../state/types").ScenarioOptions} scenarioOpts
 */
function scoringOf(scenarioOpts) {
  const slOpts = scenarioOpts.strategicLocations;
  const noObjectives =
    !scenarioOpts.domination &&
    !scenarioOpts.baggageTrains &&
    !slOpts.enabled &&
    !scenarioOpts.specialFeatures;
  const maxScore = slOpts.enabled ? slOpts.count : 4;
  return {
    noObjectives,
    scoreOptions: Array.from({ length: maxScore + 1 }, (_, i) => i),
    scoreLabel: noObjectives
      ? "Turn Times"
      : slOpts.enabled
        ? `Strategic Locations (${slOpts.count})`
        : "Strategic Objectives",
  };
}

/**
 * Renders the score/time table shared between the scoring panel and game-over screen.
 *
 * @param {object} opts
 * @param {import("../../state/types").Scores} opts.scores - from getScores()
 * @param {number} opts.round           - current round
 * @param {import("../../state/types").FirstTurn} opts.firstTurn - "you" | "opponent"
 * @param {"you" | "opponent" | null} opts.turnKey - active turn for highlighting;
 *                                        null on game-over (no active turn)
 * @param {import("../../state/types").Timings} opts.timings - from getTimings()
 * @param {number|null} opts.deploymentTime - ms
 * @param {import("../../state/types").ScenarioOptions} opts.scenarioOpts - from getScenarioOptions()
 * @param {(cells: ScoreCellsArgs) => string} opts.renderScoreCells
 *   Called per data row. Returns HTML string for the score columns (empty
 *   string when noObjectives).
 *
 * @returns {{ html: string, totalYou: number, totalOpponent: number,
 *             noObjectives: boolean, scoreLabel: string, scoreOptions: number[] }}
 */
export function renderScoreTable({
  scores,
  round,
  firstTurn,
  turnKey,
  timings,
  deploymentTime,
  scenarioOpts,
  renderScoreCells,
}) {
  const { noObjectives, scoreOptions, scoreLabel } = scoringOf(scenarioOpts);
  /** @type {("you" | "opponent")[]} */
  const turnsInOrder =
    firstTurn === "opponent" ? ["opponent", "you"] : ["you", "opponent"];

  // every turn played, in order: round 1's first turn, its second, …
  const turns = Array.from({ length: round }, (_, i) => i + 1).flatMap((r) =>
    turnsInOrder.map((turn) => ({
      r,
      turn,
      s: scores[r]?.[turn] || { you: 0, opponent: 0 },
    })),
  );
  const totalYou = turns.reduce((sum, { s }) => sum + s.you, 0);
  const totalOpponent = turns.reduce((sum, { s }) => sum + s.opponent, 0);

  /**
   * @param {{ r: number, turn: "you" | "opponent",
   *   s: import("../../state/types").TurnScore }} row
   */
  const turnRow = ({ r, turn, s }) => {
    const isCurrent = turnKey !== null && r === round && turn === turnKey;
    const isFuture =
      turnKey !== null &&
      r === round &&
      turnsInOrder.indexOf(turn) > turnsInOrder.indexOf(turnKey);
    const turnMs = Object.values(timings[r]?.[turn] || {}).reduce(
      (a, b) => a + b,
      0,
    );
    return `<tr class="${isCurrent ? "bg-wh-accent/5" : ""}">
            <td class="px-3 py-2 text-wh-muted font-mono">${turn === turnsInOrder[0] ? r : ""}</td>
            <td class="px-3 py-2 text-wh-muted italic text-xs capitalize">${turn === "you" ? "Yours" : "Opponent's"}</td>
            ${renderScoreCells({ r, turn, s, isCurrent, isFuture, scoreOptions, noObjectives })}
            <td class="px-3 py-2 font-mono text-xs">${turnMs > 0 ? formatDuration(turnMs) : "—"}</td>
          </tr>`;
  };

  const html = `
    <div class="overflow-hidden border border-wh-border rounded-lg">
      <table class="w-full text-sm text-left">
        ${tableHead(noObjectives)}
        <tbody class="divide-y divide-wh-border">
          ${deploymentRow(deploymentTime, noObjectives)}
          ${turns.map(turnRow).join("")}
        </tbody>
        ${noObjectives ? "" : totalsFoot(totalYou, totalOpponent)}
      </table>
    </div>
  `;

  return {
    html,
    totalYou,
    totalOpponent,
    noObjectives,
    scoreLabel,
    scoreOptions,
  };
}

/** @param {boolean} noObjectives - only times: no You / Opp columns */
function tableHead(noObjectives) {
  return `<thead class="bg-wh-card text-wh-muted uppercase tracking-wider border-b border-wh-border">
          <tr>
            <th class="px-3 py-2 font-semibold">Rd</th>
            <th class="px-3 py-2 font-semibold">Turn</th>
            ${noObjectives ? "" : `<th class="px-3 py-2 font-semibold text-wh-accent">You</th><th class="px-3 py-2 font-semibold text-wh-red">Opp</th>`}
            <th class="px-3 py-2 font-semibold">Time</th>
          </tr>
        </thead>`;
}

/**
 * Round 0: how long deployment took, if it was timed
 * @param {number | null} deploymentTime - ms
 * @param {boolean} noObjectives
 */
function deploymentRow(deploymentTime, noObjectives) {
  if (deploymentTime === null) return "";
  return `<tr>
          <td class="px-3 py-2 text-wh-muted font-mono">0</td>
          <td class="px-3 py-2 text-wh-muted italic text-xs">Deployment</td>
          ${noObjectives ? "" : `<td class="px-3 py-2 text-wh-text">—</td><td class="px-3 py-2 text-wh-text">—</td>`}
          <td class="px-3 py-2 font-mono text-xs">${formatDuration(deploymentTime)}</td>
        </tr>`;
}

/**
 * @param {number} totalYou
 * @param {number} totalOpponent
 */
function totalsFoot(totalYou, totalOpponent) {
  return `<tfoot class="bg-wh-card border-t border-wh-border font-bold">
          <tr>
            <td class="px-3 py-2 text-wh-muted" colspan="2">Total</td>
            <td class="px-3 py-2 text-wh-accent">${totalYou}</td>
            <td class="px-3 py-2 text-wh-red">${totalOpponent}</td>
            <td class="px-3 py-2"></td>
          </tr>
        </tfoot>`;
}
