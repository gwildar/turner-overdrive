/** A number a spell changed, as its card draws it: the old one, then the new */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { defined, partial } from "./typed.js";
import { getApp, startGame } from "./helpers.js";
import { find } from "../dom.js";
import { importArmy } from "../army.js";
import {
  saveActiveEffects,
  saveCharacterAssignments,
  savePhaseIndex,
} from "../state.js";
import { getAllSubPhases } from "../phases.js";
import { renderGameScreen } from "../screens/game.js";
import { renderDefensiveStatsContext } from "../combat/views/your-units.js";

describe("a number a spell changed", () => {
  /** @type {import("../types").Army} */
  let army;
  let magister = "";
  beforeEach(() => {
    localStorage.clear();
    army = startGame(
      importArmy(
        JSON.parse(
          fs.readFileSync("src/test/fixtures/hordes-of-chaos.owb.json", "utf8"),
        ),
      ),
    );
    const id = (/** @type {string} */ name) =>
      defined(army.units.find((u) => u.name === name)).id;
    magister = id("Cult Magister");
    saveCharacterAssignments({ [magister]: id("Chaos Warrior") });
    savePhaseIndex(
      getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
    );
  });
  const cast = (/** @type {string} */ name) =>
    saveActiveEffects([
      partial({
        source: "spell",
        id: "cast",
        name,
        effect: name,
        ownerId: magister,
        unitId: magister,
        until: "turn",
        round: 1,
        opponentTurn: false,
        wholeUnit: true,
      }),
    ]);
  const card = () => {
    renderGameScreen(army);
    return defined(
      [...getApp().querySelectorAll("main [data-card]")].find((c) =>
        c.textContent?.includes("Chaos Warriors"),
      ),
    );
  };
  /** The unit's own part's, not its character's */
  const own = (/** @type {Element} */ c, /** @type {string} */ sel) =>
    [...c.querySelectorAll(sel)]
      .filter((e) => !e.closest("[data-joined]"))
      .map((e) => e.textContent);

  it("old, arrow, new: I and WS, which it doesn't change, as they were", () => {
    cast("Daemonic Vessel");
    const c = card();
    expect(own(c, "[data-changed]")).toEqual(["3", "2", "7", "-3"]);
    expect(own(c, "[data-was]")).toEqual(["2▸", "1▸", "6▸", "-2▸"]);
    // the models still share one weapon line
    expect(own(c, "[data-fighter]")).toHaveLength(2);
    expect(own(c, "[data-weapon]")).toHaveLength(1);
  });

  it("a screen reader hears the new number, then what it was", () => {
    cast("Daemonic Vessel");
    const cell = defined(find(card(), "[data-changed]").parentElement);
    const heard = /** @type {Element} */ (cell.cloneNode(true));
    heard.querySelectorAll("[aria-hidden]").forEach((e) => e.remove());
    expect(heard.textContent).toBe("A3, was 2");
  });

  it("no AP before: a dash, then the AP", () => {
    cast("Daemonic Vessel");
    const joined = find(card(), "[data-joined]");
    const texts = [...joined.querySelectorAll("[data-changed]")].map(
      (e) => e.textContent,
    );
    expect(texts).toEqual(["3+1", "5", "AP-1", "3", "5", "-2"]);
  });

  it("a Ward, on the card and on Your Units; one it never had has no old one", () => {
    cast("Oaken Shield");
    const units = document.createElement("div");
    units.innerHTML = renderDefensiveStatsContext(army);
    const marks = (/** @type {Element} */ el, /** @type {string} */ sel) =>
      [...el.querySelectorAll(sel)].map((e) => e.textContent);
    for (const el of [card(), units]) {
      expect(marks(el, "[data-changed]")).toEqual(["5+", "5+"]);
      expect(marks(el, "[data-was]")).toEqual(["6+▸"]);
    }
  });

  it("ended with its ✕, the card is as it was; no spell, no marks", () => {
    const before = card().innerHTML;
    expect(before).not.toContain("data-changed");
    cast("Daemonic Vessel");
    find(card(), "[data-effect-end]").click();
    expect(card().innerHTML).toBe(before);
  });
});
