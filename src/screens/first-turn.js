import { saveFirstTurn, savePrayed } from "../state.js";
import { canPray, hasPrayed } from "../combat/rules/blessing.js";
import { PHASES, getAllSubPhases } from "../phases.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { stepFrom } from "./setup-steps.js";
import { firstVisibleSubPhaseIdx } from "./game.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { byId } from "../dom.js";
import { screenFrame } from "../widgets/screen.js";
import { currentGame } from "../state.js";
import {
  renderWeaponRollsPanel,
  bindWeaponRollsPanel,
} from "./weapon-rolls-panel.js";
import { loadStoredArmy } from "../army.js";

const allSubPhases = getAllSubPhases();

/**
 * @param {import("../types").Army} army
 */
export function renderFirstTurnScreen(army) {
  renderScreen(() => {
    // Bretonnia may kneel and pray instead of rolling off: the opponent
    // then takes the first turn
    const prayable = canPray(army);
    const praying = prayable && hasPrayed(army, currentGame());
    getApp().innerHTML = `
      ${screenFrame({
        header: renderSetupHeader(army, "first-turn"),
        main: `
          <div class="max-w-md w-full text-center">
            <h2 class="text-2xl font-bold text-wh-text mb-2">Who goes first?</h2>
            <p class="text-wh-muted text-sm mb-8">${army.name} — Round 1</p>
            ${renderWeaponRollsPanel(army)}
            ${
              prayable
                ? `<label class="flex items-start gap-3 text-left p-3 mb-6 rounded-lg border ${praying ? "border-wh-ward/60 bg-wh-ward/10" : "border-wh-border bg-wh-surface"} cursor-pointer">
              <input id="pray-toggle" type="checkbox" class="mt-1 accent-wh-ward" ${praying ? "checked" : ""}>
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
        `,
        mainClass: "flex-1 flex items-center justify-center p-4",
        footer: navFooter({ next: null }),
      })}
    `;

    document.getElementById("pray-toggle")?.addEventListener("change", (e) => {
      savePrayed(/** @type {HTMLInputElement} */ (e.target).checked);
      renderFirstTurnScreen(army);
    });

    byId("first-you-btn").addEventListener("click", () => {
      if (praying) return;
      if (prayable) savePrayed(false);
      saveFirstTurn("you");
      const { phase, subPhase } = allSubPhases[firstVisibleSubPhaseIdx(army)];
      navigate(`/game/1/${phase.id}/${subPhase.id}`);
    });

    byId("first-opponent-btn").addEventListener("click", () => {
      if (prayable) savePrayed(praying);
      saveFirstTurn("opponent");
      navigate(`/opponent/1/${PHASES[0].id}`);
    });

    bindSetupHeaderEvents();
    // a roll changes the weapon: read the army again, with it applied
    bindWeaponRollsPanel(() => renderFirstTurnScreen(loadStoredArmy() ?? army));

    byId("prev-btn").addEventListener("click", () => {
      navigate(stepFrom(army, "first-turn", -1));
    });
  });
}
