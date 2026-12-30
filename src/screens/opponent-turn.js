import { setPanelPhase } from "../widgets/panel.js";
import { currentGame } from "../state.js";
import { PHASES } from "../phases.js";
import { getAllSubPhases } from "../phases.js";
import {
  getPhaseIndex,
  getRound,
  canGoBackToPreviousTurn,
  getStartTime,
  resetStartTime,
  getScenarioOptions,
} from "../state.js";
import { renderGameHeader, bindGameHeader } from "./game-header.js";
import { renderChargeContext } from "../movement/views/charge.js";
import { renderShootingContext } from "../shooting/views/shooting.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { renderDefensiveStatsContext } from "../combat/views/your-units.js";
import {
  renderScoringUI,
  bindScoringEvents,
} from "../scoring/views/scoring.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import {
  renderArmyStatus,
  renderLossesPanel,
} from "../scoring/views/losses.js";
import { renderSpecialFeaturesTable } from "../widgets/special-features-table.js";
import { setStepInfo, resetCoverage } from "../core/views/chip-coverage.js";
import { armyLeft } from "../core/rules/army-losses.js";
import { opponentPhaseInfo } from "../core/rules/step-chips.js";
import { renderUnitsPanel } from "../steps/views/units-panel.js";
import { renderOpponentMagicPanel } from "../magic/views/magic.js";
import { firstVisibleSubPhaseIdx } from "./game.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { goToStep } from "./turn-nav.js";
import { screenFrame } from "../widgets/screen.js";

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
      ${screenFrame({
        header: renderGameHeader({
          army,
          round,
          activePhaseIndex: opPhaseIdx,
          isOpponentTurn: true,
        }),
        main: `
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
        `,
        mainClass: "flex-1 overflow-y-auto p-4",
        footer: navFooter({
          back:
            isFirst && canGoBackToPreviousTurn()
              ? "&#8592; Your Turn"
              : "&#8592; Previous",
          backDisabled: isFirst && !canGoBackToPreviousTurn(),
          next: isLast ? "End Turn &#10226;" : "Next &#8594;",
        }),
      })}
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
  let html = "";
  // your rules and items as chips on your units (the modal shows each)
  // (the destroyed only where losses are recorded)
  const left = armyLeft(army, currentGame());
  const info = opponentPhaseInfo(left, phase, currentGame());
  resetCoverage();
  setPanelPhase(phase.id);

  if (phase.id === "strategy" && getScenarioOptions().specialFeatures)
    html += renderSpecialFeaturesTable();
  // your Wizards and what you have against their spells (not in combat:
  // spells and the Miscast table are on the combat cards)
  const magic =
    phase.id !== "scoring" && phase.id !== "combat"
      ? renderOpponentMagicPanel(left, info, {
          // Strategy's panel is Movement's (with MR); Shooting's Your Units
          // rows already show it
          showMR: phase.id !== "shooting",
        })
      : "";
  // after the scenario's tables, above your units
  html += magic;

  if (phase.id === "movement") {
    // the same Max Declarable Charge panel as on your turn, folded away
    setStepInfo(info);
    html += renderChargeContext(left, { folded: true });
    // charge reactions: Stand & Shoot or Fire & Flee
    html += renderShootingContext(left, { chargeReaction: true });
  }
  setStepInfo(info);
  // your units' defences and Ld, and their losses: from magic (hexes,
  // vortices) in Strategy, from shooting and magic in Shooting
  if (phase.id === "strategy")
    html += renderDefensiveStatsContext(army, {
      intro:
        "Their hexes and vortices: your units' Ld, MR and saves. Record losses here.",
    });
  if (phase.id === "shooting") html += renderDefensiveStatsContext(army);
  if (phase.id === "combat") html += renderCombatWeaponsContext(army);
  if (phase.id === "scoring")
    html +=
      renderArmyStatus(army) + renderLossesPanel(army) + renderScoringUI(army);
  // units no panel showed
  html += renderUnitsPanel(left, info, "Your Units");
  setStepInfo(null);
  setPanelPhase(null);

  return html;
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
      goToStep({
        fromOpponent: true,
        toOpponent: true,
        index: idx - 1,
        back: true,
      });
    } else if (canGoBackToPreviousTurn()) {
      goToStep({
        fromOpponent: true,
        toOpponent: false,
        index: allSubPhases.length - 1,
        back: true,
      });
    }
  });

  document.getElementById("next-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    if (idx < PHASES.length - 1) {
      goToStep({
        fromOpponent: true,
        toOpponent: true,
        index: idx + 1,
        back: false,
      });
    } else {
      goToStep({
        fromOpponent: true,
        toOpponent: false,
        index: firstVisibleSubPhaseIdx(army),
        back: false,
      });
    }
  });

  bindGameHeader((phaseIndex) =>
    goToStep({
      fromOpponent: true,
      toOpponent: true,
      index: phaseIndex,
      back: phaseIndex < getPhaseIndex(),
    }),
  );
}
