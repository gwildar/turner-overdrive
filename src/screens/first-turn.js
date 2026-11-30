import { saveFirstTurn, savePrayed } from "../state.js";
import { canPray, hasPrayed } from "../context/blessing.js";
import { PHASES, getAllSubPhases } from "../phases.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { firstVisibleSubPhaseIdx } from "./game.js";
import { getApp, renderScreen } from "./_app.js";

const allSubPhases = getAllSubPhases();

/**
 * @param {import("../types").Army} army
 */
export function renderFirstTurnScreen(army) {
  renderScreen(() => {
    // Bretonnia may kneel and pray instead of rolling off: the opponent
    // then takes the first turn
    const prayable = canPray(army);
    const praying = prayable && hasPrayed(army);
    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderSetupHeader(army, "first-turn")}
  
        <main class="flex-1 flex items-center justify-center p-4">
          <div class="max-w-md w-full text-center">
            <h2 class="text-2xl font-bold text-wh-text mb-2">Who goes first?</h2>
            <p class="text-wh-muted text-sm mb-8">${army.name} — Round 1</p>
            ${
              prayable
                ? `<label class="flex items-start gap-3 text-left p-3 mb-6 rounded-lg border ${praying ? "border-purple-400/60 bg-purple-400/10" : "border-wh-border bg-wh-surface"} cursor-pointer">
              <input id="pray-toggle" type="checkbox" class="mt-1 accent-purple-400" ${praying ? "checked" : ""}>
              <span>
                <span class="block font-semibold text-wh-text">Kneel and pray for the Blessings of the Lady</span>
                <span class="block text-xs text-wh-muted mt-0.5">Instead of rolling off: your opponent takes the first turn, and your knights gain a 6+ Ward save (5+ against Strength 5+).</span>
              </span>
            </label>`
                : ""
            }
            <div class="flex gap-4">
              <button id="first-you-btn" ${praying ? 'disabled aria-disabled="true" title="Praying: your opponent goes first"' : ""}
                class="flex-1 py-4 rounded-lg font-bold text-lg transition-colors ${praying ? "bg-wh-surface text-wh-muted border border-wh-border opacity-40 cursor-not-allowed" : "bg-wh-accent text-wh-bg hover:bg-wh-accent-dim"}">
                You
              </button>
              <button id="first-opponent-btn"
                class="flex-1 py-4 rounded-lg font-bold text-lg transition-colors ${praying ? "bg-wh-accent text-wh-bg hover:bg-wh-accent-dim" : "bg-wh-surface text-wh-text border border-wh-border hover:bg-wh-border"}">
                Opponent
              </button>
            </div>
          </div>
        </main>
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="prev-btn"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors bg-wh-card text-wh-text hover:bg-wh-border">
              &#8592; Back
            </button>
          </div>
        </footer>
      </div>
    `;

    document.getElementById("pray-toggle")?.addEventListener("change", (e) => {
      savePrayed(/** @type {HTMLInputElement} */ (e.target).checked);
      renderFirstTurnScreen(army);
    });

    document.getElementById("first-you-btn").addEventListener("click", () => {
      if (praying) return;
      if (prayable) savePrayed(false);
      saveFirstTurn("you");
      const { phase, subPhase } = allSubPhases[firstVisibleSubPhaseIdx(army)];
      navigate(`/game/1/${phase.id}/${subPhase.id}`);
    });

    document
      .getElementById("first-opponent-btn")
      .addEventListener("click", () => {
        if (prayable) savePrayed(praying);
        saveFirstTurn("opponent");
        navigate(`/opponent/1/${PHASES[0].id}`);
      });

    bindSetupHeaderEvents();

    document.getElementById("prev-btn").addEventListener("click", () => {
      navigate("/deployment");
    });
  });
}
