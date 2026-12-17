import { resumeGamePath } from "../resume.js";
import {
  getScores,
  getRound,
  getFirstTurn,
  getTimings,
  getDeploymentTime,
  resetGame,
  getScenarioOptions,
} from "../state.js";

import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { renderScoreTable } from "../scoring/views/scoring-table.js";
import {
  renderArmyStatus,
  renderLossesPanel,
} from "../scoring/views/losses.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import { panel } from "../widgets/panel.js";
import { screenFrame } from "../widgets/screen.js";

const GAME_OVER_HEADER = `        <header class="bg-wh-surface border-b border-wh-border p-3">
          <div class="flex items-center justify-between">
            <h1 class="text-lg font-bold text-wh-text mx-auto">Game Over</h1>
          </div>
        </header>
`;

const GAME_OVER_FOOTER = `  
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="back-btn-footer"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors bg-wh-card text-wh-text hover:bg-wh-border">
              &#8592; Back
            </button>
            <button id="new-game-btn"
              class="flex-1 py-3 rounded-lg font-bold text-lg transition-colors bg-wh-accent text-wh-bg hover:bg-wh-accent-dim">
              New Game &#10226;
            </button>
          </div>
        </footer>
`;

/**
 * Every turn's score and time, as played
 * @param {import("../state/types").ScenarioOptions} scenarioOpts
 */
const finalScoreTable = (scenarioOpts) =>
  renderScoreTable({
    scores: getScores(),
    round: getRound(),
    firstTurn: getFirstTurn(),
    turnKey: null,
    timings: getTimings(),
    deploymentTime: getDeploymentTime(),
    scenarioOpts,
    renderScoreCells({ s, noObjectives: noObj }) {
      if (noObj) return "";
      return `<td class="px-3 py-2 text-wh-text font-bold">${s.you}</td>
                  <td class="px-3 py-2 text-wh-text font-bold">${s.opponent}</td>`;
    },
  });

/**
 * @param {import("../types").Army} army
 */
export function renderGameOverScreen(army) {
  renderScreen(() => {
    const scenarioOpts = getScenarioOptions();
    const {
      html: tableHtml,
      totalYou,
      totalOpponent,
      noObjectives,
      scoreLabel,
    } = finalScoreTable(scenarioOpts);

    getApp().innerHTML = `
      ${screenFrame({
        header: GAME_OVER_HEADER,
        main: `
          <div class="max-w-2xl mx-auto">
            ${army ? `<div class="mb-6">${renderArmyStatus(army, { final: true })}${renderLossesPanel(army)}</div>` : ""}
            ${noObjectives ? "" : renderTotals(totalYou, totalOpponent)}
            ${panel("scoring", scoreLabel, tableHtml)}

            ${renderScenarioScoring(scenarioOpts, army)}
          </div>
        `,
        mainClass: "flex-1 overflow-y-auto p-4",
        footer: GAME_OVER_FOOTER,
      })}
    `;

    bindGameOverActions();
    if (army) {
      // the losses behind the score, open (and still correctable)
      document
        .querySelector('details[data-fold="losses"]')
        ?.setAttribute("open", "");
      bindFormationControls(army, () => renderGameOverScreen(army));
    }
  });
}

/**
 * Your total and the opponent's, side by side
 * @param {number} you
 * @param {number} opponent
 * @returns {string}
 */
function renderTotals(you, opponent) {
  /** @param {string} label @param {number} value @param {string} colour */
  const total = (label, value, colour) => `
    <div class="bg-wh-surface rounded-lg border border-wh-border p-4 text-center">
      <div class="text-xs uppercase tracking-wider text-wh-muted mb-1">${label}</div>
      <div class="text-4xl font-black ${colour}">${value}</div>
    </div>`;
  return `<div class="grid grid-cols-2 gap-4 mb-6">${total("Your Total", you, "text-wh-accent")}${total("Opponent Total", opponent, "text-wh-red")}</div>`;
}

/**
 * A two-column table: label | value (e.g. Condition | VP)
 * @param {[string, string | number][]} rows
 * @param {[string, string]} [headings]
 * @returns {string}
 */
function vpTable(rows, [left, right] = ["Condition", "VP"]) {
  return `
    <table class="w-full text-xs">
      <thead><tr class="text-left text-wh-muted">
        <th class="pb-1 pr-2 font-medium">${left}</th>
        <th class="pb-1 font-medium text-right">${right}</th>
      </tr></thead>
      <tbody>
        ${rows.map(([label, value]) => `<tr><td class="py-0.5 pr-2 text-wh-text">${label}</td><td class="py-0.5 font-mono text-wh-accent text-right">${value}</td></tr>`).join("")}
      </tbody>
    </table>`;
}

/**
 * @param {string} title
 * @param {string} body
 * @returns {string}
 */
function scenarioCard(title, body) {
  return `
    <div class="bg-wh-surface rounded-lg border border-wh-border p-4 mb-4">
      <h3 class="text-sm font-bold text-wh-text mb-2">${title}</h3>
      ${body}
    </div>`;
}

/**
 * Victory points for the scenario options in play, to score by hand
 * @param {import("../state/types").ScenarioOptions} opts
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderScenarioScoring(opts, army) {
  const cards = [];
  if (opts.baggageTrains)
    cards.push(
      scenarioCard(
        "Baggage Trains",
        vpTable([
          ["Control your supply train", 100],
          ["Destroy opponent's supply train", 250],
        ]),
      ),
    );
  if (opts.specialFeatures)
    cards.push(
      scenarioCard(
        "Special Features",
        vpTable([["Control the feature at game end", 200]]),
      ),
    );
  if (opts.domination) {
    // Unit Strength decides each quarter: your units, biggest first
    /** @type {[string, number][]} */
    const byStrength = army.units
      .slice()
      .sort((a, b) => (b.unitStrength ?? 0) - (a.unitStrength ?? 0))
      .map((u) => [u.name, u.unitStrength ?? 0]);
    cards.push(
      scenarioCard(
        "Domination",
        `<p class="text-wh-muted text-xs mb-2">Score each board quarter separately. Winner = higher Unit Strength (fleeing units don't count).</p>
        ${vpTable([
          ["Control a quarter", 100],
          ["2:1 US advantage in a quarter", "+50"],
          ["Opponent has 0 US in a quarter", "+100"],
        ])}
        <div class="border-t border-wh-border mt-3 pt-3">${vpTable(byStrength, ["Unit", "US"])}</div>`,
      ),
    );
  }
  return cards.join("");
}

function bindGameOverActions() {
  const goBack = () => navigate(resumeGamePath());

  document.getElementById("back-btn")?.addEventListener("click", goBack);
  document.getElementById("back-btn-footer")?.addEventListener("click", goBack);

  document.getElementById("new-game-btn")?.addEventListener("click", () => {
    resetGame();
    navigate("/");
  });
}
