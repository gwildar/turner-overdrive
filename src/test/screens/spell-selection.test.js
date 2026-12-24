import { defined, testUnit } from "../typed.js";
import { byId, find } from "../../dom.js";
import fs from "node:fs";
import { describe, it, expect, beforeEach } from "vitest";
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../../screens/spell-selection.js";
import { saveSpellSelections } from "../../state.js";
import { loadArmy } from "../helpers.js";
import { getCasters, importArmy, loadStoredArmy } from "../../army.js";
import { deriveSpellSelectionMode } from "../../parsers/spell-limits.js";
import { resolveMagicItems } from "../../parsers/resolve.js";

/** A Wizard's spell mode with these items, as the app derives it */
const modeOf = (/** @type {string[]} */ ...items) =>
  deriveSpellSelectionMode(resolveMagicItems(items), [], null);

beforeEach(() => {
  saveSpellSelections({});
});

describe("renderSpellSelection — Arcane Familiar (multiLore)", () => {
  const caster = testUnit({
    id: "wizard.t",
    name: "Battle Wizard",
    lores: ["elementalism", "dark-magic"],
    factionLores: [],
    activeLore: null,
    spellSelectionMode: modeOf("Arcane Familiar"),
  });

  it("shows Arcane Familiar badge", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Arcane Familiar");
  });

  it("does not show Lore Familiar badge", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain("Lore Familiar");
  });

  it("shows spells from all lores", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Elementalism");
    expect(html).toContain("Dark Magic");
  });

  it("does not show a lore selector dropdown", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain('class="lore-select');
  });

  it("renders spell checkboxes", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain('class="spell-checkbox');
  });
});

describe("renderSpellSelection — Lore Familiar with multiple lores (Ogdruz)", () => {
  const caster = testUnit({
    id: "ogdruz.t",
    name: "Ogdruz Swampdigga",
    lores: ["elementalism", "troll-magic"],
    factionLores: [],
    activeLore: null,
    // his unit data's allLores
    spellSelectionMode: { ...modeOf("Lore Familiar"), loreCount: 2 },
  });

  it("shows Lore Familiar badge", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Lore Familiar");
  });

  it("does not show Arcane Familiar badge", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain("Arcane Familiar");
  });

  it("shows spells from all lores without a selector dropdown", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Elementalism");
    expect(html).toContain("Lore of Troll Magic");
    expect(html).not.toContain('class="lore-select');
  });

  it("renders spell checkboxes for each lore", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain('class="spell-checkbox');
  });
});

describe("renderSpellSelection — Lore Familiar with single lore", () => {
  const caster = testUnit({
    id: "mage.t",
    name: "Battle Mage",
    lores: ["elementalism"],
    factionLores: [],
    activeLore: "elementalism",
    spellSelectionMode: modeOf("Lore Familiar"),
  });

  it("shows Lore Familiar badge", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Lore Familiar");
  });

  it("shows all spells as checkboxes (no signature/numbered split)", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain("Signature Spells:");
    expect(html).toContain('class="spell-checkbox');
  });
});

describe("renderSpellSelection — multi-lore with no renderable lores", () => {
  const caster = testUnit({
    id: "weird.t",
    name: "Weird Wizard",
    lores: [],
    factionLores: [],
    activeLore: null,
    spellSelectionMode: modeOf("Arcane Familiar"),
  });

  it("renders the section with a no-spells message", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain("Arcane Familiar");
    expect(html).toContain("No spells available.");
  });
});

describe("renderSpellSelection — Lore Familiar with many lore options (Supreme Sorceress)", () => {
  let html;

  beforeEach(() => {
    const army = loadArmy("dark-elves");
    const casters = getCasters(army);
    const sorceress = defined(
      casters.find((c) => c.name === "Supreme Sorceress"),
    );
    html = renderSpellSelection([sorceress]);
  });

  it("shows Lore Familiar badge", () => {
    expect(html).toContain("Lore Familiar");
  });

  it("does not show Arcane Familiar badge", () => {
    expect(html).not.toContain("Arcane Familiar");
  });

  it("asks which lore, with no spells until one is chosen", () => {
    expect(html).toContain("Which lore did you choose?");
    expect(html).not.toContain('class="spell-checkbox');
  });
});

describe("core lore choice persists", () => {
  function findLoreChoiceCaster(army) {
    return getCasters(army).find(
      (c) =>
        c.lores.length > 1 &&
        !c.spellSelectionMode?.canChoose &&
        c.spellSelectionMode?.loreCount === 1,
    );
  }

  it("keeps the chosen core lore when the army is loaded again", () => {
    const army = loadArmy("lizardmen");
    const caster = defined(findLoreChoiceCaster(army));
    expect(caster).toBeTruthy();
    const newLore = defined(caster.lores.find((l) => l !== caster.activeLore));

    byId("app").innerHTML = renderSpellSelection(getCasters(army));
    bindSpellSelectors(army);
    /** @type {HTMLButtonElement} */ (
      find(
        document,
        `[data-caster="${caster.id}"] [data-lore-pick="${newLore}"]`,
      )
    ).click();

    const reloaded = defined(
      defined(loadStoredArmy()).units.find((u) => u.id === caster.id),
    );
    expect(reloaded.activeLore).toBe(newLore);
  });
});

describe("renderSpellSelection — signature spells grouped by lore", () => {
  const caster = testUnit({
    id: "sig.t",
    name: "Sig Caster",
    lores: ["elementalism"],
    factionLores: ["athel-loren"],
    activeLore: "elementalism",
    spellSelectionMode: modeOf(),
  });

  it("gives each lore its own heading, the army's first", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain("Signature Spells:");
    const core = html.indexOf(">Elementalism<");
    const faction = html.indexOf(">Lore of Athel Loren<");
    expect(faction).toBeGreaterThan(-1);
    expect(core).toBeGreaterThan(faction);
  });

  it("keeps the spell keys", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain('data-spell-key="athel-loren:S:');
  });
});

describe("renderSpellSelection — items that give more spells", () => {
  /**
   * A caster's section, with an item of its list swapped for another
   * @param {string} fixture
   * @param {string} name - the caster's
   * @param {[string, string]} swap
   */
  const sectionOf = (fixture, name, [from, to]) => {
    const text = fs.readFileSync(
      `src/test/fixtures/${fixture}.owb.json`,
      "utf8",
    );
    const army = importArmy(JSON.parse(text.replaceAll(from, to)));
    const caster = defined(
      getCasters(army).find(
        (c) => c.name === name && c.magicItems.some((i) => i.name === to),
      ),
    );
    byId("app").innerHTML = renderSpellSelection([caster]);
    return byId("app");
  };
  const loresShown = (/** @type {HTMLElement} */ el) => [
    ...new Set(
      [
        .../** @type {NodeListOf<HTMLElement>} */ (
          el.querySelectorAll("[data-spell-key]")
        ),
      ].map((b) => (b.dataset.spellKey ?? "").split(":")[0]),
    ),
  ];

  it("Wandering Deliberations: four signature spells, of any of its lores", () => {
    const el = sectionOf("lizardmen", "Slann Mage-Priest", [
      "Arch-Lightning Rod",
      "Wandering Deliberations",
    ]);
    // the list's rules version's own Lore of Lustria
    expect(loresShown(el)).toEqual([
      "lustria-v1.5",
      "battle-magic",
      "daemonology",
      "dark-magic",
      "elementalism",
      "high-magic",
      "illusion",
      "necromancy",
    ]);
    expect(
      el.querySelector('[data-spell-key]:not([data-spell-key*=":S:"])'),
    ).toBeNull();
    expect(el.querySelector("[data-lore-picker]")).toBeNull();
    expect(find(el, ".spell-count").textContent).toBe("0 / 4 spells");
  });

  it("Cloak of Po Mei: three more spells, and the other lore on offer", () => {
    const el = sectionOf("grand-cathay", "Shugengan General", [
      "Ring of Jet",
      "Cloak of Po Mei",
    ]);
    expect(loresShown(el).slice(0, 2)).toEqual(["yang", "yin"]);
    expect(find(el, ".spell-count").textContent).toBe("0 / 4 spells");
  });
});
