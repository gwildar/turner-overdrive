import fs from "node:fs";
import { describe, it, expect, beforeEach } from "vitest";
import { importArmy, getCasters } from "../army.js";
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../screens/spell-selection.js";
import { saveSpellSelections } from "../state.js";
import { byId, find } from "../dom.js";
import { defined } from "./typed.js";

/**
 * Select Spells for a caster, with an item of its list swapped for another
 * (or its list as it is)
 * @param {string} fixture
 * @param {string} name - the caster's
 * @param {[string, string]} [swap]
 */
function open(fixture, name, [from, to] = ["", ""]) {
  const text = fs.readFileSync(`src/test/fixtures/${fixture}.owb.json`, "utf8");
  const army = importArmy(JSON.parse(from ? text.replaceAll(from, to) : text));
  const caster = defined(
    getCasters(army).find(
      (c) =>
        c.name === name && (!to || c.magicItems.some((i) => i.name === to)),
    ),
  );
  byId("app").innerHTML = renderSpellSelection([caster]);
  bindSpellSelectors(army);
}

/** @returns {HTMLInputElement[]} a lore's boxes */
const boxes = (/** @type {string} */ lore) => [
  .../** @type {NodeListOf<HTMLInputElement>} */ (
    document.querySelectorAll(`[data-spell-key^="${lore}:"]`)
  ),
];
const tick = (/** @type {string} */ lore, n = 0) => {
  const box = boxes(lore)[n];
  expect(box.disabled, `${lore} ${n}`).toBe(false);
  box.click();
};
/** How many of a lore's boxes can be ticked */
const free = (/** @type {string} */ lore) =>
  boxes(lore).filter((b) => !b.checked && !b.disabled).length;

beforeEach(() => saveSpellSelections({}));

describe("Wandering Deliberations: one spell of the Lore of Lustria", () => {
  beforeEach(() =>
    open("lizardmen", "Slann Mage-Priest", [
      "Arch-Lightning Rod",
      "Wandering Deliberations",
    ]),
  );

  it("disables the other once one is ticked, and nothing else", () => {
    tick("lustria-v1.5");
    expect(free("lustria-v1.5")).toBe(0);
    expect(free("battle-magic")).toBe(1);
    tick("lustria-v1.5");
    expect(free("lustria-v1.5")).toBe(2);
  });
});

describe("Cloak of Po Mei: all of Yin or all of Yang", () => {
  // a Level 1 Wizard with the Lore of Yang
  beforeEach(() => {
    open("grand-cathay", "Shugengan General", [
      "Ring of Jet",
      "Cloak of Po Mei",
    ]);
    /** @type {HTMLElement} */ (
      find(document, '[data-lore-pick="battle-magic"]')
    ).click();
  });

  it("two of Yang: none of Yin", () => {
    tick("yang", 0);
    expect(free("yin")).toBe(3);
    tick("yang", 1);
    expect(free("yin")).toBe(0);
    expect(free("yang")).toBe(1);
  });

  it("all of Yin, and one of its own Yang for the spell it rolled", () => {
    for (const n of [0, 1, 2]) tick("yin", n);
    tick("yang");
    expect(free("yang") + free("battle-magic")).toBe(0);
  });

  it("all of Yang, and the spell it rolled or its signature", () => {
    for (const n of [0, 1, 2]) tick("yang", n);
    expect(free("yin")).toBe(0);
    expect(free("battle-magic")).toBe(7);
    tick("battle-magic", 0);
    expect(free("battle-magic")).toBe(0);
  });

  it("no more rolled spells than its Level", () => {
    tick("battle-magic", 1);
    expect(free("battle-magic")).toBe(0);
    // its swap would replace the one spell it rolled: Yin and Yang are left
    expect(free("yin")).toBe(3);
    tick("yin");
    expect(free("yang")).toBe(0);
  });
});

describe("Miao Ying: her own signature spell", () => {
  it("is offered, and is one of the two she may swap for", () => {
    open("grand-cathay-miao-ying", "Miao Ying");
    expect(find(document, '[data-spell-key^="storm-winds:"]')).toBeTruthy();
    tick("storm-winds");
    expect(free("yang")).toBe(3);
    tick("yang");
    expect(free("yang") + free("yin")).toBe(0);
  });
});
