import { defined } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { PHASES } from "../phases.js";
import { opponentPhaseInfo } from "../core/rules/step-chips.js";
import { renderOpponentMagicPanel } from "../magic/views/magic.js";
import { loadArmy } from "./helpers.js";
import { currentGame } from "../state.js";

const phase = (id) => defined(PHASES.find((p) => p.id === id));
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
/** The Magic panel on your opponent's turn, as the screen draws it */
const magicPanel = (army, id) =>
  renderOpponentMagicPanel(
    army,
    opponentPhaseInfo(army, phase(id), currentGame()),
  );

beforeEach(() => localStorage.clear());

describe("your opponent's turn: a Magic panel", () => {
  it("has the army's magic rules (Élisse's Arcane Backlash)", () => {
    expect(text(magicPanel(loadArmy("bretonnia"), "shooting"))).toContain(
      "Arcane Backlash",
    );
  });

  it("Untutored Arcanist is under Magic", () => {
    expect(
      text(magicPanel(loadArmy("bretonnian-exiles"), "shooting")),
    ).toContain("Untutored Arcanist");
  });

  it("the Miscast table is in the panel, folded away", () => {
    expect(magicPanel(loadArmy("bretonnia"), "shooting")).toMatch(
      /<details[^>]*>\s*<summary[^>]*>(?:<span[^>]*>[^<]*<\/span>)?[^<]*Miscast/,
    );
  });

  it("nothing for an army with no Wizards and no magic rules", () => {
    expect(magicPanel({ units: [] }, "shooting")).toBe("");
  });
});
