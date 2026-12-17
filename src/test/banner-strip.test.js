/**
 * Magic banners on a strip of their own, under the unit's stats: one line
 * each with what it does, a joined BSB's under the unit's own
 */
import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy } from "./helpers.js";
import { defined, findAll } from "./typed.js";
import {
  saveCharacterAssignments,
  saveUnitStatus,
  currentGame,
} from "../state.js";
import { setStepInfo, resetCoverage } from "../core/views/chip-coverage.js";
import { stepInfo } from "../core/rules/step-chips.js";
import { combatView } from "../combat/views/combat-card.js";
import { blessingControl } from "../combat/views/controls-band.js";
import { renderPanel } from "../widgets/render.js";

/** @param {string} name */
const cardOf = (army, name) => {
  resetCoverage();
  setStepInfo(stepInfo(army, "choose-fight", "combat", currentGame()));
  const d = document.createElement("div");
  d.innerHTML = renderPanel(combatView(army));
  return defined(
    findAll(d, "section > [data-card]").find((c) =>
      c.querySelector("[data-row-name]")?.textContent?.startsWith(name),
    ),
  );
};

describe("the banner strip", () => {
  let army;
  /** @type {string} */ let paladin;
  /** @type {string} */ let pegasus;
  beforeEach(() => {
    army = loadArmy("bretonnian-exiles");
    paladin = defined(army.units.find((u) => u.name.startsWith("Paladin"))).id;
    pegasus = defined(army.units.find((u) => u.name.startsWith("Pegasus"))).id;
    saveCharacterAssignments({ [paladin]: pegasus });
  });

  it("lists the unit's banner, then its joined BSB's with its bearer, on the banner ground", () => {
    const card = cardOf(army, "Pegasus Knights");
    const strip = defined(card.querySelector("[data-banners]"));
    expect(strip.className).toContain("bg-wh-banner");
    const lines = findAll(strip, "[data-banner]").map((l) =>
      (l.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(
      /^🏳️ Banner of Chalons No Stand & Shoot against it$/,
    );
    expect(lines[1]).toMatch(/^🏳️ Errantry Banner 🚩 Paladin \+1S on charge$/);
    // each on one line
    for (const l of findAll(strip, "[data-banner]")) {
      expect(l.className).toContain("whitespace-nowrap");
      // one type size along the line
      expect(l.innerHTML).not.toContain("text-[11px]");
    }
  });

  it("takes banners off the Command lines, the joined BSB's included", () => {
    const card = cardOf(army, "Pegasus Knights");
    expect(
      card.querySelectorAll('[data-command] [data-info^="item:"]'),
    ).toHaveLength(0);
    expect(
      card.querySelector('[data-joined] [data-info="item:Errantry Banner"]'),
    ).toBeNull();
    expect(
      card.querySelectorAll('[data-info="item:Errantry Banner"]'),
    ).toHaveLength(1);
  });

  it("strikes the unit's banner when its Standard is lost, not the BSB's", () => {
    saveUnitStatus(pegasus, "standardLost", true);
    const card = cardOf(army, "Pegasus Knights");
    const chip = (/** @type {string} */ n) =>
      defined(card.querySelector(`[data-banners] [data-info="item:${n}"]`));
    expect(chip("Banner of Chalons").className).toContain("line-through");
    expect(chip("Errantry Banner").className).not.toContain("line-through");
  });

  it("a BSB on its own has the strip on its own card, no bearer named", () => {
    saveCharacterAssignments({});
    const card = cardOf(army, "Paladin");
    const line = defined(card.querySelector("[data-banners] [data-banner]"));
    expect(line.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "🏳️ Errantry Banner +1S on charge",
    );
  });
});

describe("the Blessing control", () => {
  it("is labelled just Blessing", () => {
    expect(
      blessingControl({ has: true, lost: false, earned: false }, "u1")?.label,
    ).toBe("✝ Blessing");
  });
});
