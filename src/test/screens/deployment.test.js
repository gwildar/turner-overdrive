import { testArmy, defined } from "../typed.js";
import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderDeploymentScreen } from "../../screens/deployment.js";
import { getApp, loadArmy } from "../helpers.js";
import { getDeploymentTime } from "../../state.js";
import * as Nav from "../../navigate.js";
import { SPECIAL_RULES } from "../../data/special-rules.js";
import { resolveSpecialRules } from "../../parsers/resolve.js";

describe("Deployment screen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  afterEach(() => vi.restoreAllMocks());

  it("renders Deployment heading", () => {
    renderDeploymentScreen(army);
    expect(find(getApp(), "h2").textContent).toContain("Deployment");
  });

  it("shows setup phase header with Deploy active and army name", () => {
    renderDeploymentScreen(army);
    const header = find(getApp(), "header");
    expect(header.textContent).toContain(army.name);
    expect(header.textContent).toContain("Deploy");
    expect(header.textContent).toContain("Formations");
    expect(header.textContent).toContain("First Turn");
    expect(header.querySelector("#setup-army-btn")).toBeNull();
  });

  it("shows Next button and Back button", () => {
    renderDeploymentScreen(army);
    expect(getApp().querySelector("#next-btn")).toBeTruthy();
    expect(getApp().querySelector("#prev-btn")).toBeTruthy();
  });

  it("shows deployment sequence explainer", () => {
    renderDeploymentScreen(army);
    expect(getApp().textContent).toContain("Deployment Sequence");
    expect(getApp().textContent).toContain("Roll off");
    expect(getApp().textContent).toContain("Alternate deploying");
  });

  it("does not show Deployment Rules section when no relevant units", () => {
    const armyWithoutDeploymentRules = loadArmy("bretonnia");
    renderDeploymentScreen(armyWithoutDeploymentRules);
    expect(getApp().textContent).not.toContain("Deployment Rules");
  });

  it("shows unit card with Scouts rule when unit has Scouts", () => {
    const armyWithScouts = testArmy({
      name: "Test Army",
      units: [
        {
          id: "scouts-unit",
          name: "Shadow Warriors",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Scouts"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(armyWithScouts);
    expect(getApp().textContent).toContain("Deployment Rules");
    expect(getApp().textContent).toContain("Shadow Warriors");
    expect(getApp().textContent).toContain("Scouts");
  });

  it("shows unit card with Vanguard rule when unit has Vanguard", () => {
    const armyWithVanguard = testArmy({
      name: "Test Army",
      units: [
        {
          id: "vanguard-unit",
          name: "Outriders",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Vanguard"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(armyWithVanguard);
    expect(getApp().textContent).toContain("Deployment Rules");
    expect(getApp().textContent).toContain("Outriders");
    expect(getApp().textContent).toContain("Vanguard");
  });

  it("shows unit card with Ambushers rule when unit has Ambush alias", () => {
    const armyWithAmbush = testArmy({
      name: "Test Army",
      units: [
        {
          id: "ambush-unit",
          name: "Night Goblins",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Ambush"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(armyWithAmbush);
    expect(getApp().textContent).toContain("Deployment Rules");
    expect(getApp().textContent).toContain("Night Goblins");
    expect(getApp().textContent).toContain("Ambush");
  });

  it("does not show units without deployment rules", () => {
    const mixedArmy = testArmy({
      name: "Test Army",
      units: [
        {
          id: "scouts-unit",
          name: "Shadow Warriors",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Scouts"),
          magicItems: [],
        },
        {
          id: "normal-unit",
          name: "Spearmen",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Killing Blow"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(mixedArmy);
    expect(getApp().textContent).toContain("Shadow Warriors");
    expect(getApp().textContent).not.toContain("Spearmen");
  });

  it("shows unit card with Ambushers rule when unit has Ambushers", () => {
    const armyWithAmbushers = testArmy({
      name: "Test Army",
      units: [
        {
          id: "ambushers-unit",
          name: "Forest Goblins",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Ambushers"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(armyWithAmbushers);
    expect(getApp().textContent).toContain("Deployment Rules");
    expect(getApp().textContent).toContain("Forest Goblins");
    expect(getApp().textContent).toContain("Ambushers");
  });

  it("shows unit card when rule has parenthetical suffix like 'Scouts (Cavalry)'", () => {
    const armyWithParenRule = testArmy({
      name: "Test Army",
      units: [
        {
          id: "paren-unit",
          name: "Light Cavalry",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules("Scouts (Cavalry)"),
          magicItems: [],
        },
      ],
    });
    renderDeploymentScreen(armyWithParenRule);
    expect(getApp().textContent).toContain("Deployment Rules");
    // named as every panel names it, plural for a unit of 10
    expect(getApp().textContent).toMatch(/Light Cavalr\w* x10/);
  });

  it("Next button saves deployment time", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    localStorage.setItem("tow-start-time", String(Date.now() - 60000));
    renderDeploymentScreen(army);
    find(getApp(), "#next-btn").click();
    expect(getDeploymentTime()).not.toBeNull();
    expect(getDeploymentTime()).toBeGreaterThan(0);
  });
});

describe("Deployment Screen — navigation", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prev-btn navigates back to scenario setup", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderDeploymentScreen(army);
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/scenario-setup");
  });

  it("next-btn navigates to first turn", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    localStorage.setItem("tow-start-time", String(Date.now() - 1000));
    renderDeploymentScreen(army);
    find(getApp(), "#next-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/first-turn");
  });
});

describe("Deployment screen — rule descriptions", () => {
  const armyWithRule = (displayName) =>
    testArmy({
      name: "Test Army",
      units: [
        {
          id: "u1",
          name: "Test Unit",
          category: "core",
          strength: 10,
          specialRules: resolveSpecialRules(displayName),
          magicItems: [],
        },
      ],
    });
  const descriptionOf = (id) =>
    defined(SPECIAL_RULES.find((r) => r.id === id)).description;

  it.each([
    ["Scouts", "scouts"],
    ["Vanguard", "vanguard"],
  ])("shows the %s rule description", (displayName, id) => {
    renderDeploymentScreen(armyWithRule(displayName));
    expect(getApp().textContent).toContain(descriptionOf(id));
  });

  it("shows Ambushers' reserve-arrival text (it has no rule-level description)", () => {
    renderDeploymentScreen(armyWithRule("Ambushers"));
    expect(getApp().textContent).toContain("Roll D6 for each unit in reserve");
  });

  it("shows a post-deployment rule's description from its deployment phase entry", () => {
    renderDeploymentScreen(armyWithRule("The Arrow of Kurnous"));
    expect(getApp().textContent).toContain(
      "enemy General suffers a single S3 hit",
    );
  });
});

describe("Deployment's unit lists", () => {
  it("are shared panels: flat rows on dark grey lines, no rounded cards", () => {
    renderDeploymentScreen(loadArmy("wood-elves"));
    const rows = [...getApp().querySelectorAll("main [data-card]")];
    expect(rows.length).toBeGreaterThan(0);
    for (const card of rows) {
      const head = defined(card.querySelector("[data-row]"));
      expect(head.className).toContain("bg-wh-card");
      expect(head.className).toContain("border-wh-line");
      expect(card.innerHTML).not.toMatch(/\brounded\b/);
    }
    expect(getApp().textContent).toContain("Glade Rider");
  });
});
