import { describe, it, expect, beforeEach } from "vitest";
import { defined, findAll } from "./typed.js";
import { byId } from "../dom.js";
import { renderGameScreen } from "../screens/game.js";
import { installInfoModal } from "../context/chips.js";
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
    findAll(getApp(), "main .bg-wh-card").find((el) =>
      el.querySelector(".font-semibold")?.textContent?.startsWith(name),
    ),
  );

/** the card's rules section (chips) */
const chipNames = (el) =>
  findAll(el, "[data-chips] [data-info]").map((b) => b.textContent.trim());

/** @param {HTMLElement} el @param {string} text */
const link = (el, text) =>
  defined(
    findAll(el, "[data-info]").find((b) => b.textContent.trim() === text),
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

  it("Poisoned and Magical Attacks are links with their icon, not chips", () => {
    const elves = card("Witch Elves");
    const poison = link(elves, "Poisoned Attacks");
    expect(poison.parentElement?.textContent).toContain("☠");
    expect(chipNames(elves)).not.toContain("Poisoned Attacks");
    poison.click();
    expect(byId("info-sheet").textContent).toContain("Poisoned Attacks");
    const master = card("Dark Elf Master");
    const magic = link(master, "Magical Attacks");
    expect(magic.parentElement?.textContent).toContain("✨");
    expect(chipNames(master)).not.toContain("Magical Attacks");
    // the icons no longer sit by the weapon's name
    const nameCell = defined(link(master, "Spelleater Axe").closest("td"));
    expect(nameCell.textContent).not.toContain("✨");
  });

  it("a weapon's attack rules sit inline in the same 10px line as its rules", () => {
    const master = card("Dark Elf Master");
    const magic = defined(master.querySelector("[data-attack-rules]"));
    expect(magic.tagName).toBe("SPAN");
    expect(magic.className).toContain("text-[10px]");
    expect(magic.parentElement?.tagName).toBe("DIV");
  });

  it("a crew's weapons show their Poisoned Attacks; a magic weapon doesn't, and the rules leave it out", () => {
    const hag = card("Death Hag");
    const rows = findAll(hag, "tbody.text-xs");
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
  const master = defined(elves.querySelector(".joined-section"));
  expect(master.textContent).toContain("Dark Elf Master");
  expect(master.className).toContain("opacity-60");
  expect(elves.className).not.toContain("opacity-60");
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
