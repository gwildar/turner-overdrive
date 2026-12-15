import { defined } from "./typed.js";
import { find } from "../dom.js";
import { describe, it, expect, beforeEach } from "vitest";
import {
  templateCoverage,
  describeOffset,
  weaponBlastSize,
  usesBlastTemplate,
  TEMPLATES,
  MM_PER_INCH,
} from "../tools/blast-template.js";
import {
  openBlastTemplateTool,
  closeBlastTemplateTool,
} from "../tools/blast-template-sheet.js";
import { getTemplateToolSettings } from "../state.js";

const cover = (opts) =>
  templateCoverage({
    files: 5,
    ranks: 4,
    base: [25, 25],
    diameter: TEMPLATES[3].diameter,
    offset: { x: 0, y: 0 },
    ...opts,
  });

describe("templateCoverage", () => {
  it('3" centred on a 5×4 block of 25 mm bases', () => {
    // 76.2 mm across: the 2×2 bases around the centre (outer corners
    // 35.4 mm away) lie completely under it
    const c = cover();
    expect(c.full).toBe(2);
    expect(c.full + c.partial).toBeGreaterThan(4);
    expect(c.bases).toHaveLength(20);
    expect(c.expected).toBe(c.full + c.partial / 2);
  });

  it('a 5" template covers more than a 3"', () => {
    const small = cover();
    const large = cover({ diameter: TEMPLATES[5].diameter });
    expect(large.full).toBeGreaterThan(small.full);
  });

  it("counts nothing when the template is off the unit", () => {
    const c = cover({ offset: { x: 200, y: 0 } });
    expect(c.full + c.partial).toBe(0);
  });

  it("a base exactly filling the template's reach is partial, not full", () => {
    // one 100×100 base under a 3" (76 mm) template: can't be completely under
    const c = cover({ files: 1, ranks: 1, base: [100, 100] });
    expect(c.full).toBe(0);
    expect(c.partial).toBe(1);
  });

  it("older templates are a little smaller", () => {
    expect(TEMPLATES[3].legacy).toBeLessThan(TEMPLATES[3].diameter);
    expect(TEMPLATES[5].legacy).toBe(125);
  });
});

describe("describeOffset", () => {
  it.each([
    [{ x: 0, y: 0 }, "Centred"],
    [{ x: -MM_PER_INCH * 1.5, y: 0 }, '1½" left'],
    [{ x: MM_PER_INCH, y: MM_PER_INCH * 2 }, '1" right, 2" back'],
    [{ x: 0, y: -MM_PER_INCH / 2 }, '½" forward'],
  ])("%o → %s", (offset, text) => expect(describeOffset(offset)).toBe(text));
});

describe("weapons with blast templates", () => {
  it("reads the size from the weapon's rules", () => {
    expect(weaponBlastSize({ rules: ['Bombardment (3" blast)'] })).toBe(3);
    expect(
      weaponBlastSize({
        notes: 'shoots like a stone thrower: 5" blast template',
      }),
    ).toBe(5);
  });

  it("knows Bombardment weapons use a template even without a size", () => {
    const w = { rules: ["Bombardment (blast: see Root Eruption)"] };
    expect(usesBlastTemplate(w)).toBe(true);
    expect(weaponBlastSize(w)).toBe(null);
    expect(usesBlastTemplate({ rules: ["Quick Shot"] })).toBe(false);
  });
});

describe("blast template tool", () => {
  beforeEach(() => {
    localStorage.clear();
    closeBlastTemplateTool();
  });

  const tool = () => document.getElementById("blast-tool");
  const results = () => find(defined(tool()), "#blast-results").textContent;

  it("opens as a dialog with the unit, template and results", () => {
    openBlastTemplateTool({ size: 5 });
    expect(defined(tool()).getAttribute("role")).toBe("dialog");
    expect(defined(tool()).querySelectorAll("#blast-board rect")).toHaveLength(
      20,
    );
    expect(
      find(defined(tool()), '[data-size="5"]').getAttribute("aria-pressed"),
    ).toBe("true");
    expect(results()).toContain("Hit automatically");
    expect(results()).toContain("of 20 models");
  });

  it("changing the formation redraws the unit and is remembered", () => {
    openBlastTemplateTool();
    find(defined(tool()), '[data-step="blast-files"][data-delta="1"]').click();
    expect(defined(tool()).querySelectorAll("#blast-board rect")).toHaveLength(
      24,
    );
    expect(getTemplateToolSettings().files).toBe(6);
  });

  it("nudges the template half an inch and shows where it is", () => {
    openBlastTemplateTool();
    const offset = () => find(defined(tool()), "#blast-offset").textContent;
    expect(offset()).toBe("Centred");
    find(defined(tool()), '[data-nudge="-1,0"]').click();
    find(defined(tool()), '[data-nudge="-1,0"]').click();
    expect(offset()).toBe('1" left');
    find(defined(tool()), "[data-centre]").click();
    expect(offset()).toBe("Centred");
  });

  it("closes with Escape and the close button", () => {
    openBlastTemplateTool();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(tool()).toBeNull();
    openBlastTemplateTool();
    /** @type {HTMLElement} */ (
      defined(tool()).querySelector("#blast-close")
    ).click();
    expect(tool()).toBeNull();
  });
});

describe("template shortcuts for spells and bound spells", async () => {
  const { spellTemplateSize, TEMPLATE_SPELL_NAMES } =
    await import("../data/spells.js");
  const { renderMagicItemsContext } = await import("../context/items.js");
  const { renderMagicPanel } = await import("../context/magic.js");
  const { resolveMagicItems } = await import("../parsers/resolve.js");
  const { saveSpellSelections } = await import("../state.js");

  it("knows which spells place a template, and which size", () => {
    expect(spellTemplateSize("Doombolt")).toBe(3);
    expect(spellTemplateSize("Fiery Convocation")).toBe(5);
    expect(spellTemplateSize("Fist of Gork (or Mork)")).toBe(5);
    // vortexes are judged by eye; ordinary spells have none
    expect(spellTemplateSize("Pillar of Fire")).toBe(null);
    expect(spellTemplateSize("Word of Pain")).toBe(null);
    expect(TEMPLATE_SPELL_NAMES).toContain("Acidic Bile");
  });

  it("shows a 3\" shortcut on the Ring of Doom's bound Doombolt", () => {
    // a bound spell shown with the Shooting phase's items
    const ring = {
      name: "Ring of Doom",
      type: "enchanted-item",
      boundSpell: { spell: "Doombolt", powerLevel: 2 },
      phases: ["shooting"],
      yourTurnOnly: true,
    };
    const html = renderMagicItemsContext(
      /** @type {any} */ ({ units: [{ name: "Shade", magicItems: [ring] }] }),
      "shooting",
      "shoot",
    );
    expect(html).toContain('data-blast-template="3"');
  });

  it('shows a 3" shortcut next to Doombolt in the casting panel', () => {
    localStorage.clear();
    const caster = {
      id: "sorc",
      name: "Sorceress",
      isCaster: true,
      lores: ["dark-magic"],
      specialRules: [],
      magicItems: [],
      stats: [{ Name: "Sorceress" }],
      wizardLevel: 2,
    };
    saveSpellSelections({ sorc: { "dark-magic:S:Doombolt": true } });
    const html = renderMagicPanel(
      /** @type {any} */ ({ units: [caster] }),
      "shoot",
      ["magic-missile"],
    );
    expect(html).toContain("Doombolt");
    expect(html).toContain('data-blast-template="3"');
  });

  it("the Ring of Doom's bound Doombolt is in the Magic panel, under its bearer", () => {
    const shade = {
      id: "s",
      name: "Shade",
      specialRules: [],
      magicItems: resolveMagicItems(["Ring of Doom"]),
    };
    const html = renderMagicPanel(
      /** @type {any} */ ({ units: [shade] }),
      "shoot",
      ["magic-missile"],
    );
    expect(html).toContain("Shade");
    expect(html).toContain("Doombolt");
    expect(html).toContain("+2 to cast (Power Level)");
    expect(html).toContain('data-blast-template="3"');
  });
});
