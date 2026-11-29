import { PHASES } from "../phases.js";
import { getAllSubPhases } from "../phases.js";
import {
  getPhaseIndex,
  getRound,
  getFirstTurn,
  canGoBackToPreviousTurn,
  getStartTime,
  resetStartTime,
  recordCurrentPhaseTime,
  getDisplayMode,
  getScenarioOptions,
} from "../state.js";
import { renderGameHeader, bindGameHeader } from "./game-header.js";
import { renderChargeContext } from "../context/charge.js";
import { renderShootingContext } from "../context/shooting.js";
import {
  renderMagicItemsContext,
  renderVirtuesContext,
} from "../context/items.js";
import {
  renderSpecialRulesForPhase,
  renderMagicForPhase,
} from "../context/special-rules-context.js";
import {
  renderCombatWeaponsContext,
  renderDefensiveStatsContext,
} from "../context/combat-weapons.js";
import { renderScoringUI, bindScoringEvents } from "./scoring.js";
import { bindFormationControls } from "../context/formation.js";
import { renderArmyStatus, renderLossesPanel } from "../context/losses.js";
import { renderSpecialFeaturesTable } from "../context/scenario-context.js";
import { navigate } from "../navigate.js";
import { setStepInfo } from "../context/chips.js";
import { getCasters } from "../army.js";
import { firstVisibleSubPhaseIdx } from "./game.js";
import { getApp, renderScreen } from "./_app.js";

const allSubPhases = getAllSubPhases();

/**
 * @param {import("../types").Army} army
 */
export function renderOpponentTurnScreen(army) {
  renderScreen(() => {
    if (getStartTime() === null) {
      resetStartTime();
    }
    const opPhaseIdx = getPhaseIndex();
    const round = getRound();
    const phase = PHASES[opPhaseIdx];
    const isFirst = opPhaseIdx === 0;
    const isLast = opPhaseIdx === PHASES.length - 1;

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderGameHeader({ army, round, activePhaseIndex: opPhaseIdx, isOpponentTurn: true })}
  
        <!-- Main content -->
        <main class="flex-1 overflow-y-auto p-4">
          <div class="max-w-2xl mx-auto">
            <!-- Phase heading -->
            <div class="mb-4">
              <span class="text-xs uppercase tracking-wider text-wh-red">Opponent's Turn</span>
              <h2 class="text-2xl font-bold text-wh-text">${phase.name}</h2>
              <span class="text-xs text-wh-muted">Phase ${opPhaseIdx + 1} of ${PHASES.length}</span>
            </div>
  
            <!-- Contextual army info -->
            ${renderOpponentPhaseContext(army, phase)}
          </div>
        </main>
  
        <!-- Footer nav -->
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="prev-btn"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors
              ${
                isFirst && !canGoBackToPreviousTurn()
                  ? "bg-wh-card text-wh-muted cursor-not-allowed opacity-50"
                  : "bg-wh-card text-wh-text hover:bg-wh-border"
              }"
              ${isFirst && !canGoBackToPreviousTurn() ? "disabled" : ""}>
              ${isFirst && canGoBackToPreviousTurn() ? "&#8592; Your Turn" : "&#8592; Previous"}
            </button>
            <button id="next-btn"
              class="flex-1 py-3 rounded-lg font-bold text-lg transition-colors
              bg-wh-accent text-wh-bg hover:bg-wh-accent-dim">
              ${isLast ? "End Turn &#10226;" : "Next &#8594;"}
            </button>
          </div>
        </footer>
      </div>
    `;

    bindOpponentTurnActions(army);
  });
}

/**
 * @param {import("../types").Army} army
 * @param {import("../types").Phase} phase
 * @returns {string}
 */
function renderOpponentPhaseContext(army, phase) {
  // (rules and items as chips come to the opponent's turn later)
  setStepInfo(null);
  const lightweight = getDisplayMode() === "lightweight";
  let html = "";

  if (phase.id === "strategy" && getScenarioOptions().specialFeatures)
    html += renderSpecialFeaturesTable();

  if (!lightweight && phase.id === "movement") {
    html += `<details><summary class="text-sm font-bold text-wh-phase-combat mb-3">Charge Distances</summary>${renderChargeContext(army)}</details>`;
    // charge reactions: Stand & Shoot or Fire & Flee
    html += renderShootingContext(army, { chargeReaction: true });
  }
  // your units' defences, and their losses from shooting and magic
  if (phase.id === "shooting") html += renderDefensiveStatsContext(army);
  if (!lightweight && phase.id === "combat")
    html += renderCombatWeaponsContext(army);
  // assailment spells are on the combat cards, under whoever casts them
  if (phase.id === "scoring")
    html +=
      renderArmyStatus(army) + renderLossesPanel(army) + renderScoringUI(army);
  html += renderMagicItemsContext(army, phase.id, null);
  html += renderVirtuesContext(army, phase.id, null);
  html += renderSpecialRulesForPhase(army, phase);
  // Miscast table shown on opponent's turn only — your caster can miscast a dispel
  // attempt, or the opponent's caster can miscast. Not shown on your own turn since
  // the conjuration sub-phase already has the miscast reference.
  // (not in combat: spells and the Miscast table are on the combat cards)
  if (phase.id !== "scoring" && phase.id !== "combat")
    html += renderMagicForPhase(army, phase, getCasters(army).length > 0);

  return html;
}

/**
 * @param {import("../types").Army} army
 * @param {number} newPhaseIdx
 * @param {boolean} isOpponentTurn
 * @param {boolean} [isPrev]
 */
function recordAndNavigate(army, newPhaseIdx, isOpponentTurn, isPrev) {
  recordCurrentPhaseTime(true);
  if (!isOpponentTurn) {
    const newRound =
      isPrev && getFirstTurn() === "opponent"
        ? getRound() - 1
        : !isPrev && getFirstTurn() === "you"
          ? getRound() + 1
          : getRound();
    const { phase, subPhase } = allSubPhases[newPhaseIdx];
    navigate(`/game/${newRound}/${phase.id}/${subPhase.id}`);
  } else {
    navigate(`/opponent/${getRound()}/${PHASES[newPhaseIdx].id}`);
  }
}

/**
 * @param {import("../types").Army} army
 */
function bindOpponentTurnActions(army) {
  bindScoringEvents(army, renderOpponentTurnScreen);
  bindFormationControls(army, renderOpponentTurnScreen);

  document.getElementById("prev-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    if (idx > 0) {
      recordAndNavigate(army, idx - 1, true, true);
    } else if (canGoBackToPreviousTurn()) {
      recordAndNavigate(army, allSubPhases.length - 1, false, true);
    }
  });

  document.getElementById("next-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    if (idx < PHASES.length - 1) {
      recordAndNavigate(army, idx + 1, true, false);
    } else {
      recordAndNavigate(army, firstVisibleSubPhaseIdx(army), false, false);
    }
  });

  bindGameHeader();
}
