import { defined } from "./typed.js";
import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { convertArmyFile, importArmy, parseArmyList } from "../army.js";
import {
  isBattleBuilderList,
  bbToList,
} from "../parsers/from-battle-builder.js";
import { hasRule } from "../utils/rules.js";
import catalog from "../data/battle-builder-catalog.json";
import {
  getSupplementVersion,
  getArmySource,
  getArmySourceConverted,
  saveArmySourceConverted,
} from "../state.js";

const dir = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  "fixtures",
);
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const DE = load("dark-elves-monster-mash.bb.json");
const BRET = load("bretonnian-exiles.bb.json");
const total = (army) => army.units.reduce((s, u) => s + u.points, 0);

beforeEach(() => localStorage.clear());

describe("Battle Builder (.bb.json) import", () => {
  it("detects Battle Builder lists and not OWB ones", () => {
    expect(isBattleBuilderList(DE)).toBe(true);
    expect(isBattleBuilderList(load("de-renegade-draft.owb.json"))).toBe(false);
  });

  it("keeps a full command group, even a musician listed with a shield", () => {
    const army = parseArmyList(bbToList(BRET, catalog));
    const yeomen = defined(
      army.units.find((u) => u.name === "les Cavaliers Pleutres"),
    );
    expect(yeomen.hasChampion).toBe(true);
    expect(yeomen.hasStandard).toBe(true);
    expect(yeomen.hasMusician).toBe(true);
  });

  it("asks for conversion before parsing", () => {
    expect(() => parseArmyList(DE)).toThrow(/converted/);
  });

  it("maps faction and force template to army and composition", async () => {
    const de = parseArmyList(await convertArmyFile(DE));
    expect(de.composition).toBe("de-renegade");
    const bret = parseArmyList(await convertArmyFile(BRET));
    expect(bret.composition).toBe("bretonnian-exiles");
  });

  it("adds up points from base costs, options and items", async () => {
    expect(total(parseArmyList(await convertArmyFile(BRET)))).toBe(1996);
    const de = parseArmyList(await convertArmyFile(DE));
    const dreadlord = defined(
      de.units.find((u) => u.name === "Dark Elf Dreadlord"),
    );
    // 130 + lance 4 + full plate 6 + Black Dragon 280 + two 40-pt items
    expect(dreadlord.points).toBe(500);
  });

  it("gives every unit stats", async () => {
    for (const list of [DE, BRET]) {
      const army = parseArmyList(await convertArmyFile(list));
      for (const u of army.units)
        expect(u.stats.length, u.name).toBeGreaterThan(0);
    }
  });

  it("keeps custom names, mounts, items, weapons and lores", async () => {
    const bret = parseArmyList(await convertArmyFile(BRET));
    const wizard = defined(bret.units.find((u) => u.activeLore));
    expect(wizard.activeLore).toBe("dark-magic");
    expect(wizard.mount?.name).toBe("Warhorse");
    expect(wizard.magicItems.map((i) => i.name)).toContain("Ring of Doom");

    const de = parseArmyList(await convertArmyFile(DE));
    const dreadlord = defined(
      de.units.find((u) => u.name === "Dark Elf Dreadlord"),
    );
    expect(dreadlord.mount?.name).toBe("Black Dragon");
    expect(dreadlord.weapons.map((w) => w.name)).toEqual(
      expect.arrayContaining(["Hand Weapon", "Lance"]),
    );
    const crossbows = defined(de.units.find((u) => /Crossbow/.test(u.name)));
    expect(crossbows.shootingWeapons.map((w) => w.name)).toEqual([
      "Repeater Crossbow",
    ]);
    const riders = de.units.filter((u) => u.name.startsWith("Dark Rider"));
    expect(riders[0].shootingWeapons.map((w) => w.name)).toContain(
      "Repeater Crossbow",
    );
  });

  it("stores the uploaded file, and a converted copy", async () => {
    importArmy(await convertArmyFile(DE), DE);
    expect(getArmySource()).toEqual(DE);
    expect(getArmySourceConverted()?.army).toBe("dark-elves");
  });

  it("maps units Battle Builder names differently", () => {
    const owb = bbToList(
      {
        factionId: "tow/beastmen-brayherds",
        forceTemplateId: "tow/beastmen-brayherds/wild-herd",
        units: [{ unitEntryId: "tow/beastmen-brayherds/centigor-chieftain" }],
      },
      catalog,
    );
    const [unit] = parseArmyList(owb).units;
    expect(unit.stats[0].Name).toBe("Warhoof");
  });

  it("imports the VC Renegade Vampire Lord with the list's rules version", () => {
    const owb = bbToList(
      {
        factionId: "tow/vampire-counts",
        forceTemplateId: "tow/vampire-counts/vc-renegade-v2",
        units: [{ unitEntryId: "tow/vampire-counts/vampire-lord" }],
      },
      catalog,
    );
    expect(owb.composition).toBe("vc-renegade");
    expect(owb.supplementVersion).toBe("v1.5.3.1");
    const [unit] = importArmy(owb).units;
    expect(getSupplementVersion("vc-renegade")).toBe("v1.5.3.1");
    expect(unit.stats[0]).toMatchObject({ Name: "Vampire Lord", W: "4" });
  });

  it("sets the Renegade version from the force template", async () => {
    const v1 = { ...DE, forceTemplateId: "tow/dark-elves/de-renegade-v1" };
    importArmy(await convertArmyFile(v1));
    expect(getSupplementVersion("de-renegade")).toBe("v1.5");
    importArmy(await convertArmyFile(DE));
    expect(getSupplementVersion("de-renegade")).toBe("v1.5.3.2.1");
  });

  it("reads the final's options: Reserve Move and Drilled", async () => {
    const army = importArmy(
      await convertArmyFile(load("dark-elves-final.bb.json")),
    );
    expect(army.supplementVersion).toBe("v1.5.3.2.1");
    /** @param {string} name */
    const rules = (name) =>
      army.units
        .filter((u) => u.name === name)
        .map((u) => u.specialRules.map((r) => r.displayName));
    const riders = rules("Dark Rider");
    expect(riders).toHaveLength(2);
    for (const r of riders)
      expect(r).toEqual(
        expect.arrayContaining(["Reserve Move", "Fire & Flee"]),
      );
    expect(rules("Cold One Knight")[0]).toContain("Drilled");
    expect(total(army)).toBe(1998);
  });

  it("imports Gargantuan Treemen with their default weapons and lore", () => {
    const owb = bbToList(
      {
        factionId: "tow/wood-elf-realms",
        forceTemplateId: "tow/wood-elf-realms/grand-army",
        units: [
          {
            unitEntryId: "tow/wood-elf-realms/gargantuan-treeman-ancient",
            selectedOptions: [
              {
                groupId: "gargantuan-treeman-ancient-lore",
                optionId: "lore-of-the-wilds",
              },
            ],
          },
          { unitEntryId: "tow/wood-elf-realms/gargantuan-treeman" },
        ],
      },
      catalog,
    );
    const [ancient, treeman] = parseArmyList(owb).units;
    expect(ancient.stats[0].Name).toBe("Gargantuan Treeman Ancient");
    expect(ancient.activeLore).toBe("the-wilds");
    expect(ancient.unitStrength).toBe(7);
    expect(treeman.weapons.map((w) => w.name)).toContain("Huge Oaken Fists");
    expect(treeman.shootingWeapons.map((w) => w.name)).toEqual([
      "Root Eruption",
    ]);
    expect(treeman.armourSave).toBe("4+");
    expect(treeman.points).toBe(300);
  });

  it("uses the force template's Renegade costs and rules", async () => {
    const army = importArmy(await convertArmyFile(DE));
    expect(total(army)).toBe(2406);
    const hydra = defined(army.units.find((u) => u.name === "War Hydra"));
    const kharibdyss = defined(army.units.find((u) => u.name === "Kharibdyss"));
    expect(hydra.points).toBe(175);
    expect(kharibdyss.points).toBe(165);
    expect(hydra.armourSave).toBe("5+");
    expect(hydra.specialRules.map((r) => r.displayName)).toContain("Flammable");
  });

  it("uses legacy costs under the v1 template", async () => {
    const v1 = { ...DE, forceTemplateId: "tow/dark-elves/de-renegade-v1" };
    const owb = await convertArmyFile(v1);
    const hydra = defined(owb.units.find((u) => u.name === "War Hydra"));
    expect(hydra.points).not.toBe(175);
  });

  it("applies the template's magic item costs", () => {
    const tpl = catalog.forceTemplates["tow/dark-elves/de-renegade"];
    const [id, cost] = Object.entries(tpl.t)[0];
    const sorceress = (traitIds) =>
      bbToList(
        {
          factionId: "tow/dark-elves",
          forceTemplateId: "tow/dark-elves/de-renegade",
          units: [
            { unitEntryId: "tow/dark-elves/supreme-sorceress", traitIds },
          ],
        },
        catalog,
      ).units[0];
    const withItem = sorceress([id]);
    expect(withItem.items.map((i) => i.name)).toEqual([catalog.traits[id].n]);
    expect(withItem.points - sorceress([]).points).toBe(cost);
  });

  it("names units the catalog doesn't have", () => {
    expect(() =>
      bbToList(
        { factionId: "tow/x", units: [{ unitEntryId: "tow/x/nope" }] },
        catalog,
      ),
    ).toThrow(/tow\/x\/nope/);
  });
});

describe("a stored Battle Builder list after an app update", () => {
  beforeEach(() => vi.resetModules());

  // a fresh copy of army.js, as when the app starts again
  const freshArmyModule = () => import("../army.js");

  it("is converted again with the current catalog when the app starts", async () => {
    importArmy(await convertArmyFile(DE), DE);
    // the copy saved at import is out of date (as after a catalog fix)
    const stale = await convertArmyFile(DE);
    stale.units.find((u) => u.name === "War Hydra").points = 999;
    saveArmySourceConverted(stale);

    const army = await freshArmyModule();
    await army.prepareStoredArmy();
    expect(total(army.loadStoredArmy())).toBe(2406);
  });

  it("uses the copy converted at import if the catalog can't load", async () => {
    importArmy(await convertArmyFile(DE), DE);
    // tell that copy apart: one War Hydra at 999 instead of 175
    const atImport = await convertArmyFile(DE);
    atImport.units.find((u) => u.name === "War Hydra").points = 999;
    saveArmySourceConverted(atImport);
    vi.doMock("../data/battle-builder-catalog.json", () => {
      throw new Error("offline");
    });
    const army = await freshArmyModule();
    await army.prepareStoredArmy();
    expect(total(army.loadStoredArmy())).toBe(2406 - 175 + 999);
    vi.doUnmock("../data/battle-builder-catalog.json");
  });
});

describe("Battle Builder lores", () => {
  it("every Wizard's lores are ones the app knows ('Lore of Daemonology' is Daemonology)", async () => {
    const { LORES } = await import("../data/spells.js");
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".bb.json"))) {
      const army = parseArmyList(bbToList(load(f), catalog));
      for (const u of army.units.filter((u) => u.lores?.length)) {
        for (const lore of u.lores)
          expect(LORES[lore], `${f}: ${u.name} ${lore}`).toBeDefined();
        // Doomfire Warlocks choose theirs in the app: the list has none
        if (u.activeLore || !hasRule(u, "cursed coven"))
          expect(LORES[u.activeLore ?? ""], `${f}: ${u.name}`).toBeDefined();
      }
    }
  });

  it("a Chaos Dwarf Sorcerer's Lore of Daemonology", () => {
    const army = parseArmyList(bbToList(load("chaos-dwarfs.bb.json"), catalog));
    const lores = army.units.flatMap((u) => u.lores ?? []);
    expect(lores).toContain("daemonology");
  });
});
