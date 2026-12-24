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
      wizardingHat: false,
      maxSpells: null,
      extraSpells: 0,
      spellLimit: limit,
      signatureLimit: 1,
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

describe("one signature spell", () => {
  /** @param {number | null} signatureLimit */
  const elf = (signatureLimit) => ({
    ...wizard(3),
    factionLores: ["athel-loren"],
    spellSelectionMode: { ...wizard(3).spellSelectionMode, signatureLimit },
  });
  /** @param {number | null} signatureLimit */
  const open = (signatureLimit) => {
    show(renderSpellSelection([/** @type {any} */ (elf(signatureLimit))]));
    bindSpellSelectors(/** @type {any} */ ({ units: [] }));
  };
  const signatures = () =>
    boxes().filter((b) => (b.dataset.spellKey ?? "").includes(":S:"));
  const counter = () => document.querySelector(".signature-count");

  it("one taken, the army's and its lore's others are disabled; the rest aren't", () => {
    open(1);
    // three of Athel Loren's, then Battle Magic's
    expect(signatures()).toHaveLength(4);
    expect(counter()?.textContent).toBe("0 / 1 signature spells (S)");
    tick(signatures()[0]);
    expect(counter()?.textContent).toBe("1 / 1 signature spells (S)");
    expect(signatures().map((b) => b.disabled)).toEqual([
      false,
      true,
      true,
      true,
    ]);
    const numbered = boxes().filter((b) => !signatures().includes(b));
    expect(numbered.some((b) => b.disabled)).toBe(false);
    tick(signatures()[0]);
    expect(boxes().some((b) => b.disabled)).toBe(false);
  });

  it("two where an item says so", () => {
    open(2);
    tick(signatures()[0]);
    expect(signatures().some((b) => b.disabled)).toBe(false);
    tick(signatures()[3]);
    expect(signatures().filter((b) => b.disabled)).toHaveLength(2);
  });

  it("no limit, no counter", () => {
    open(null);
    expect(counter()).toBeNull();
    tick(signatures()[0]);
    tick(signatures()[1]);
    expect(signatures().some((b) => b.disabled)).toBe(false);
  });

  it("no counter when only one is on offer", () => {
    show(renderSpellSelection([wizard(3)]));
    expect(counter()).toBeNull();
  });

  it("holds for a Wizard whose Level the list doesn't give", () => {
    const caster = elf(1);
    caster.spellSelectionMode.spellLimit = null;
    show(renderSpellSelection([/** @type {any} */ (caster)]));
    bindSpellSelectors(/** @type {any} */ ({ units: [] }));
    tick(signatures()[0]);
    expect(signatures().filter((b) => b.disabled)).toHaveLength(3);
  });

  it("keeps a saved selection over it, shown red", () => {
    open(1);
    const [a, b] = signatures().map((s) => s.dataset.spellKey ?? "");
    saveSpellSelections({ w1: { [a]: true, [b]: true } });
    open(1);
    expect(counter()?.textContent).toBe("2 / 1 signature spells (S)");
    expect(counter()?.className).toContain("text-wh-red");
    expect(boxes().filter((x) => x.checked)).toHaveLength(2);
  });
});
