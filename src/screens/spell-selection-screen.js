import { getCasters } from "../army.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { renderSpellSelection, bindSpellSelectors } from "./spell-selection.js";
import { getApp, renderScreen } from "./_app.js";

/**
 * @param {import("../types").Army} army
 */
export function renderSpellSelectionScreen(army) {
  renderScreen(() => {
    const casters = getCasters(army);

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderSetupHeader(army, "spells")}
        <main class="flex-1 p-4 max-w-2xl mx-auto w-full">
          <div class="mb-4">
            <h2 class="text-2xl font-bold text-wh-text">Select Spells</h2>
            <p class="text-sm text-wh-muted mt-1">Choose each Wizard's spells for this game.</p>
          </div>
          ${renderSpellSelection(army, casters)}
        </main>
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="prev-btn"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors bg-wh-card text-wh-text hover:bg-wh-border">
              &#8592; Back
            </button>
            <button id="next-btn"
              class="flex-1 py-3 rounded-lg font-bold text-lg transition-colors bg-wh-accent text-wh-bg hover:bg-wh-accent-dim">
              Next &#8594;
            </button>
          </div>
        </footer>
      </div>
    `;

    bindSetupHeaderEvents();
    bindSpellSelectors(army);

    document.getElementById("prev-btn").addEventListener("click", () => {
      navigate("/");
    });

    document.getElementById("next-btn").addEventListener("click", () => {
      navigate("/unit-assignment");
    });
  });
}
