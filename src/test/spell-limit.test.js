import { describe, it, expect, beforeEach } from "vitest";
import { partial, defined } from "./typed.js";

/** @param {string} html */
const show = (html) => {
  defined(document.getElementById("app")).innerHTML = html;
};
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../screens/spell-selection.js";
import { saveSpellSelections } from "../state.js";

beforeEach(() => {
  localStorage.clear();
  saveSpellSelections({});
});

/** @param {number} limit */
const wizard = (limit) =>
  partial({
    id: "w1",
    name: "Test Wizard",
    lores: ["battle-magic"],
    factionLores: [],
    wizardLevel: limit,
    spellSelectionMode: {
      canChoose: false,
      loreCount: 1,
      noArmySpells: false,
      wizardingHat: false,
      maxSpells: null,
      extraSpells: 0,
      spellLimit: limit,
    },
  });

const boxes = () =>
  /** @type {HTMLInputElement[]} */ ([
    ...document.querySelectorAll(".spell-checkbox"),
  ]);

/** @param {HTMLInputElement} cb */
const tick = (cb) => {
  cb.checked = !cb.checked;
  cb.dispatchEvent(new Event("change"));
};

describe("spell limit", () => {
  it("shows a counter and disables the rest at the limit", () => {
    show(renderSpellSelection([wizard(2)]));
    bindSpellSelectors(/** @type {any} */ ({ units: [] }));
    const counter = /** @type {HTMLElement} */ (
      document.querySelector(".spell-count")
    );
    expect(counter.textContent).toBe("0 / 2 spells");
    const all = boxes();
    expect(all.length).toBeGreaterThan(3);
    tick(all[0]);
    tick(all[1]);
    expect(counter.textContent).toBe("2 / 2 spells");
    expect(all.filter((b) => b.disabled)).toHaveLength(all.length - 2);
    tick(all[0]);
    expect(counter.textContent).toBe("1 / 2 spells");
    expect(all.some((b) => b.disabled)).toBe(false);
  });

  it("fades every spell it disables, signature spells too", () => {
    show(renderSpellSelection([wizard(1)]));
    // a signature spell (S) and a numbered one
    const labels = boxes().map((b) => defined(b.closest("label")).className);
    expect(labels.length).toBeGreaterThan(3);
    for (const c of labels) expect(c).toContain("has-disabled:opacity-40");
  });

  it("keeps a saved selection over the limit and shows it red", () => {
    const html0 = renderSpellSelection([wizard(1)]);
    show(html0);
    const keys = boxes().map((b) => b.dataset.spellKey ?? "");
    saveSpellSelections({
      w1: { [keys[0]]: true, [keys[1]]: true },
    });
    show(renderSpellSelection([wizard(1)]));
    bindSpellSelectors(/** @type {any} */ ({ units: [] }));
    const counter = /** @type {HTMLElement} */ (
      document.querySelector(".spell-count")
    );
    expect(counter.textContent).toBe("2 / 1 spells");
    expect(counter.className).toContain("text-wh-red");
    expect(boxes().filter((b) => b.checked)).toHaveLength(2);
  });
});
