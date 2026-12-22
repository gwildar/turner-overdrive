import { describe, it, expect, beforeEach } from "vitest";
import { defined } from "./typed.js";
import renegade from "./fixtures/de-renegade.owb.json";
import { parseArmyList } from "../army.js";
import { deriveSpellSelectionMode } from "../parsers/spell-limits.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../screens/spell-selection.js";
import { saveSpellSelections, getSpellSelections } from "../state.js";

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
      resolveMagicItems(["Wizarding Hat"]),
      [],
      null,
    );
    expect(mode.wizardingHat).toBe(true);
  });

  it("makes its wearer a Level 1 Wizard who may roll on any Lore of Magic", () => {
    const unit = defined(hatUnits()[0]);
    expect(unit.isCaster).toBe(true);
    expect(unit.wizardLevel).toBe(1);
    expect(unit.spellSelectionMode.wizardingHat).toBe(true);
    // the core lores and the faction ones (Troll Magic, Primal Magic)
    for (const lore of [
      "battle-magic",
      "waaagh-magic",
      "troll-magic",
      "primal-magic",
    ])
      expect(unit.lores).toContain(lore);
    // not a lore that comes from a special rule, nor a bound lore
    for (const lore of ["beasts", "chaos", "vortex-of-souls"])
      expect(unit.lores).not.toContain(lore);
  });

  it("gives its unit Stupidity", () => {
    const unit = defined(hatUnits()[0]);
    expect(unit.specialRules.some((r) => r.id === "stupidity")).toBe(true);
  });

  it("offers the lores in a dropdown, and no spells until one is chosen", () => {
    const unit = defined(hatUnits()[0]);
    const html = renderSpellSelection([unit]);
    expect(html).toContain("Wizarding Hat");
    const select = defined(
      html.match(/<select class="lore-select[\s\S]*?<\/select>/)?.[0],
    );
    expect(select).toContain("Lore of Troll Magic");
    expect(select).toContain("Lore of Primal Magic");
    expect(select).not.toContain("Lore of Beasts");
    expect(html).not.toMatch(/data-spell-key/);
  });

  it("lists only the chosen lore's spells, its signature among the one pick", () => {
    const unit = defined(hatUnits()[0]);
    unit.activeLore = "troll-magic";
    const html = renderSpellSelection([unit]);
    const boxes = html.match(/<input type="checkbox"[^>]*>/g) ?? [];
    expect(boxes).toHaveLength(7);
    expect(boxes.every((b) => b.includes("data-hat-pick"))).toBe(true);
    expect(boxes.every((b) => b.includes('data-spell-key="troll-magic:'))).toBe(
      true,
    );
    expect(
      boxes.some((b) => b.includes('data-spell-key="troll-magic:S:')),
    ).toBe(true);
  });

  it("choosing a lore shows its spells, and a second pick replaces the first", () => {
    const army = parseArmyList(renegade);
    const unit = defined(
      army.units.find((u) =>
        u.magicItems.some((i) => i.name === "Wizarding Hat"),
      ),
    );
    document.body.innerHTML = renderSpellSelection([unit]);
    bindSpellSelectors(army);
    const select = /** @type {HTMLSelectElement} */ (
      document.querySelector(".lore-select")
    );
    select.value = "primal-magic";
    select.dispatchEvent(new Event("change"));
    const boxes = /** @type {HTMLInputElement[]} */ ([
      ...document.querySelectorAll("input[data-hat-pick]"),
    ]);
    expect(boxes).toHaveLength(7);
    boxes[0].checked = true;
    boxes[0].dispatchEvent(new Event("change"));
    boxes[1].checked = true;
    boxes[1].dispatchEvent(new Event("change"));
    expect(boxes[0].checked).toBe(false);
    const picked = Object.entries(getSpellSelections()[unit.id] ?? {})
      .filter(([, on]) => on)
      .map(([key]) => key);
    expect(picked).toEqual([defined(boxes[1].dataset.spellKey)]);
  });
});
