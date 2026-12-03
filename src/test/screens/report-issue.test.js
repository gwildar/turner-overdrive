import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy, startGame, getApp } from "../helpers.js";
import { ISSUES_URL } from "../../screens/_app.js";
import { renderSetupScreen } from "../../screens/setup.js";
import { renderAboutScreen } from "../../screens/about.js";
import { renderFirstTurnScreen } from "../../screens/first-turn.js";
import { renderGameScreen } from "../../screens/game.js";

describe("Report an issue, at the foot of every screen", () => {
  /** @type {any} */
  let army;
  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  const links = () =>
    getApp().querySelectorAll(`a[href="${ISSUES_URL}"]`).length;

  it.each([
    ["setup", () => renderSetupScreen()],
    ["first turn", () => renderFirstTurnScreen(army)],
    [
      "game",
      () => {
        startGame(army);
        renderGameScreen(army);
      },
    ],
  ])("%s: one link, after the main content", (_, render) => {
    render();
    expect(links()).toBe(1);
    const p = getApp().querySelector("#report-issue");
    expect(p?.previousElementSibling?.tagName).toBe("MAIN");
    expect(p?.textContent).toContain("Report an issue");
  });

  it("About keeps its Feedback section's link, and no second one", () => {
    renderAboutScreen();
    expect(links()).toBe(1);
    expect(getApp().querySelector("#report-issue")).toBeNull();
  });
});
