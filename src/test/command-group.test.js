import { describe, it, expect, beforeEach } from "vitest";
import { defined } from "./typed.js";
import { byId } from "../dom.js";
import { loadArmy, startGame, getApp } from "./helpers.js";
import { renderGameScreen } from "../screens/game.js";
import { installInfoModal } from "../tools/info-sheet.js";
import {
  savePhaseIndex,
  saveCharacterAssignments,
  saveUnitStatus,
} from "../state.js";
import { getAllSubPhases } from "../phases.js";

installInfoModal();

/** The Knights of the Realm x7: a First Knight, a standard, a musician */
function setup() {
  localStorage.clear();
  saveCharacterAssignments({});
  const army = loadArmy("bretonnia");
  startGame(army);
  savePhaseIndex(
    getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
  );
  const knights = defined(
    army.units.find(
      (u) => u.name === "Knight of the Realm" && u.strength === 7,
    ),
  );
  const card = () => {
    renderGameScreen(army);
    return defined(
      [...getApp().querySelectorAll("main [data-card]")].find(
        (el) =>
          el.querySelector("[data-command]") &&
          /Knights of the Realm\b.*x7/.test(el.textContent ?? ""),
      ),
    );
  };
  return { army, knights, card };
}

describe("a unit's command group on its combat card", () => {
  beforeEach(() => document.getElementById("info-sheet")?.remove());

  it("names its champion, standard and musician, each opening its rule", () => {
    const { card } = setup();
    const line = defined(card().querySelector("[data-command]"));
    const links = [...line.querySelectorAll("[data-info]")].map((b) =>
      (b.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(links).toEqual([
      "\u{1F3C6} First Knight",
      "⚑ Standard",
      "\u{1F3BA} Musician",
    ]);
    // the 🎺 is no longer by the CR pill
    const crBox = defined(card().querySelector("span.ml-auto"));
    expect(crBox.textContent).not.toContain("\u{1F3BA}");
  });

  it("a lost standard is struck through, and gives no +1", () => {
    const { knights, card } = setup();
    const before = defined(card().querySelector("[data-cr]")).textContent;
    saveUnitStatus(knights.id, "standardLost", true);
    const c = card();
    const std = defined(
      [...c.querySelectorAll("[data-command] [data-info]")].find((b) =>
        /Standard/.test(b.textContent ?? ""),
      ),
    );
    expect(std.className).toContain("line-through");
    const after = defined(c.querySelector("[data-cr]")).textContent;
    expect(after).not.toBe(before);
  });

  it("a unit with nothing counted still has a CR pill, for what to add", () => {
    const { army } = setup();
    renderGameScreen(army);
    const cards = [...getApp().querySelectorAll("main [data-card]")];
    const pills = cards.map((c) => c.querySelector("[data-cr]"));
    expect(pills.every(Boolean)).toBe(true);
    expect(pills.some((p) => /\+0/.test(p?.textContent ?? ""))).toBe(true);
  });

  it("the CR pill opens its sum, and what to add in the fight", () => {
    const { card } = setup();
    /** @type {HTMLElement} */ (
      defined(card().querySelector("[data-cr]"))
    ).click();
    const sheet = byId("info-sheet").textContent ?? "";
    expect(sheet).toContain("Combat result");
    expect(sheet).toContain("Standard");
    expect(sheet).toContain("Total");
    expect(sheet).toMatch(/flank/i);
    expect(sheet).toMatch(/draw/i);
    // Knights aren't Massed Infantry
    expect(sheet).not.toContain("Massed Infantry");
  });
});
