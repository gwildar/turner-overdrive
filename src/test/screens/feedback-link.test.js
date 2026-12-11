import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { loadArmy, startGame, getApp } from "../helpers.js";
import { ISSUES_URL } from "../../screens/_app.js";
import * as Nav from "../../navigate.js";
import { renderSetupScreen } from "../../screens/setup.js";
import { renderAboutScreen } from "../../screens/about.js";
import { renderFirstTurnScreen } from "../../screens/first-turn.js";
import { renderGameScreen } from "../../screens/game.js";
import { renderFeedbackScreen } from "../../screens/feedback.js";

afterEach(() => vi.restoreAllMocks());

describe("Send feedback, at the foot of every screen", () => {
  /** @type {any} */
  let army;
  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  const links = () => getApp().querySelectorAll('a[href="/feedback"]').length;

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
    const p = getApp().querySelector("#feedback-link");
    expect(p?.previousElementSibling?.tagName).toBe("MAIN");
    expect(p?.textContent?.trim()).toBe("Send feedback →");
  });

  it("opens the feedback screen in the app, without a page load", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderSetupScreen();
    const a = /** @type {HTMLAnchorElement} */ (
      getApp().querySelector('#feedback-link a[href="/feedback"]')
    );
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    a.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(Nav.navigate).toHaveBeenCalledWith("/feedback");
  });

  it("About links to it from its Feedback section, and keeps GitHub's", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderAboutScreen();
    expect(links()).toBe(1);
    expect(getApp().querySelector("#feedback-link")).toBeNull();
    const a = /** @type {HTMLAnchorElement} */ (
      getApp().querySelector('a[href="/feedback"]')
    );
    expect(a.textContent?.trim()).toBe("Send feedback →");
    a.click();
    expect(Nav.navigate).toHaveBeenCalledWith("/feedback");
    expect(getApp().querySelectorAll(`a[href="${ISSUES_URL}"]`)).toHaveLength(
      1,
    );
    expect(getApp().textContent).toContain(
      "Have a GitHub account? Open an issue.",
    );
    expect(getApp().textContent).not.toContain("no account needed");
  });

  it("the feedback screen has no link to itself", () => {
    vi.stubGlobal("turnstile", { render: () => "w" });
    renderFeedbackScreen();
    expect(links()).toBe(0);
    vi.unstubAllGlobals();
  });
});
