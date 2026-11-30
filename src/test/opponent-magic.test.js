import { describe, it, expect, beforeEach } from "vitest";
import { PHASES } from "../phases.js";
import {
  renderSpecialRulesForPhase,
  renderMagicForPhase,
} from "../context/special-rules-context.js";
import { loadArmy } from "./helpers.js";

const phase = (id) => PHASES.find((p) => p.id === id);
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

beforeEach(() => localStorage.clear());

describe("your opponent's turn: a Magic panel", () => {
  it("magic rules move from Special Rules to Magic (Élisse's Arcane Backlash)", () => {
    const army = loadArmy("bretonnia");
    const shooting = phase("shooting");
    const magic = text(renderMagicForPhase(army, shooting, true));
    expect(magic).toContain("Arcane Backlash");
    expect(text(renderSpecialRulesForPhase(army, shooting))).not.toContain(
      "Arcane Backlash",
    );
  });

  it("Untutored Arcanist is under Magic", () => {
    const army = loadArmy("bretonnian-exiles");
    const magic = text(renderMagicForPhase(army, phase("combat"), true));
    expect(magic).toContain("Untutored Arcanist");
  });

  it("the Miscast table is in the panel, folded away", () => {
    const html = renderMagicForPhase(
      loadArmy("bretonnia"),
      phase("combat"),
      true,
    );
    expect(html).toMatch(
      /<details[^>]*>\s*<summary[^>]*>(?:<span[^>]*>[^<]*<\/span>)?[^<]*Miscast/,
    );
  });

  it("nothing for an army with no Wizards and no magic rules", () => {
    expect(renderMagicForPhase({ units: [] }, phase("combat"), false)).toBe("");
  });
});
