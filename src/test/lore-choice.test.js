import { describe, it, expect, beforeEach } from "vitest";
import { defined, testUnit } from "./typed.js";
import { loadArmy } from "./helpers.js";
import { getCasters, loadStoredArmy } from "../army.js";
import { loreChoice, pickLore } from "../magic/rules/lore-choice.js";
import { deriveSpellSelectionMode } from "../parsers/spell-limits.js";
import { getRuleset, resolveMagicItems } from "../parsers/resolve.js";
import { saveChosenLores, saveSpellSelections } from "../state.js";
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../screens/spell-selection.js";

const THREE = ["dark-magic", "illusion", "necromancy"];

/** A Level 4 Wizard of these lores, with these items */
const wizard = (
  /** @type {string[]} */ items,
  /** @type {Partial<import("../types").Unit>} */ over = {},
) =>
  testUnit({
    id: "w1",
    name: "Wizard",
    lores: THREE,
    factionLores: ["undeath"],
    activeLore: null,
    spellSelectionMode: deriveSpellSelectionMode(
      resolveMagicItems(items),
      [],
      null,
    ),
    ...over,
  });

const app = () => defined(document.getElementById("app"));

/** Draws the Wizard's section, ready to tap */
const show = (/** @type {import("../types").Unit} */ unit) => {
  app().innerHTML = renderSpellSelection([unit]);
  bindSpellSelectors(/** @type {any} */ ({ units: [unit] }));
};
const button = (/** @type {string} */ hook) =>
  /** @type {HTMLButtonElement} */ (app().querySelector(`[${hook}]`));
const tap = (/** @type {string} */ lore) =>
  button(`data-lore-pick="${lore}"`).click();
const asks = () =>
  [...app().querySelectorAll("[data-lore-picker]")].some(
    (p) => !p.classList.contains("hidden"),
  );
/** The lores with spells on show, in order */
const shown = () => [
  ...new Set(
    [...app().querySelectorAll("[data-spell-key]")].map(
      (b) => b.getAttribute("data-spell-key")?.split(":")[0],
    ),
  ),
];
const ticked = () =>
  [...app().querySelectorAll("[data-spell-key]")]
    .filter((b) => /** @type {HTMLInputElement} */ (b).checked)
    .map((b) => b.getAttribute("data-spell-key"));

beforeEach(() => {
  localStorage.clear();
  saveSpellSelections({});
  app().innerHTML = "";
});

describe("the lores a Wizard has chosen", () => {
  it("one it has, one the list names, or none", () => {
    expect(loreChoice(wizard([], { lores: ["illusion"] })).chosen).toEqual([
      "illusion",
    ]);
    expect(loreChoice(wizard([], { activeLore: "illusion" })).chosen).toEqual([
      "illusion",
    ]);
    expect(loreChoice(wizard([]))).toEqual({
      options: THREE,
      count: 1,
      chosen: [],
    });
  });

  it("ignores one it doesn't have, and bound lores", () => {
    const unit = wizard([], {
      lores: [...THREE, "solar-engine"],
      chosenLores: ["waaagh-magic"],
    });
    expect(loreChoice(unit)).toMatchObject({ options: THREE, chosen: [] });
  });

  it("Arcane Familiar: two, the list's lore the first", () => {
    const unit = wizard(["Arcane Familiar"], { activeLore: "illusion" });
    expect(loreChoice(unit)).toMatchObject({ count: 2, chosen: ["illusion"] });
    // no more than two: nothing to ask
    const two = THREE.slice(0, 2);
    expect(
      loreChoice(wizard(["Arcane Familiar"], { lores: two })).chosen,
    ).toEqual(two);
  });

  it("Lore Familiar: one, though it has just two", () => {
    const unit = wizard(["Lore Familiar"], { lores: THREE.slice(0, 2) });
    expect(loreChoice(unit)).toMatchObject({ count: 1, chosen: [] });
  });

  it("Ogdruz Swampdigga: both of his, a Troll Hag one of hers", () => {
    const casters = getCasters(loadArmy("trolls"));
    const named = (/** @type {string} */ n) =>
      loreChoice(defined(casters.find((c) => c.name.includes(n))));
    expect(named("Ogdruz").chosen).toEqual(["troll-magic", "elementalism"]);
    expect(named("Troll Hag")).toMatchObject({ count: 1, chosen: [] });
  });

  it("Twin Heads: two in the draft, and one more spell in every version", () => {
    const mode = (/** @type {string | null} */ composition) => {
      const ruleset = getRuleset(composition, "v1.5.2.1");
      return deriveSpellSelectionMode(
        resolveMagicItems(["Twin Heads"], ruleset),
        [],
        ruleset.rulesVersion,
      );
    };
    expect(mode("doc-renegade")).toMatchObject({
      loreCount: 2,
      extraSpells: 1,
    });
    expect(mode(null)).toMatchObject({ loreCount: 1, extraSpells: 1 });
  });
});

describe("picking a lore", () => {
  const choice = (
    /** @type {number} */ count,
    /** @type {string[]} */ ...chosen
  ) => ({ options: THREE, count, chosen });

  it("one lore: the new one replaces it", () => {
    expect(pickLore(choice(1), "illusion")).toEqual(["illusion"]);
    expect(pickLore(choice(1, "illusion"), "necromancy")).toEqual([
      "necromancy",
    ]);
    expect(pickLore(choice(1, "illusion"), "illusion")).toEqual(["illusion"]);
  });

  it("two: adds, takes off, and drops the oldest when full", () => {
    expect(pickLore(choice(2, "illusion"), "necromancy")).toEqual([
      "illusion",
      "necromancy",
    ]);
    expect(pickLore(choice(2, "illusion"), "illusion")).toEqual([]);
    expect(pickLore(choice(2, "illusion", "necromancy"), "dark-magic")).toEqual(
      ["necromancy", "dark-magic"],
    );
  });
});

describe("Select Spells: the lore", () => {
  it("not named: asks, with only the army's signature spells on show", () => {
    show(wizard([]));
    expect(app().querySelector("select")).toBeNull();
    expect(asks()).toBe(true);
    expect(shown()).toEqual(["undeath"]);
    tap("necromancy");
    expect(asks()).toBe(false);
    expect(shown()).toEqual(["undeath", "necromancy"]);
  });

  it("named: shows it, and Change opens the choice", () => {
    show(wizard([], { activeLore: "necromancy" }));
    expect(asks()).toBe(false);
    button("data-lore-change").click();
    expect(asks()).toBe(true);
    tap("illusion");
    expect(asks()).toBe(false);
    expect(shown()).toEqual(["undeath", "illusion"]);
  });

  it("its only lore: nothing to change", () => {
    show(wizard([], { lores: ["illusion"] }));
    expect(button("data-lore-change")).toBeNull();
    expect(asks()).toBe(false);
  });

  it("offers the army's signature spells to an Arcane Familiar's owner, who rolls, not a Lore Familiar's", () => {
    const lores = THREE.slice(1);
    show(wizard(["Arcane Familiar"], { lores }));
    expect(shown()).toEqual(["undeath", ...lores]);
    show(wizard(["Lore Familiar"], { activeLore: "illusion" }));
    expect(shown()).toEqual(["illusion"]);
  });

  it("puts the signature spell with its lore's others", () => {
    show(wizard([], { activeLore: "necromancy" }));
    const nums = [...app().querySelectorAll("[data-spell-key]")]
      .map((b) => String(b.getAttribute("data-spell-key")).split(":"))
      .filter(([lore]) => lore === "necromancy")
      .map(([, num]) => num);
    expect(nums).toEqual(["S", "1", "2", "3", "4", "5", "6"]);
  });

  it("a new lore unticks the old one's spells, not the army's", () => {
    const army = "undeath:S:Raise Dead";
    saveSpellSelections({
      w1: { [army]: true, "necromancy:1:Deathly Cabal": true },
    });
    show(wizard([], { activeLore: "necromancy" }));
    expect(ticked()).toHaveLength(2);
    tap("illusion");
    expect(ticked()).toEqual([army]);
    tap("necromancy");
    expect(ticked()).toEqual([army]);
  });

  it("two lores: keeps a saved game's spells as each is tapped again", () => {
    const keys = ["illusion:1:Mind Razor", "necromancy:1:Deathly Cabal"];
    saveSpellSelections({ w1: { [keys[0]]: true, [keys[1]]: true } });
    show(wizard(["Arcane Familiar"]));
    tap("illusion");
    expect(asks()).toBe(true);
    tap("necromancy");
    expect(asks()).toBe(false);
    expect(ticked()).toEqual(keys);
    tap("dark-magic"); // the oldest, Illusion, goes
    expect(ticked()).toEqual([keys[1]]);
  });

  it("two lores are kept when the army is loaded again", () => {
    const id = defined(getCasters(loadArmy("lizardmen"))[0]).id;
    const lores = ["high-magic", "necromancy"];
    saveChosenLores(id, lores);
    const unit = defined(loadStoredArmy()).units.find((u) => u.id === id);
    expect(unit?.chosenLores).toEqual(lores);
  });

  it("a lore saved by an older version still loads", () => {
    const id = defined(getCasters(loadArmy("lizardmen"))[0]).id;
    localStorage.setItem(
      "tow-active-lores",
      JSON.stringify({ [id]: "necromancy" }),
    );
    const unit = defined(
      defined(loadStoredArmy()).units.find((u) => u.id === id),
    );
    expect(loreChoice(unit).chosen).toEqual(["necromancy"]);
  });
});
