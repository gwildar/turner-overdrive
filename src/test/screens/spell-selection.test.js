import { defined, testUnit } from "../typed.js";
import { byId, find } from "../../dom.js";
import { describe, it, expect, beforeEach } from "vitest";
import {
  renderSpellSelection,
  bindSpellSelectors,
} from "../../screens/spell-selection.js";
import { saveSpellSelections } from "../../state.js";
import { loadArmy } from "../helpers.js";
import { getCasters, loadStoredArmy } from "../../army.js";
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
    spellSelectionMode: modeOf("Lore Familiar"),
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

  it("shows a lore selector dropdown, not all lores at once", () => {
    expect(html).toContain('class="lore-select');
  });

  it("shows spell checkboxes for the selected lore", () => {
    expect(html).toContain('class="spell-checkbox');
  });
});

describe("core lore choice persists", () => {
  function findLoreChoiceCaster(army) {
    return getCasters(army).find(
      (c) =>
        c.lores.length > 1 &&
        !c.spellSelectionMode?.canChoose &&
        !c.spellSelectionMode?.multiLore,
    );
  }

  it("keeps the chosen core lore when the army is loaded again", () => {
    const army = loadArmy("lizardmen");
    const caster = defined(findLoreChoiceCaster(army));
    expect(caster).toBeTruthy();
    const newLore = defined(caster.lores.find((l) => l !== caster.activeLore));

    byId("app").innerHTML = renderSpellSelection(getCasters(army));
    bindSpellSelectors(army);
    const select = /** @type {HTMLSelectElement} */ (
      find(document, `.lore-select[data-unit-id="${caster.id}"]`)
    );
    select.value = newLore;
    select.dispatchEvent(new Event("change"));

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

  it("gives each lore its own heading, the core lore first", () => {
    const html = renderSpellSelection([caster]);
    expect(html).not.toContain("Signature Spells:");
    const core = html.indexOf("Elementalism:");
    const faction = html.indexOf("Lore of Athel Loren:");
    expect(core).toBeGreaterThan(-1);
    expect(faction).toBeGreaterThan(core);
  });

  it("keeps the spell keys", () => {
    const html = renderSpellSelection([caster]);
    expect(html).toContain('data-spell-key="athel-loren:S:');
  });
});
