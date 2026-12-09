import { fightersOf } from "../parsers/profiles.js";
import { defined, findAll } from "./typed.js";
import { find } from "../dom.js";
import { describe, it, expect, beforeEach } from "vitest";
import { renderGameScreen } from "../screens/game.js";
import { loadArmy, startGame, getApp } from "./helpers.js";
import { savePhaseIndex } from "../state.js";

describe("Unit Champions", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnian-exiles");
    startGame(army);
  });

  it("shows both Warden and Grail Monk for Yeomen Guard in combat phase", () => {
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const yeomenCard = defined(
      findAll(combatPanel, ".bg-wh-card").find(
        (el) =>
          el.textContent.toLowerCase().includes("yeoman guard") ||
          el.textContent.toLowerCase().includes("yeomen guard"),
      ),
    );
    expect(yeomenCard).toBeTruthy();
    expect(yeomenCard.textContent).toContain("Warden");
    expect(yeomenCard.textContent).toContain("Grail Monk");
  });
});

describe("fightersOf champions", () => {
  const line = (o) => ({ Name: "X", WS: "3", I: "3", S: "3", ...o });

  it("doesn't treat war machine crew as a champion", () => {
    const unit = {
      id: "cannon.1",
      name: "Cannon",
      category: "war machines",
      stats: [
        line({ Name: "Cannon", A: "-", T: "7", W: "3", Ld: "-", crewed: true }),
        line({ Name: "Crew", A: "1", T: "3", W: "1", Ld: "7" }),
      ],
      weapons: [],
      specialRules: [],
      magicItems: [],
    };
    const roles = fightersOf(/** @type {any} */ (unit))?.fighters.map(
      (f) => f.role,
    );
    expect(roles).not.toContain("champion");
    expect(roles).toContain("crew");
  });

  it("still finds a real champion", () => {
    const unit = {
      id: "guard.1",
      name: "Guard",
      category: "core",
      stats: [
        line({ Name: "Guard", A: "1", T: "3", W: "1", Ld: "7" }),
        line({ Name: "Captain", A: "2", T: "3", W: "1", Ld: "8" }),
      ],
      weapons: [],
      specialRules: [],
      magicItems: [],
    };
    const roles = fightersOf(/** @type {any} */ (unit))?.fighters.map(
      (f) => f.role,
    );
    expect(roles).toContain("champion");
  });
});
