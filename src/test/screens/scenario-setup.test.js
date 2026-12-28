import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderScenarioSetupScreen } from "../../screens/scenario-setup.js";
import { getApp, loadArmy } from "../helpers.js";
import {
  saveCharacterAssignments,
  getScenarioOptions,
  saveScenarioOptions,
} from "../../state.js";
import { renderMiscastTable } from "../../magic/views/miscast.js";
import * as Nav from "../../navigate.js";

describe("Scenario Setup Screen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  it("renders Scenario Setup heading", () => {
    renderScenarioSetupScreen(army);
    expect(find(getApp(), "h2").textContent).toContain("Scenario Setup");
  });

  it("shows next-btn and prev-btn", () => {
    renderScenarioSetupScreen(army);
    expect(getApp().querySelector("#next-btn")).toBeTruthy();
    expect(getApp().querySelector("#prev-btn")).toBeTruthy();
  });
});

describe("Scenario Setup Screen — navigation", () => {
  let army;

  beforeEach(() => {
    saveCharacterAssignments({});
    army = loadArmy("dark-elves");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prev-btn navigates back to unit assignment", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderScenarioSetupScreen(army);
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/unit-assignment");
  });

  it("next-btn navigates to the spells", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderScenarioSetupScreen(army);
    find(getApp(), "#next-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/spell-selection");
  });
});

describe("Scenario Setup Screen — Winds of Magic", () => {
  let army;

  beforeEach(() => {
    localStorage.removeItem("tow-scenario");
    army = loadArmy("dark-elves");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem("tow-scenario");
  });

  const radio = (/** @type {string} */ id) =>
    /** @type {HTMLInputElement} */ (
      find(getApp(), `[name=winds][value=${id}]`)
    );

  it("is one choice, none by default", () => {
    renderScenarioSetupScreen(army);
    expect(getApp().querySelectorAll("[name=winds]")).toHaveLength(3);
    expect(radio("none").checked).toBe(true);
    radio("channelling").click();
    radio("ploys").click();
    expect(radio("channelling").checked).toBe(false);
  });

  it.each(["none", "channelling", "ploys"])("saves %s", (id) => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderScenarioSetupScreen(army);
    radio(id).click();
    find(getApp(), "#next-btn").click();
    expect(getScenarioOptions().winds).toBe(id);
    renderScenarioSetupScreen(army);
    expect(radio(id).checked).toBe(true);
  });

  it.each(/** @type {const} */ (["channelling", "ploys"]))(
    "%s uses the Disastrous Miscast table",
    (winds) => {
      expect(renderMiscastTable()).toContain("Dimensional Cascade");
      saveScenarioOptions({ ...getScenarioOptions(), winds });
      expect(renderMiscastTable()).toContain("A Tear in Reality");
      expect(renderMiscastTable()).not.toContain("Dimensional Cascade");
    },
  );

  it("a game saved with the two old settings keeps its rules", () => {
    const saved = (/** @type {object} */ o) => {
      localStorage.setItem("tow-scenario", JSON.stringify(o));
      return getScenarioOptions().winds;
    };
    expect(saved({ channelling: true, disastrousMiscasts: true })).toBe(
      "channelling",
    );
    expect(saved({ channelling: false, disastrousMiscasts: true })).toBe(
      "ploys",
    );
    expect(saved({ channelling: false, disastrousMiscasts: false })).toBe(
      "none",
    );
  });

  it("options saved before the setting existed default to the standard table", () => {
    localStorage.setItem(
      "tow-scenario",
      JSON.stringify({ domination: true, specialFeatures: false }),
    );
    expect(getScenarioOptions().winds).toBe("none");
    expect(renderMiscastTable()).toContain("Dimensional Cascade");
  });
});
