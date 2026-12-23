/**
 * The Deployment screen's Chaos Rewards panel: tap the reward each roll
 * gave a Champion of Ruin, and the character changes for the game
 */
import { describe, it, expect, beforeEach } from "vitest";
import { renderDeploymentScreen } from "../../screens/deployment.js";
import { loadStoredArmy, importArmy } from "../../army.js";
import { getChaosRewards } from "../../state.js";
import { getApp, loadArmy } from "../helpers.js";
import { defined } from "../typed.js";
import list from "../fixtures/heralds-of-darkness.owb.json";

const panel = () => defined(getApp().querySelector("#chaos-rewards"));
const text = () => panel().textContent?.replace(/\s+/g, " ") ?? "";
const tap = (/** @type {string} */ sel) =>
  /** @type {HTMLElement} */ (defined(panel().querySelector(sel))).click();
const taken = () => Object.values(getChaosRewards())[0] ?? [];

describe("the Chaos Rewards panel", () => {
  beforeEach(() => {
    importArmy(structuredClone(list));
    renderDeploymentScreen(defined(loadStoredArmy()));
  });

  it("shows each Champion of Ruin and its rolls", () => {
    expect(text()).toContain("Champion of Ruin");
    expect(text()).toContain("3 of 3 rolls left");
  });

  it("tapping a reward stores it and applies it", () => {
    tap('[data-roll="6"]');
    expect(taken()).toEqual([{ roll: 6 }]);
    expect(text()).toContain("2 of 3 rolls left");
    expect(text()).toContain("WS7");
  });

  it("a reward needing a D3 asks for it", () => {
    tap('[data-roll="12"]');
    expect(taken()).toEqual([]);
    tap('[data-d3="2"]');
    expect(taken()).toEqual([{ roll: 12, d3: 2 }]);
    expect(text()).toContain("A5");
  });

  it("Deadly Precision can't be taken twice: roll again", () => {
    const row = () =>
      /** @type {HTMLButtonElement} */ (
        defined(panel().querySelector('[data-roll="4"]'))
      );
    expect(row().textContent).not.toContain("Re-roll");
    tap('[data-roll="4"]');
    tap('[data-d3="2"]');
    expect(row().disabled).toBe(true);
    expect(row().textContent).toContain("Re-roll");
    expect(text()).toContain("2 of 3 rolls left");
    tap('[data-del="0"]');
    expect(row().disabled).toBe(false);
  });

  it("Unchecked Fury can't be taken twice either", () => {
    tap('[data-roll="8"]');
    const row = /** @type {HTMLButtonElement} */ (
      defined(panel().querySelector('[data-roll="8"]'))
    );
    expect(row.disabled).toBe(true);
    expect(row.textContent).toContain("Re-roll");
  });

  it("names what rules gained again are now", () => {
    for (const r of ["11", "11"]) tap(`[data-roll="${r}"]`);
    expect(text()).toContain("Regeneration (4+)");
    for (const i of ["1", "0"]) tap(`[data-del="${i}"]`);
    for (const r of ["3", "3"]) tap(`[data-roll="${r}"]`);
    expect(text()).toContain("Impetuous (-1 Ld)");
    expect(text()).toContain("Ld8");
  });

  it("× takes a reward off, and its roll back", () => {
    tap('[data-roll="6"]');
    tap('[data-del="0"]');
    expect(taken()).toEqual([]);
    expect(text()).toContain("3 of 3 rolls left");
    expect(text()).toContain("WS6");
  });

  it("with no rolls left, the rows can't be tapped", () => {
    for (const r of ["5", "6", "7"]) tap(`[data-roll="${r}"]`);
    expect(text()).toContain("All 3 rolled");
    expect(
      /** @type {HTMLButtonElement} */ (
        panel().querySelector('[data-roll="8"]')
      ).disabled,
    ).toBe(true);
  });

  it("an army without Ruin characters has no panel", () => {
    renderDeploymentScreen(loadArmy("dark-elves"));
    expect(getApp().querySelector("#chaos-rewards")).toBeNull();
  });
});
