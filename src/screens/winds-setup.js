/**
 * The Winds of Magic, before the game: the ploys you drew, or the
 * Channelling dice each Wizard rolled. Skipped when the game uses neither
 */
import { windsHtml, bindWinds } from "../magic/views/winds.js";
import { currentGame } from "../state.js";
import { navigate } from "../navigate.js";
import { byId, find } from "../dom.js";
import { screenFrame, screenTitle } from "../widgets/screen.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { stepFrom } from "./setup-steps.js";

/** @param {import("../types").Army} army */
export function renderWindsSetupScreen(army) {
  renderScreen(() => {
    const ploys = currentGame().scenarioOptions.winds === "ploys";
    getApp().innerHTML = screenFrame({
      header: renderSetupHeader(army, "winds"),
      main: `
        ${screenTitle("Winds of Magic", ploys ? "Draw six ploys, or roll 2D6 for each, and add them here." : "Before you generate spells, roll each Wizard's Channelling dice, and enter how many it has.")}
        <div data-winds>${windsHtml(army, currentGame(), { setup: true })}</div>`,
      mainClass: "flex-1 p-4 max-w-4xl mx-auto w-full",
      footer: navFooter(),
    });
    bindWinds(find(getApp(), "[data-winds]"), () =>
      renderWindsSetupScreen(army),
    );
    byId("prev-btn").addEventListener("click", () =>
      navigate(stepFrom(army, "winds", -1)),
    );
    byId("next-btn").addEventListener("click", () =>
      navigate(stepFrom(army, "winds", 1)),
    );
    bindSetupHeaderEvents();
  });
}
