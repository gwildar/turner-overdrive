import { getCasters } from "../army.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { renderSpellSelection, bindSpellSelectors } from "./spell-selection.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";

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
        ${navFooter()}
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
