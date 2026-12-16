import { blastTemplateButton, armyListButton } from "../tools/launchers.js";
import { PHASES } from "../phases.js";
import { resetGame } from "../state.js";
import { navigate } from "../navigate.js";
import { dataOf } from "../dom.js";

// Phase colour maps — full class names so Tailwind can detect them at build time
/** @type {Record<string, string>} */
export const PHASE_BG = {
  "wh-phase-strategy": "bg-wh-phase-strategy",
  "wh-phase-movement": "bg-wh-phase-movement",
  "wh-phase-shooting": "bg-wh-phase-shooting",
  "wh-phase-combat": "bg-wh-phase-combat",
  "wh-phase-scoring": "bg-wh-phase-scoring",
};

/** @type {Record<string, string>} */
export const PHASE_TEXT = {
  "wh-phase-strategy": "text-wh-phase-strategy",
  "wh-phase-movement": "text-wh-phase-movement",
  "wh-phase-shooting": "text-wh-phase-shooting",
  "wh-phase-combat": "text-wh-phase-combat",
  "wh-phase-scoring": "text-wh-phase-scoring",
};

/**
 * Renders the shared game/opponent-turn header.
 *
 * @param {object} opts
 * @param {import("../types").Army} opts.army - canonical army object
 * @param {number} opts.round           - current round number
 * @param {number} opts.activePhaseIndex - main-phase index (0–4) for progress bar
 * @param {boolean} opts.isOpponentTurn - shows "Opp" badge and dims army name
 */
export function renderGameHeader({
  army,
  round,
  activePhaseIndex,
  isOpponentTurn,
}) {
  // each phase a tap target the height of the bar's row and the header's
  // padding below it (negative margins keep the header's look); the
  // current phase isn't a button
  const progressBar = PHASES.map((p, i) => {
    const isCurrent = i === activePhaseIndex;
    const isPast = i < activePhaseIndex;
    const name = p.name.replace(" Phase", "");
    const segment = `flex-1 text-center pt-2 -mt-2 pb-3 -mb-3`;
    const open = isCurrent
      ? `<div class="${segment}" aria-current="step">`
      : `<button type="button" data-phase="${i}" class="${segment} rounded hover:bg-wh-border/30 transition-colors" aria-label="Go to ${name}">`;
    return `${open}
      <div class="h-1.5 rounded-full mb-1 transition-all ${
        isCurrent
          ? PHASE_BG[p.colour]
          : isPast
            ? `${PHASE_BG[p.colour]} opacity-40`
            : "bg-wh-border"
      }"></div>
      <span class="text-[10px] ${isCurrent ? "text-wh-text font-semibold" : "text-wh-muted"}">${name}</span>
    ${isCurrent ? "</div>" : "</button>"}`;
  }).join("");

  return `
    <header class="bg-wh-surface border-b border-wh-border p-3">
      <div class="flex justify-between items-center mb-2">
        <div class="flex items-center gap-2">
          <span class="font-mono ${isOpponentTurn ? "" : "font-black "}text-wh-accent">Round ${round}</span>
          ${isOpponentTurn ? `<span class="text-xs text-wh-red font-semibold border border-wh-red px-2 py-0.5 rounded">Opp</span>` : ""}
          <span class="text-wh-muted text-sm hidden sm:inline">|</span>
          <span class="text-sm ${isOpponentTurn ? "text-wh-muted" : "text-wh-accent"} hidden sm:inline">${army.name}</span>
        </div>
        <div class="flex items-center gap-3">
          ${armyListButton()}
          ${blastTemplateButton({ label: "&#9678;", className: "text-base leading-none text-wh-muted hover:text-wh-accent border border-wh-border px-2 py-1 rounded transition-colors" })}
          <button id="new-game-btn"
            class="text-xs text-wh-muted hover:text-wh-red border border-wh-border px-2 py-1 rounded transition-colors">
            New Game
          </button>
        </div>
      </div>
      <div class="flex gap-1">${progressBar}</div>
    </header>
  `;
}

/** "New Game": after a confirm, clear the game (not the army) and go home */
export function confirmNewGame() {
  if (confirm("Start a new game? This will reset the round counter.")) {
    resetGame();
    navigate("/");
  }
}

/**
 * The game header's buttons, on your turn and the opponent's. No Home: mid-
 * game it only led back to Continue Game, and spells or the scenario need a
 * New Game anyway (the army list is the 📜 button)
 * @param {(phaseIndex: number) => void} onPhase - a phase in the bar tapped
 */
export function bindGameHeader(onPhase) {
  document
    .getElementById("new-game-btn")
    ?.addEventListener("click", confirmNewGame);
  document
    .querySelectorAll("button[data-phase]")
    .forEach((btn) =>
      btn.addEventListener("click", () =>
        onPhase(Number(dataOf(/** @type {HTMLElement} */ (btn), "phase"))),
      ),
    );
}
