import { setPanelPhase, panel } from "../context/panel.js";
import { PHASES, getAllSubPhases } from "../phases.js";
import {
  getPhaseIndex,
  savePhaseIndex,
  getRound,
  canGoBackToPreviousTurn,
  getStartTime,
  resetStartTime,
  getScenarioOptions,
} from "../state.js";
import { replacePath } from "../navigate.js";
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
  itemShownAt,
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
import { getApp, renderScreen } from "./_app.js";
import {
  renderCommandAbilities,
  renderStartOfTurnRolls,
} from "../context/effects.js";
import { COMMAND_BUFFS, itemBuffs } from "../data/buffs.js";
import { renderRegrowWounds } from "../context/losses.js";
import { navFooter } from "./nav-footer.js";
import { goToStep } from "./turn-nav.js";

const allSubPhases = getAllSubPhases();

/**
 * @param {import("../types").Army} army
 */
export function renderGameScreen(army) {
  renderScreen(() => {
    if (getStartTime() === null) {
      resetStartTime();
    }
    let phaseIdx = getPhaseIndex();
    const round = getRound();
    // a step this army skips (a saved game, another army's step, a link):
    // show the next one it has, and say so in the address bar
    if (shouldSkipSubPhase(army, allSubPhases[phaseIdx].subPhase.id)) {
      const next = nextVisibleIdx(army, phaseIdx, 1);
      if (next >= 0) {
        phaseIdx = next;
        savePhaseIndex(next);
        const step = allSubPhases[next];
        replacePath(`/game/${round}/${step.phase.id}/${step.subPhase.id}`);
      }
    }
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
        ${navFooter({
          back:
            isFirst && canGoBackToPreviousTurn()
              ? "&#8592; Opponent Turn"
              : "&#8592; Previous",
          backDisabled: isFirst && !canGoBackToPreviousTurn(),
          next: isLast ? "End Turn &#10226;" : "Next &#8594;",
        })}
      </div>
    `;

    bindGameActions(army);
  });
}

/** @typedef {(army: import("../types").Army) => string} StepRenderer */

/** @type {Partial<Record<import("../types").SubPhaseId, StepRenderer[]>>} */
const PHASE_CASTER_RENDERERS = {
  shoot: [
    (a) => renderMagicPanel(a, "shoot", ["magic-missile", "magical-vortex"]),
  ],
  "remaining-moves": [
    (a) => renderMagicPanel(a, "remaining-moves", ["conveyance"]),
  ],
};

/** @type {Partial<Record<import("../types").SubPhaseId, StepRenderer[]>>} */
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
        // its Wounds, which set its Serrated Maws' attacks, can go back up
        extra: (u) =>
          subPhase.id === "command" && hasRule(u, "if one head is severed")
            ? renderRegrowWounds(u)
            : "",
      })
    : renderSpecialRulesContext(army, subPhase);
  setStepInfo(null);
  setPanelPhase(null);

  return html;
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
  if (army.units.some((u) => hasRule(u, "rallying cry"))) return true;
  // an item used in Command (Orion's Horn of the Wild Hunt)
  return hasItemsAt(army, "command");
}

/**
 * Whether a unit carries an item that matters at this step of the
 * Strategy phase, as the step's chips show it
 * @param {import("../types").Army} army
 * @param {"start-of-turn" | "command"} stepId
 */
function hasItemsAt(army, stepId) {
  return army.units.some((unit) =>
    (unit.magicItems || []).some(
      (item) => item && itemShownAt(item, "strategy", stepId),
    ),
  );
}

/**
 * @param {import("../types").Army} army
 * @returns {boolean}
 */
function hasStartOfTurnContent(army) {
  if (getScenarioOptions().specialFeatures) return true;
  const round = getRound();
  if (hasStartOfTurnRules(army, round)) return true;
  return hasItemsAt(army, "start-of-turn");
}

/**
 * Whether a sub-phase should be skipped for this army (direction-independent).
 * Shared between getVisibleSubPhases and nextVisibleIdx.
 * @param {import("../types").Army} army
 * @param {import("../types").SubPhaseId} subPhaseId
 * @returns {boolean}
 */
function shouldSkipSubPhase(army, subPhaseId) {
  // nothing at the start of this army's turn (this round): no empty step,
  // going forward or back
  if (subPhaseId === "start-of-turn" && !hasStartOfTurnContent(army))
    return true;
  if (subPhaseId === "reserve-moves" && !hasReserveMove(army)) return true;
  if (subPhaseId === "command" && !hasCommandContent(army)) return true;
  if ((army.skipPhases || []).includes(subPhaseId)) return true;
  return false;
}

/**
 * @param {import("../types").Army} army
 */
function getVisibleSubPhases(army) {
  return allSubPhases.filter(
    ({ subPhase }) => !shouldSkipSubPhase(army, subPhase.id),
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
    const id = allSubPhases[idx].subPhase.id;
    if (shouldSkipSubPhase(army, id)) {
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

  bindGameHeader();
}
