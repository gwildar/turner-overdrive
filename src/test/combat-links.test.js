import { describe, it, expect, beforeEach } from "vitest";
import { defined, findAll } from "./typed.js";
import { byId } from "../dom.js";
import { renderGameScreen } from "../screens/game.js";
import { installInfoModal } from "../tools/info-sheet.js";
import { getAllSubPhases } from "../phases.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveUnitStatus,
} from "../state.js";
import { getApp, loadArmy, startGame } from "./helpers.js";

const all = getAllSubPhases();
installInfoModal();

/** The Choose & Fight cards of an army */
function fight(fixture, before = (/** @type {any} */ army) => army) {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy(fixture);
  startGame(army);
  before(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
}

/** @param {string} name */
const card = (name) =>
  defined(
    findAll(getApp(), "main [data-card]").find((el) =>
      el.querySelector(".font-semibold")?.textContent?.startsWith(name),
    ),
  );

/** the card's rules section (chips) */
const chipNames = (el) =>
  findAll(el, "[data-chips] [data-info]").map((b) => b.textContent.trim());

/** @param {HTMLElement} el @param {string} text */
const link = (el, text) =>
  defined(
    // after any icon (🏳️ a banner)
    findAll(el, "[data-info]").find((b) => b.textContent.trim().endsWith(text)),
  );

describe("combat card links", () => {
  beforeEach(() => fight("tsn-june"));

  it("a magic weapon's name opens it; the rules leave it out", () => {
    const master = card("Dark Elf Master");
    link(master, "Spelleater Axe").click();
    expect(byId("info-sheet").textContent).toContain("Spelleater Axe");
    expect(chipNames(master)).not.toContain("Spelleater Axe");
  });

  it("every banner opens its rules; the rules leave it out", () => {
    const master = card("Dark Elf Master");
    link(master, "Banner of Swirling Wind").click();
    expect(byId("info-sheet").textContent).toContain("Banner of Swirling Wind");
    const elves = card("Witch Elves");
    link(elves, "Banner of Har Ganeth").click();
    expect(byId("info-sheet").textContent).toContain("Banner of Har Ganeth");
    expect(chipNames(elves)).not.toContain("Banner of Har Ganeth");
  });

  /** @param {HTMLElement} el @param {string} text */
  const attack = (el, text) =>
    defined(
      findAll(el, "[data-weapon] [data-info]").find((b) =>
        b.textContent.includes(text),
      ),
    );

  it("Poisoned and Magical Attacks open from under their weapon, with their icon, not in the rules", () => {
    const elves = card("Witch Elves");
    const poison = attack(elves, "Poisoned Attacks");
    expect(poison.textContent).toContain("☠");
    expect(chipNames(elves)).not.toContain("Poisoned Attacks");
    poison.click();
    expect(byId("info-sheet").textContent).toContain("Poisoned Attacks");
    const master = card("Dark Elf Master");
    expect(attack(master, "Magical Attacks").textContent).toContain("✨");
    expect(chipNames(master)).not.toContain("Magical Attacks");
    // not by the weapon's name
    const name = defined(link(master, "Spelleater Axe").parentElement);
    expect(name.textContent).not.toContain("✨");
  });

  it("a crew's weapons show their Poisoned Attacks; a magic weapon doesn't, and the rules leave it out", () => {
    const hag = card("Death Hag");
    const rows = findAll(hag, "[data-weapon]");
    const hammer = defined(
      rows.find((r) => r.textContent.includes("Meteor Hammer")),
    );
    const crew = defined(
      rows.find((r) => r.textContent.includes("Additional Hand Weapon")),
    );
    expect(hammer.textContent).not.toContain("Poisoned Attacks");
    expect(crew.textContent).toContain("Poisoned Attacks");
    expect(chipNames(hag)).not.toContain("Poisoned Attacks");
  });
});

it("a slain character in a unit fades; the unit doesn't", () => {
  fight("tsn-june", (army) => {
    const id = (name) =>
      defined(army.units.find((u) => u.name.startsWith(name))).id;
    saveCharacterAssignments({ [id("Dark Elf Master")]: id("Witch Elf") });
    saveUnitStatus(id("Dark Elf Master"), "destroyed", true);
  });
  const elves = card("Witch Elves");
  const master = defined(elves.querySelector("[data-joined] [data-row-name]"));
  expect(master.textContent).toContain("Dark Elf Master");
  expect(master.className).toContain("opacity-60");
  const own = defined(elves.querySelector("[data-row-name]"));
  expect(own.className).not.toContain("opacity-60");
});

describe("Stomp links", () => {
  beforeEach(() => fight("tsn-june"));

  it("shows the Strength of the hits beside Stomp", () => {
    const stomps = findAll(getApp(), "main [data-info]").filter((b) =>
      b.textContent.includes("Stomp "),
    );
    expect(stomps.length).toBeGreaterThan(0);
    for (const b of stomps) expect(b.textContent).toMatch(/Stomp \S+ S\d+/);
  });

  it("each Stomp opens its own value, not another unit's", () => {
    const stomps = findAll(getApp(), "main [data-info]").filter((b) =>
      b.textContent.includes("Stomp "),
    );
    const valueOf = (/** @type {Element} */ b) =>
      (b.textContent ?? "").trim().split("Stomp ")[1].split(" S")[0];
    const values = new Set(stomps.map(valueOf));
    expect(values.size).toBeGreaterThan(1); // D3 and D3+1
    for (const b of stomps) {
      const value = valueOf(b);
      b.click();
      const title = defined(
        byId("info-sheet").querySelector("h2, h3, .font-bold"),
      ).textContent;
      const shown = title.match(/\(([^)]*)\)/)?.[1];
      if (shown) expect(shown).toBe(value);
    }
  });
});

it("a weapon's attack rule shows only its name, not whose it is", () => {
  fight("de-renegade");
  const warlocks = card("Doomfire Warlocks");
  const poison = findAll(warlocks, "[data-weapon] [data-info]").filter((b) =>
    b.textContent.includes("Poisoned Attacks"),
  );
  expect(poison.length).toBeGreaterThan(0);
  for (const b of poison) expect(b.textContent).not.toContain("only");
});
