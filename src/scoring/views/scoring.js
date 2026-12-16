import { navigate } from "../../navigate.js";
import {
  getScores,
  updateScore,
  getRound,
  getIsOpponentTurn,
  getFirstTurn,
  getTimings,
  getDeploymentTime,
  getScenarioOptions,
} from "../../state.js";
import { renderScoreTable } from "./scoring-table.js";
import { panel } from "../../widgets/panel.js";
import { dataOf } from "../../dom.js";

/**
 * A score <select>'s options, with the current value chosen
 * @param {number[]} options
 * @param {number} current
 */
const scoreOptionsHtml = (options, current) =>
  options
    .map(
      (v) =>
        `<option value="${v}" ${current === v ? "selected" : ""}>${v}</option>`,
    )
    .join("");

/**
 * A past turn's score cells (you, opponent) in the table: the current
 * turn's as plain numbers (it's chosen above), later turns' as —, earlier
 * turns' as selects to correct them
 * @param {object} opts
 * @param {number} opts.r - the round
 * @param {"you" | "opponent"} opts.turn - whose turn
 * @param {{ you: number, opponent: number }} opts.s - its scores
 * @param {boolean} opts.isCurrent
 * @param {boolean} opts.isFuture
 * @param {number[]} opts.scoreOptions
 * @param {boolean} opts.noObjectives
 */
function historyScoreCells({
  r,
  turn,
  s,
  isCurrent,
  isFuture,
  scoreOptions,
  noObjectives,
}) {
  if (noObjectives) return "";
  /** @param {"you" | "opponent"} player */
  const cell = (player) => {
    const val = s[player];
    if (isCurrent)
      return `<td class="px-3 py-2 text-wh-text font-bold">${val}</td>`;
    if (isFuture) return `<td class="px-3 py-2 text-wh-muted">—</td>`;
    return `<td class="px-3 py-2"><select data-hist-round="${r}" data-hist-turn="${turn}" data-hist-player="${player}" class="bg-wh-card border border-wh-border text-wh-text rounded px-1 py-0.5 text-sm outline-none focus:border-wh-accent transition-colors">${scoreOptionsHtml(scoreOptions, val)}</select></td>`;
  };
  return `${cell("you")}${cell("opponent")}`;
}

/**
 * This turn's scores, to choose
 * @param {number[]} scoreOptions
 * @param {{ you: number, opponent: number }} current
 */
function currentScoreSelects(scoreOptions, current) {
  /** @param {string} id @param {string} label @param {number} value */
  const select = (id, label, value) => `
        <div>
          <label class="block text-xs uppercase tracking-wider text-wh-muted mb-1">${label}</label>
          <select id="${id}" class="w-full bg-wh-card border border-wh-border text-wh-text rounded p-2 outline-none focus:border-wh-accent transition-colors">
            ${scoreOptionsHtml(scoreOptions, value)}
          </select>
        </div>`;
  return `<div class="grid grid-cols-2 gap-4 mb-6">${select("score-you", "Your Score", current.you)}${select("score-opponent", "Opponent Score", current.opponent)}
      </div>`;
}

/**
 * A bonus for a nominated enemy (Orion's Wild Hunt, Royal Clans)
 * @param {string} title
 * @param {string} text
 */
const vpNote = (title, text) => `
      <div class="mt-4 bg-wh-surface border border-wh-purple/30 rounded-lg p-3">
        <div class="text-xs font-semibold text-wh-purple mb-1">${title}</div>
        <div class="text-xs text-wh-muted">${text}</div>
      </div>`;

/**
 * The Victory Points an Army of Infamy's nominated enemy is worth
 * @type {Record<string, string>}
 */
const COMPOSITION_VP = {
  "orions-wild-hunt": vpNote(
    "Worthy of Kurnous",
    "+100 VP if the nominated model is slain, flees, or is fleeing at game end",
  ),
  "royal-clan": vpNote(
    "Striking a Grudge",
    "+75 VP if the nominated character is slain, has fled the battlefield or is fleeing at game end",
  ),
};

/**
 * The Scoring panel: this turn's scores, the table of every turn so far,
 * and End Game
 * @param {import("../../types").Army | null} [army]
 * @returns {string}
 */
export function renderScoringUI(army = null) {
  const scores = getScores();
  const round = getRound();
  const turnKey = getIsOpponentTurn() ? "opponent" : "you";
  const {
    html: tableHtml,
    noObjectives,
    scoreLabel,
    scoreOptions,
  } = renderScoreTable({
    scores,
    round,
    firstTurn: getFirstTurn(),
    turnKey,
    timings: getTimings(),
    deploymentTime: getDeploymentTime(),
    scenarioOpts: getScenarioOptions(),
    renderScoreCells: historyScoreCells,
  });
  const current = scores[round]?.[turnKey] || { you: 0, opponent: 0 };

  return `
    ${panel(
      "scoring",
      scoreLabel,
      `

      ${noObjectives ? "" : currentScoreSelects(scoreOptions, current)}

      ${tableHtml}

      ${(army?.composition && COMPOSITION_VP[army.composition]) || ""}

      <div class="mt-4 flex justify-end">
        <button id="end-game-btn"
          class="px-4 py-2 rounded-lg font-semibold text-sm bg-wh-card border border-wh-border text-wh-muted hover:border-wh-red hover:text-wh-red transition-colors">
          End Game
        </button>
      </div>
    `,
    )}
  `;
}

/**
 * @param {import("../../types").Army} army
 * @param {(army: import("../../types").Army) => void} renderCallback
 */
export function bindScoringEvents(army, renderCallback) {
  const round = getRound();
  const isOpponentTurn = getIsOpponentTurn();

  document.getElementById("score-you")?.addEventListener("change", (e) => {
    const select = /** @type {HTMLSelectElement} */ (e.target);
    updateScore(round, isOpponentTurn, "you", parseInt(select.value, 10));
    renderCallback(army);
  });

  document.getElementById("score-opponent")?.addEventListener("change", (e) => {
    const select = /** @type {HTMLSelectElement} */ (e.target);
    updateScore(round, isOpponentTurn, "opponent", parseInt(select.value, 10));
    renderCallback(army);
  });

  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-hist-round]")
  ).forEach((el) => {
    el.addEventListener("change", () => {
      const r = parseInt(dataOf(el, "histRound"), 10);
      const isOpp = el.dataset.histTurn === "opponent";
      const player = /** @type {"you" | "opponent"} */ (el.dataset.histPlayer);
      updateScore(r, isOpp, player, parseInt(el.value, 10));
      renderCallback(army);
    });
  });

  document.getElementById("end-game-btn")?.addEventListener("click", () => {
    navigate("/game-over");
  });
}
