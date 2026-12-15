import { defined, testArmy, findAll } from "../typed.js";
import { find } from "../../dom.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderUnitAssignmentScreen } from "../../screens/unit-assignment.js";
import {
  getFormations,
  saveCharacterAssignments,
  saveFormationWidth,
  saveSupplementVersion,
  getCharacterAssignments,
} from "../../state.js";
import { getApp, loadArmy } from "../helpers.js";
import * as Nav from "../../navigate.js";

describe("Unit assignment screen", () => {
  let army;

  beforeEach(() => {
    saveCharacterAssignments({});
    army = loadArmy("bretonnia");
  });

  it("one column: characters on their own, then the units", () => {
    renderUnitAssignmentScreen(army);
    expect(getApp().querySelector("#solo-chars")).toBeTruthy();
    expect(getApp().querySelector("#units-list")).toBeTruthy();
    expect(getApp().querySelector("[draggable]")).toBeNull();
  });

  it("adds a character to a unit from that unit's Add character list", () => {
    const char = army.units.find((u) => u.category === "characters");
    const unit = army.units.find((u) => u.category !== "characters");
    renderUnitAssignmentScreen(army);
    const select = /** @type {HTMLSelectElement} */ (
      getApp().querySelector(`[data-add-char-to="${unit.id}"]`)
    );
    select.value = char.id;
    select.dispatchEvent(new Event("change"));
    const card = find(getApp(), `[data-card="${unit.id}"]`);
    expect(
      card.querySelector(`[data-joined] [data-card="${char.id}"]`),
    ).toBeTruthy();
    expect(
      getApp().querySelector(`#solo-chars [data-card="${char.id}"]`),
    ).toBeNull();
  });

  it("moves a character already with another unit", () => {
    const char = army.units.find((u) => u.category === "characters");
    const [first, second] = army.units.filter(
      (u) => u.category !== "characters",
    );
    saveCharacterAssignments({ [char.id]: first.id });
    renderUnitAssignmentScreen(army);
    const select = /** @type {HTMLSelectElement} */ (
      getApp().querySelector(`[data-add-char-to="${second.id}"]`)
    );
    expect(find(select, "optgroup").textContent).toContain(char.name);
    select.value = char.id;
    select.dispatchEvent(new Event("change"));
    expect(
      find(getApp(), `[data-card="${first.id}"]`).querySelector(
        `[data-joined] [data-card="${char.id}"]`,
      ),
    ).toBeNull();
    expect(
      find(getApp(), `[data-card="${second.id}"]`).querySelector(
        `[data-joined] [data-card="${char.id}"]`,
      ),
    ).toBeTruthy();
  });

  it("removes a character with its ✕", () => {
    const char = army.units.find((u) => u.category === "characters");
    const unit = army.units.find((u) => u.category !== "characters");
    saveCharacterAssignments({ [char.id]: unit.id });
    renderUnitAssignmentScreen(army);
    /** @type {HTMLElement} */ (
      getApp().querySelector(`[data-remove-char="${char.id}"]`)
    ).click();
    expect(
      getApp().querySelector(`#solo-chars [data-card="${char.id}"]`),
    ).toBeTruthy();
  });

  it("renders a card for each character unit", () => {
    renderUnitAssignmentScreen(army);
    const charCards = getApp().querySelectorAll("#solo-chars [data-card]");
    const charUnits = army.units.filter((u) =>
      ["characters", "lords", "heroes"].includes(u.category),
    );
    expect(charCards.length).toBe(charUnits.length);
  });

  it("renders a card for each non-character unit", () => {
    renderUnitAssignmentScreen(army);
    const dropZones = getApp().querySelectorAll(
      "#units-list section > [data-card]",
    );
    const regularUnits = army.units.filter(
      (u) => !["characters", "lords", "heroes"].includes(u.category),
    );
    expect(dropZones.length).toBe(regularUnits.length);
  });

  it("shows magic item names on character cards", () => {
    const charWithItems = army.units.find(
      (u) =>
        ["characters", "lords", "heroes"].includes(u.category) &&
        u.magicItems?.length > 0,
    );
    if (!charWithItems) return;
    renderUnitAssignmentScreen(army);
    const card = find(getApp(), `[data-card="${charWithItems.id}"]`);
    expect(card.textContent).toContain(charWithItems.magicItems[0].name);
  });

  it("next button exists", () => {
    renderUnitAssignmentScreen(army);
    expect(getApp().querySelector("#next-btn")).toBeTruthy();
  });

  it("pre-seeded assignments render in the unit card, not on their own", () => {
    const char = army.units.find((u) =>
      ["characters", "lords", "heroes"].includes(u.category),
    );
    const unit = army.units.find(
      (u) => !["characters", "lords", "heroes"].includes(u.category),
    );
    saveCharacterAssignments({ [char.id]: unit.id });
    renderUnitAssignmentScreen(army);
    const solo = find(getApp(), "#solo-chars");
    expect(solo.querySelector(`[data-char-id="${char.id}"]`)).toBeNull();
    const unitZone = find(getApp(), `[data-card="${unit.id}"]`);
    expect(
      unitZone.querySelector(`[data-joined] [data-card="${char.id}"]`),
    ).toBeTruthy();
  });

  it("is titled Formations, and says what it's for", () => {
    renderUnitAssignmentScreen(army);
    const main = defined(getApp().querySelector("main"));
    expect(find(main, "h2").textContent).toContain("Formations");
    const titleBlock = find(getApp(), "main > div.mb-4");
    expect(titleBlock.textContent).toContain("Rank Bonus");
  });

  it("header shows Setup on the left, army name, setup phases, no Home", () => {
    renderUnitAssignmentScreen(army);
    const header = find(getApp(), "header");
    expect(header.textContent).toContain(army.name);
    expect(header.textContent).toContain("Formations");
    expect(header.textContent).toContain("Deploy");
    expect(header.textContent).toContain("First Turn");
    expect(header.querySelector("#setup-army-btn")).toBeNull();
    expect(header.textContent).not.toContain("Home");
    expect(defined(header.querySelector("div > div")).textContent).toMatch(
      /^\s*Setup/,
    );
    expect(header.querySelector("#setup-new-game-btn")).toBeTruthy();
    expect(getApp().querySelector("footer #next-btn")).toBeTruthy();
  });

  it("shows 👑 on on the general's character card", () => {
    renderUnitAssignmentScreen(army);
    const cards = findAll(getApp(), "#solo-chars [data-card]");
    const generalCard = cards.find((c) => c.textContent.includes("\u{1F451}"));
    expect(generalCard).toBeTruthy();
  });

  it("shows 🚩 on on the BSB character card", () => {
    renderUnitAssignmentScreen(army);
    const cards = findAll(getApp(), "#solo-chars [data-card]");
    const bsbCard = cards.find((c) => c.textContent.includes("\u{1F6A9}"));
    expect(bsbCard).toBeTruthy();
  });

  it("shows 👑 on on assigned char row after assignment", () => {
    const general = army.units.find((u) => u.isGeneral);
    const unit = army.units.find(
      (u) => !["characters", "lords", "heroes"].includes(u.category),
    );
    saveCharacterAssignments({ [general.id]: unit.id });
    renderUnitAssignmentScreen(army);
    const assignedRow = find(
      getApp(),
      `[data-joined] [data-card="${general.id}"]`,
    );
    expect(assignedRow.textContent).toContain("\u{1F451}");
  });
});

describe("Unit Assignment Screen — navigation", () => {
  beforeEach(() => {
    saveCharacterAssignments({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prev-btn navigates to spell selection when army has casters", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const army = loadArmy("dark-elves"); // dark-elves has casters
    renderUnitAssignmentScreen(army);
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/spell-selection");
  });

  it("prev-btn navigates to the army when it has no casters", () => {
    const noCasterArmy = testArmy({
      name: "No Caster Army",
      armySlug: "test",
      faction: "Test",
      points: 100,
      composition: null,
      skipPhases: [],
      units: [
        {
          id: "unit-001",
          name: "Spearmen",
          category: "core",
          strength: 10,
          points: 100,
          stats: [],
          weapons: [],
          shootingWeapons: [],
          magicItems: [],
          specialRules: [],
          mount: null,
          armourSave: null,
          ward: null,
          regen: null,
          magicResistance: null,
          poisonedAttacks: false,
          stomp: null,
          impactHits: null,
          isGeneral: false,
          isBSB: false,
          hasStandard: false,
          hasMusician: false,
          isCaster: false,
          lores: [],
          activeLore: null,
          factionLores: [],
        },
      ],
    });
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderUnitAssignmentScreen(noCasterArmy);
    find(getApp(), "#prev-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/army");
  });

  it("next-btn navigates to scenario setup", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const army = loadArmy("dark-elves");
    renderUnitAssignmentScreen(army);
    find(getApp(), "#next-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/scenario-setup");
  });
});

describe("Formations: a Cauldron of Blood in the Witch Elves' ranks", () => {
  /** @type {import("../../types").Army} */
  let army;
  /** @type {import("../../types").Unit} */
  let witchElves;

  beforeEach(() => {
    localStorage.clear();
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    army = loadArmy("de-renegade-draft");
    const unit = (/** @type {string} */ key) =>
      defined(army.units.find((u) => u.id.startsWith(`${key}.`)));
    witchElves = unit("witch-elves");
    saveCharacterAssignments({ [unit("death-hag").id]: witchElves.id });
  });
  afterEach(() => saveSupplementVersion("de-renegade", "v1.5"));

  const card = () => find(getApp(), `[data-card="${witchElves.id}"]`);

  it("draws the Cauldron as one block in the ranks", () => {
    renderUnitAssignmentScreen(army);
    const blocks = findAll(card(), "[data-formation-block]");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].getAttribute("title")).toContain("Cauldron of Blood");
  });

  it("says how many places it fills", () => {
    renderUnitAssignmentScreen(army);
    expect(find(card(), "[data-formation-summary]").textContent).toContain(
      "Cauldron of Blood fills 12 places",
    );
  });

  it("only ranks with 5 Witch Elves of their own are marked +1", () => {
    saveFormationWidth(witchElves.id, 6);
    renderUnitAssignmentScreen(army);
    const grid = defined(find(card(), "[data-formation-block]").parentElement);
    const labels = [...grid.children].map((el) => el.textContent);
    expect(labels.filter((t) => t === "+1")).toHaveLength(2);
  });

  it("says the ranks beside the Cauldron don't count", () => {
    saveFormationWidth(witchElves.id, 6);
    renderUnitAssignmentScreen(army);
    const summary = find(card(), "[data-formation-summary]").textContent;
    expect(summary).toContain("ranks beside the Cauldron of Blood don't count");
    expect(summary).not.toContain("rear rank doesn't count");
  });

  it("with no bonus, says +1 needs ranks of 8 with the Cauldron in the middle", () => {
    saveFormationWidth(witchElves.id, 3);
    renderUnitAssignmentScreen(army);
    const text = card().textContent ?? "";
    expect(text).toContain("Needs 10 models 8 wide for +1");
    expect(text).toContain("5 beside the Cauldron of Blood");
    expect(text).toContain("xx ▮▮▮ xxx");
    expect(text).not.toContain("in ranks of 5 for +1");
  });

  it("can be as wide as the Witch Elves and the Cauldron in one rank", () => {
    saveFormationWidth(witchElves.id, witchElves.strength + 2);
    renderUnitAssignmentScreen(army);
    find(card(), '[data-width-unit][data-delta="1"]').click();
    expect(getFormations()[witchElves.id]).toBe(witchElves.strength + 3);
    find(card(), '[data-width-unit][data-delta="1"]').click();
    expect(getFormations()[witchElves.id]).toBe(witchElves.strength + 3);
  });

  it("can't be narrower than the Cauldron", () => {
    saveFormationWidth(witchElves.id, 3);
    renderUnitAssignmentScreen(army);
    find(card(), '[data-width-unit][data-delta="-1"]').click();
    expect(find(card(), "[data-formation-width]").textContent).toBe("3");
    expect(getFormations()[witchElves.id]).toBe(3);
  });
});

describe("Formations' unit lists", () => {
  it("are shared panels: flat rows, a joined character under its unit", () => {
    const army = loadArmy("bretonnia");
    const char = defined(army.units.find((u) => u.category === "characters"));
    const unit = defined(army.units.find((u) => u.category !== "characters"));
    saveCharacterAssignments({ [char.id]: unit.id });
    renderUnitAssignmentScreen(army);
    const card = find(getApp(), `#units-list [data-card="${unit.id}"]`);
    expect(defined(card.querySelector("[data-row]")).className).toContain(
      "border-wh-line",
    );
    expect(
      card.querySelector(`[data-joined] [data-card="${char.id}"]`),
    ).toBeTruthy();
    expect(getApp().querySelector("main div.rounded.bg-wh-card")).toBeNull();
  });

  it("Remove takes a character out of its unit", () => {
    const army = loadArmy("bretonnia");
    const char = defined(army.units.find((u) => u.category === "characters"));
    const unit = defined(army.units.find((u) => u.category !== "characters"));
    saveCharacterAssignments({ [char.id]: unit.id });
    renderUnitAssignmentScreen(army);
    /** @type {HTMLElement} */ (
      find(getApp(), `[data-remove-char="${char.id}"]`)
    ).click();
    expect(getCharacterAssignments()[char.id]).toBeUndefined();
    expect(
      getApp().querySelector(`#solo-chars [data-card="${char.id}"]`),
    ).toBeTruthy();
  });
});

describe("Formations' markup", () => {
  it("draws the formation and Add character outside any <p>", () => {
    renderUnitAssignmentScreen(loadArmy("bretonnia"));
    for (const el of findAll(
      getApp(),
      "[data-formation-summary], [data-add-char-to]",
    ))
      expect(el.closest("p")).toBeNull();
    expect(
      findAll(getApp(), "#units-list p").filter((p) => !p.textContent?.trim()),
    ).toHaveLength(0);
  });
});
