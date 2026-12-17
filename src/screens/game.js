import { setPanelPhase } from "../widgets/panel.js";
import { currentGame, saveActiveEffects } from "../state.js";
import { activeEffects } from "../core/rules/effects.js";
import { PHASES, getAllSubPhases, subPhaseToIndex } from "../phases.js";
import {
  getPhaseIndex,
  savePhaseIndex,
  getRound,
  canGoBackToPreviousTurn,
  getStartTime,
  resetStartTime,
} from "../state.js";
import { replacePath } from "../navigate.js";
import { PHASE_TEXT } from "./game-header.js";
import { renderGameHeader, bindGameHeader } from "./game-header.js";
import { renderReminders, bindReminders } from "./reminders.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import { stepInfo } from "../core/rules/step-chips.js";
import { setStepInfo, resetCoverage } from "../core/views/chip-coverage.js";
import { renderStepPanels, stepShown } from "../steps/views/panels.js";
import { bindScoringEvents } from "../scoring/views/scoring.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { goToStep } from "./turn-nav.js";
import { screenFrame } from "../widgets/screen.js";

const allSubPhases = getAllSubPhases();

/**
 * The saved step, or, when this army skips it (a saved game, another
 * army's step, a link), the next one it has: saved, and said in the
 * address bar
 * @param {import("../types").Army} army
 * @param {number} round
 */
function shownStepIndex(army, round) {
  const phaseIdx = getPhaseIndex();
  if (!shouldSkipSubPhase(army, allSubPhases[phaseIdx].subPhase))
    return phaseIdx;
  const next = nextVisibleIdx(army, phaseIdx, 1);
  if (next < 0) return phaseIdx;
  savePhaseIndex(next);
  const step = allSubPhases[next];
  replacePath(`/game/${round}/${step.phase.id}/${step.subPhase.id}`);
  return next;
}

/**
 * A line of the Rules Summary: a bullet under the rule before it, or a rule
 * @param {string} rule
 * @param {import("../types").Phase} phase
 */
function ruleItem(rule, phase) {
  if (rule.startsWith("•")) {
    return `<li class="flex gap-2 text-sm ml-5">
                      <span class="text-wh-muted mt-0.5 shrink-0">•</span>
                      <span>${rule.slice(1).trim()}</span>
                    </li>`;
  }
  return `<li class="flex gap-2 text-sm">
                    <span class="${PHASE_TEXT[phase.colour]} mt-0.5 shrink-0">&#9654;</span>
                    <span>${rule}</span>
                  </li>`;
}

/**
 * Back (to the opponent's turn, from the first step) and Next (End Turn,
 * from the last)
 * @param {boolean} isFirst
 * @param {boolean} isLast
 */
const gameFooter = (isFirst, isLast) =>
  navFooter({
    back:
      isFirst && canGoBackToPreviousTurn()
        ? "&#8592; Opponent Turn"
        : "&#8592; Previous",
    backDisabled: isFirst && !canGoBackToPreviousTurn(),
    next: isLast ? "End Turn &#10226;" : "Next &#8594;",
  });

/**
 * Forget the effects that have ended, so stepping back a turn can't
 * bring one back
 */
function dropEndedEffects() {
  const game = currentGame();
  const live = activeEffects(game);
  if (live.length !== game.activeEffects.length) saveActiveEffects(live);
}

/**
 * @param {import("../types").Army} army
 */
export function renderGameScreen(army) {
  renderScreen(() => {
    if (getStartTime() === null) {
      resetStartTime();
    }
    dropEndedEffects();
    const round = getRound();
    const phaseIdx = shownStepIndex(army, round);
    const { phase, subPhase } = allSubPhases[phaseIdx];
    // the first step this army shows (Start of Turn may be skipped)
    const isFirst = nextVisibleIdx(army, phaseIdx, -1) < 0;
    const isLast = phaseIdx === allSubPhases.length - 1;
    const visiblePhases = getVisibleSubPhases(army);
    const visibleStep =
      visiblePhases.findIndex((sp) => sp.subPhase.id === subPhase.id) + 1;
    const visibleTotal = visiblePhases.length;

    const activePhaseIndex = PHASES.findIndex((p) => p.id === phase.id);

    getApp().innerHTML = `
      ${screenFrame({
        header: renderGameHeader({
          army,
          round,
          activePhaseIndex,
          isOpponentTurn: false,
        }),
        main: `
          <div class="max-w-2xl mx-auto">
            <!-- Phase & sub-phase heading -->
            <div class="mb-4">
              <span class="text-xs uppercase tracking-wider ${PHASE_TEXT[phase.colour]}">${phase.name}</span>
              <h2 class="text-2xl font-bold text-wh-text">${subPhase.name}</h2>
              <span class="text-xs text-wh-muted">Step ${visibleStep} of ${visibleTotal}</span>
            </div>
            ${
              subPhase.pinnedRule
                ? `<p class="text-sm text-wh-muted -mt-2 mb-4">${subPhase.pinnedRule}</p>`
                : ""
            }
            ${renderReminders(subPhase, army, phase)}
  
            <!-- Rules -->
            <details class="mb-4">
            <summary>Rules Summary</summary>
            <div class="bg-wh-surface rounded-lg border border-wh-border p-4 mt-1 mb-4">
              <ul class="space-y-2">
                ${subPhase.rules.map((rule) => ruleItem(rule, phase)).join("")}
              </ul>
            </div>
            </details>
  
            <!-- Pinned rule -->

  
            <!-- Contextual army info -->
            ${renderPhaseContext(army, phase, subPhase)}
  
          </div>
        `,
        mainClass: "flex-1 overflow-y-auto p-4",
        footer: gameFooter(isFirst, isLast),
      })}
    `;

    bindGameActions(army);
  });
}

/**
 * A step's panels (phases.js declares them), its chips first set so the
 * panels show rules and items on their units
 * @param {import("../types").Army} army
 * @param {import("../types").Phase} phase
 * @param {import("../types").Step} subPhase
 * @returns {string}
 */
function renderPhaseContext(army, phase, subPhase) {
  const info = stepInfo(army, subPhase.id, phase.id, currentGame());
  setStepInfo(info);
  resetCoverage();
  setPanelPhase(phase.id);
  const html = renderStepPanels(army, subPhase, info);
  setStepInfo(null);
  setPanelPhase(null);
  return html;
}

/**
 * Whether a step should be skipped for this army (direction-independent).
 * Shared between getVisibleSubPhases and nextVisibleIdx.
 * @param {import("../types").Army} army
 * @param {import("../types").Step} step
 * @returns {boolean}
 */
function shouldSkipSubPhase(army, step) {
  return !stepShown(army, step);
}

/**
 * @param {import("../types").Army} army
 */
function getVisibleSubPhases(army) {
  return allSubPhases.filter(
    ({ subPhase }) => !shouldSkipSubPhase(army, subPhase),
  );
}

/**
 * Index (into getAllSubPhases()) of the first sub-phase shown at the start of your turn.
 * @param {import("../types").Army} army
 * @returns {number}
 */
export function firstVisibleSubPhaseIdx(army) {
  return nextVisibleIdx(army, -1, 1);
}

/**
 * @param {import("../types").Army} army
 * @param {number} from
 * @param {1 | -1} direction
 * @returns {number}
 */
function nextVisibleIdx(army, from, direction) {
  let idx = from + direction;
  while (idx >= 0 && idx < allSubPhases.length) {
    if (shouldSkipSubPhase(army, allSubPhases[idx].subPhase)) {
      idx += direction;
      continue;
    }
    return idx;
  }
  return -1;
}

/**
 * @param {import("../types").Army} army
 */
function bindGameActions(army) {
  bindScoringEvents(army, renderGameScreen);
  bindFormationControls(army, renderGameScreen);
  bindReminders();

  document.getElementById("prev-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    const target = nextVisibleIdx(army, idx, -1);
    if (target >= 0) {
      goToStep({
        fromOpponent: false,
        toOpponent: false,
        index: target,
        back: true,
      });
    } else if (canGoBackToPreviousTurn()) {
      goToStep({
        fromOpponent: false,
        toOpponent: true,
        index: PHASES.length - 1,
        back: true,
      });
    }
  });

  document.getElementById("next-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    const target = nextVisibleIdx(army, idx, 1);
    if (target >= 0) {
      goToStep({
        fromOpponent: false,
        toOpponent: false,
        index: target,
        back: false,
      });
    } else {
      goToStep({
        fromOpponent: false,
        toOpponent: true,
        index: 0,
        back: false,
      });
    }
  });

  // a phase tapped in the bar: its first step this army sees
  bindGameHeader((phaseIndex) => {
    const phase = PHASES[phaseIndex];
    const first = subPhaseToIndex(phase.id, phase.subPhases[0].id);
    const target = nextVisibleIdx(army, first - 1, 1);
    if (target < 0) return;
    goToStep({
      fromOpponent: false,
      toOpponent: false,
      index: target,
      back: target < getPhaseIndex(),
    });
  });
}
