import { getCasters } from "../army.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { stepFrom } from "./setup-steps.js";
import { renderSpellSelection, bindSpellSelectors } from "./spell-selection.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { byId } from "../dom.js";
import { screenFrame, screenTitle } from "../widgets/screen.js";

/**
 * @param {import("../types").Army} army
 */
export function renderSpellSelectionScreen(army) {
  renderScreen(() => {
    const casters = getCasters(army);

    getApp().innerHTML = `
      ${screenFrame({
        header: renderSetupHeader(army, "spells"),
        main: `
          ${screenTitle("Select Spells", "Choose each Wizard's spells for this game.")}
          ${renderSpellSelection(casters)}
        `,
        footer: navFooter(),
      })}
    `;

    bindSetupHeaderEvents();
    bindSpellSelectors(army);

    byId("prev-btn").addEventListener("click", () => {
      navigate(stepFrom(army, "spells", -1));
    });

    byId("next-btn").addEventListener("click", () => {
      navigate(stepFrom(army, "spells", 1));
    });
  });
}
