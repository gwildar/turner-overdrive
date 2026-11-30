import { setPanelPhase, panel } from "../context/panel.js";
import { PHASES, getAllSubPhases } from "../phases.js";
import {
  getPhaseIndex,
  getRound,
  getFirstTurn,
  canGoBackToPreviousTurn,
  getStartTime,
  resetStartTime,
  recordCurrentPhaseTime,
  getScenarioOptions,
} from "../state.js";
import { PHASE_TEXT, hasRule } from "../helpers.js";
import { renderGameHeader, bindGameHeader } from "./game-header.js";
import { renderMagicPanel } from "../context/magic.js";
import { renderShootingContext } from "../context/shooting.js";
import {
  renderCombatWeaponsContext,
  renderCombatLeadershipContext,
} from "../context/combat-weapons.js";

import { renderReminders, bindReminders } from "./reminders.js";
import { renderChargeContext } from "../context/charge.js";
import {
  renderMovementStatsContext,
  renderReserveMoveContext,
} from "../context/movement.js";
import { renderRandomMoverContext } from "../context/random-mover.js";
import {
  renderMagicItemsContext,
  renderVirtuesContext,
  renderPledgesContext,
} from "../context/items.js";
import {
  renderSpecialRulesContext,
  hasSpecialRulesForSubPhase,
  hasStartOfTurnRules,
} from "../context/special-rules-context.js";
import { bindFormationControls } from "../context/formation.js";
import {
  stepInfo,
  setStepInfo,
  resetCoverage,
  renderUnitsPanel,
} from "../context/chips.js";

/** Your turn: rules and items are chips on their units at every step */
const CHIP_STEPS = [
  "start-of-turn",
  "command",
  "conjuration",
  "rally",
  "declare-charges",
  "compulsory-moves",
  "remaining-moves",
  "shoot",
  "reserve-moves",
  "choose-fight",
  "scoring",
];
import { renderArmyStatus, renderLossesPanel } from "../context/losses.js";
import { renderFleeContext } from "../context/flee.js";
import { renderScoringUI, bindScoringEvents } from "./scoring.js";
import { renderSpecialFeaturesTable } from "../context/scenario-context.js";
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import {
  renderCommandAbilities,
  renderStartOfTurnRolls,
} from "../context/effects.js";
import { COMMAND_BUFFS, itemBuffs } from "../data/buffs.js";
import { renderCasualtyControls } from "../context/losses.js";
import { casualtiesOf } from "../context/casualties.js";

const allSubPhases = getAllSubPhases();

/**
 * @param {import("../types").Army} army
 */
export function renderGameScreen(army) {
  renderScreen(() => {
    if (getStartTime() === null) {
      resetStartTime();
    }
    const phaseIdx = getPhaseIndex();
    const round = getRound();
    const { phase, subPhase } = allSubPhases[phaseIdx];
    const isFirst = phaseIdx === 0;
    const isLast = phaseIdx === allSubPhases.length - 1;
    const visiblePhases = getVisibleSubPhases(army);
    const visibleStep =
      visiblePhases.findIndex((sp) => sp.subPhase.id === subPhase.id) + 1;
    const visibleTotal = visiblePhases.length;

    const activePhaseIndex = PHASES.findIndex((p) => p.id === phase.id);

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderGameHeader({ army, round, activePhaseIndex, isOpponentTurn: false })}
  
        <!-- Main content -->
        <main class="flex-1 overflow-y-auto p-4">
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
                ${subPhase.rules
                  .map((rule) => {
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
                  })
                  .join("")}
              </ul>
            </div>
            </details>
  
            <!-- Pinned rule -->

  
            <!-- Contextual army info -->
            ${renderPhaseContext(army, phase, subPhase)}
  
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
              ${isFirst && canGoBackToPreviousTurn() ? "&#8592; Opponent Turn" : "&#8592; Previous"}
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

    bindGameActions(army);
  });
}

const PHASE_CASTER_RENDERERS = {
  shoot: [
    (a) => renderMagicPanel(a, "shoot", ["magic-missile", "magical-vortex"]),
  ],
  "remaining-moves": [
    (a) => renderMagicPanel(a, "remaining-moves", ["conveyance"]),
  ],
};

const PHASE_RENDERERS = {
  rally: [
    (a) =>
      renderCombatLeadershipContext(a, "Rally Leadership", { rally: true }),
  ],
  "declare-charges": [renderChargeContext],
  "compulsory-moves": [renderRandomMoverContext, renderFleeContext],
  "remaining-moves": [renderMovementStatsContext],
  "reserve-moves": [renderReserveMoveContext],
  // Choose & Fight also covers Calculate Combat Result and Break Test
  "choose-fight": [
    // assailment spells are on the cards, under whoever casts them
    // the General's and BSB's aids are on the cards (👑, 🚩)
    renderCombatWeaponsContext,
  ],
};

/**
 * @param {import("../types").Army} army
 * @param {import("../types").Phase} phase
 * @param {import("../types").Step} subPhase
 * @returns {string}
 */
function renderPhaseContext(army, phase, subPhase) {
  let html = "";
  // rules and items as chips on their units (the modal shows each)
  const info = CHIP_STEPS.includes(subPhase.id)
    ? stepInfo(army, subPhase.id, phase.id)
    : null;
  setStepInfo(info);
  resetCoverage();
  setPanelPhase(phase.id);

  if (subPhase.id === "start-of-turn" && getScenarioOptions().specialFeatures)
    html += renderSpecialFeaturesTable();

  if (subPhase.showCasters) {
    const magic = renderMagicPanel(army, subPhase.id, ["enchantment", "hex"]);
    const wizards = army.units.filter((u) => u.isCaster);
    // Wizards with no spells chosen: say so, rather than an empty step
    html +=
      magic ||
      (subPhase.id === "conjuration" && wizards.length
        ? panel(
            "magic",
            "Magic",
            `<p class="text-sm text-wh-muted">No spells chosen for ${wizards.map((w) => w.name).join(", ")}. <a href="/spell-selection" data-nav class="text-wh-accent hover:underline">Choose spells</a></p>`,
          )
        : "");
  }
  for (const renderer of PHASE_CASTER_RENDERERS[subPhase.id] || []) {
    html += renderer(army);
  }

  if (subPhase.showShooting) html += renderShootingContext(army);

  for (const renderer of PHASE_RENDERERS[subPhase.id] || []) {
    html += renderer(army);
  }
  if (!info && subPhase.id !== "reserve-moves" && subPhase.id !== "scoring") {
    html += renderMagicItemsContext(army, phase.id, subPhase.id);
    html += renderVirtuesContext(army, phase.id, subPhase.id);
  }

  if (subPhase.id === "scoring") {
    // running totals: losses and the VP they give away
    html += renderArmyStatus(army);
    html += renderLossesPanel(army);
    html += renderPledgesContext(army);
    html += renderScoringUI(army);
  }
  // abilities tested now whose effect lasts (Eternal Taskmaster…), and
  // Start of Turn tests and rolls (Stupidity, Drunken…)
  if (subPhase.id === "command") html += renderCommandAbilities(army);
  if (subPhase.id === "start-of-turn") html += renderStartOfTurnRolls(army);
  if (
    subPhase.id === "command" &&
    army.units.some((u) => hasRule(u, "rallying cry"))
  )
    html += renderCombatLeadershipContext(army, "Rally Leadership", {
      rally: true,
    });
  // chip steps: units no panel showed get theirs here
  html += info
    ? renderUnitsPanel(army, info, "Units", {
        // a War Hydra regrows Wounds on Command (If One Head Is Severed…):
        // its Wounds lost, which set its Serrated Maws' attacks
        extra: (u) =>
          subPhase.id === "command" && hasRule(u, "if one head is severed")
            ? renderCasualtyControls(u.id, casualtiesOf(u), { context: "any" })
            : "",
      })
    : renderSpecialRulesContext(army, subPhase);
  setStepInfo(null);
  setPanelPhase(null);

  return html;
}

/**
 * @param {import("../types").Army} army
 * @param {number} newPhaseIdx
 * @param {boolean} isOpponentTurn
 * @param {boolean} [isPrev]
 */
function recordAndNavigate(army, newPhaseIdx, isOpponentTurn, isPrev) {
  recordCurrentPhaseTime(false);
  const newRound =
    isOpponentTurn && !isPrev && getFirstTurn() === "opponent"
      ? getRound() + 1
      : isOpponentTurn && isPrev && getFirstTurn() === "you"
        ? getRound() - 1
        : getRound();
  if (isOpponentTurn) {
    navigate(`/opponent/${newRound}/${PHASES[newPhaseIdx].id}`);
  } else {
    const { phase, subPhase } = allSubPhases[newPhaseIdx];
    navigate(`/game/${newRound}/${phase.id}/${subPhase.id}`);
  }
}

/**
 * @param {import("../types").Army} army
 * @returns {boolean}
 */
function hasReserveMove(army) {
  return army.units.some((u) => hasRule(u, "reserve move"));
}

/**
 * @param {import("../types").Army} army
 * @returns {boolean}
 */
function hasCommandContent(army) {
  if (hasSpecialRulesForSubPhase(army, "command")) return true;
  if (
    army.units.some(
      (u) =>
        Object.keys(COMMAND_BUFFS).some((id) => hasRule(u, id)) ||
        itemBuffs(u).length > 0,
    )
  )
    return true;
  return army.units.some((u) => hasRule(u, "rallying cry"));
}

/**
 * @param {import("../types").Army} army
 * @returns {boolean}
 */
function hasStartOfTurnContent(army) {
  if (getScenarioOptions().specialFeatures) return true;
  const round = getRound();
  if (hasStartOfTurnRules(army, round)) return true;
  return army.units.some((unit) =>
    (unit.magicItems || []).some(
      (item) =>
        item &&
        item.phases?.includes("strategy") &&
        !(item.subPhases && !item.subPhases.includes("start-of-turn")) &&
        !item.opponentOnly,
    ),
  );
}

/**
 * Whether a sub-phase should be skipped for this army (direction-independent).
 * Shared between getVisibleSubPhases and nextVisibleIdx.
 * @param {import("../types").Army} army
 * @param {import("../types").SubPhaseId} subPhaseId
 * @returns {boolean}
 */
function shouldSkipSubPhase(army, subPhaseId) {
  if (subPhaseId === "reserve-moves" && !hasReserveMove(army)) return true;
  if (subPhaseId === "command" && !hasCommandContent(army)) return true;
  if ((army.skipPhases || []).includes(subPhaseId)) return true;
  return false;
}

/**
 * @param {import("../types").Army} army
 */
function getVisibleSubPhases(army) {
  return allSubPhases.filter(({ subPhase }) => {
    if (subPhase.id === "start-of-turn" && !hasStartOfTurnContent(army))
      return false;
    return !shouldSkipSubPhase(army, subPhase.id);
  });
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
    const id = allSubPhases[idx].subPhase.id;
    if (shouldSkipSubPhase(army, id)) {
      idx += direction;
      continue;
    }
    // Only skip start-of-turn when navigating forward (user can go back to it)
    if (
      direction > 0 &&
      id === "start-of-turn" &&
      !hasStartOfTurnContent(army)
    ) {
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
      recordAndNavigate(army, target, false, true);
    } else if (canGoBackToPreviousTurn()) {
      recordAndNavigate(army, PHASES.length - 1, true, true);
    }
  });

  document.getElementById("next-btn")?.addEventListener("click", () => {
    const idx = getPhaseIndex();
    const target = nextVisibleIdx(army, idx, 1);
    if (target >= 0) {
      recordAndNavigate(army, target, false, false);
    } else {
      recordAndNavigate(army, 0, true, false);
    }
  });

  bindGameHeader();
}
