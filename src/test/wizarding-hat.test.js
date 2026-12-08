import { describe, it, expect, beforeEach } from "vitest";
import { defined } from "./typed.js";
import renegade from "./fixtures/de-renegade.owb.json";
import { parseArmyList } from "../army.js";
import { deriveSpellSelectionMode } from "../parsers/resolve.js";
import { renderSpellSelection } from "../screens/spell-selection.js";
import { saveSpellSelections } from "../state.js";

beforeEach(() => {
  localStorage.clear();
  saveSpellSelections({});
});

const hatUnits = () =>
  parseArmyList(renegade).units.filter((u) =>
    u.magicItems.some((i) => i.name === "Wizarding Hat"),
  );

describe("Wizarding Hat", () => {
  it("sets the wizardingHat spell selection mode", () => {
    const mode = deriveSpellSelectionMode(
      [{ name: "Wizarding Hat" }].map((i) => /** @type {any} */ (i)),
      [],
    );
    expect(mode.wizardingHat).toBe(true);
  });

  it("makes its wearer a Level 1 Wizard with the core lores", () => {
    const unit = defined(hatUnits()[0]);
    expect(unit.isCaster).toBe(true);
    expect(unit.wizardLevel).toBe(1);
    expect(unit.lores).toContain("battle-magic");
    expect(unit.lores).toContain("necromancy");
    expect(unit.spellSelectionMode.wizardingHat).toBe(true);
  });

  it("gives its unit Stupidity", () => {
    const unit = defined(hatUnits()[0]);
    expect(unit.specialRules.some((r) => r.id === "stupidity")).toBe(true);
  });

  it("lists every lore, one pick, and a signature spell of each", () => {
    const unit = defined(hatUnits()[0]);
    const html = renderSpellSelection([unit]);
    expect(html).toContain("Wizarding Hat");
    expect(html).toContain("Battle Magic");
    expect(html).toContain("Necromancy");
    // a signature spell is not part of the one pick
    const boxes = html.match(/<input type="checkbox"[^>]*>/g) ?? [];
    const picks = boxes.filter((b) => b.includes("data-hat-pick"));
    expect(picks.length).toBeGreaterThan(0);
    expect(boxes.length).toBeGreaterThan(picks.length);
    expect(html).toContain("Hammerhand");
  });
});
