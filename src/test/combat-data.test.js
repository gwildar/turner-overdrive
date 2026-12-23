import { defined, testArmy, partial } from "./typed.js";
import { addCombatProfile } from "../parsers/derive.js";
import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy } from "./helpers.js";
import { findMagicItem } from "../data/magic-items.js";
import { collectWeaponRows } from "../combat/rules/weapon-rows.js";
import {
  buildCombatEntries,
  staticCombatResult,
} from "../combat/rules/combat-data.js";
import { buildCombatLeadershipData } from "../combat/rules/leadership-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import { saveCharacterAssignments, saveUnitStatus } from "../state.js";
import { currentGame } from "../state.js";

describe("buildCombatEntries", () => {
  let army;
  beforeEach(() => {
    army = loadArmy("dark-elves");
    saveCharacterAssignments({});
  });

  it("a card's weapon rows are data: name, S, AP and attacks, no markup", () => {
    const rows = buildCombatEntries(army, currentGame()).flatMap((r) =>
      collectWeaponRows(r),
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => typeof r.name === "string" && r.name)).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(/<[a-z]/);
  });

  it("returns entries sorted by initiative descending", () => {
    const rows = buildCombatEntries(army, currentGame());
    expect(rows.length).toBeGreaterThan(0);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].iNum).toBeLessThanOrEqual(rows[i - 1].iNum);
    }
  });

  it("each entry has required shape", () => {
    const rows = buildCombatEntries(army, currentGame());
    const entry = rows[0];
    expect(entry).toHaveProperty("unitName");
    const rider = defined(entry.fighters.find((f) => f.role === "rider"));
    expect(Array.isArray(rider.weapons)).toBe(true);
    expect(Array.isArray(entry.combatRules)).toBe(true);
    expect(entry).toHaveProperty("iNum");
    expect(rider).toHaveProperty("i");
    expect(rider).toHaveProperty("a");
  });

  it("identical units get a card each: each records its own losses", () => {
    army = loadArmy("bretonnian-exiles");
    const rows = buildCombatEntries(army, currentGame());
    const bombards = rows.filter((r) => r.unitName === "Bombard");
    expect(bombards).toHaveLength(2);
    expect(new Set(bombards.map((r) => r.unitId)).size).toBe(2);
  });

  it("keeps identical units with ranks apart: each tracks its own casualties", () => {
    army = loadArmy("bretonnia");
    const rows = buildCombatEntries(army, currentGame());
    const peasants = rows.filter((r) => r.unitName === "Peasant Bowman");
    expect(peasants).toHaveLength(2);
    expect(new Set(peasants.map((r) => r.unitId)).size).toBe(2);
  });
});

describe("buildCombatLeadershipData", () => {
  beforeEach(() => {
    saveCharacterAssignments({});
  });

  it("returns rows sorted by leadership descending", () => {
    const army = loadArmy("dark-elves");
    const { rows } = buildCombatLeadershipData(army, currentGame());
    expect(rows.length).toBeGreaterThan(0);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].ldNum).toBeLessThanOrEqual(rows[i - 1].ldNum);
    }
  });

  it("returns the expected data shape", () => {
    const army = loadArmy("dark-elves");
    const data = buildCombatLeadershipData(army, currentGame());
    expect(data).toHaveProperty("rows");
    expect(data).toHaveProperty("general");
    expect(data).toHaveProperty("generalLd");
    expect(data).toHaveProperty("generalRange");
    expect(data).toHaveProperty("bsb");
    expect(data).toHaveProperty("bsbRange");
  });

  it("returns empty rows for empty army", () => {
    const { rows } = buildCombatLeadershipData(
      testArmy({ units: [] }),
      currentGame(),
    );
    expect(rows).toEqual([]);
  });
});

describe("staticCombatResult", () => {
  const unit = (over) => ({
    specialRules: [],
    magicItems: [],
    unitStrength: 10,
    ...over,
  });

  it("adds Close Order (10+ Unit Strength), a standard and items", () => {
    const cr = staticCombatResult(
      unit({
        specialRules: [{ id: "close order", displayName: "Close Order" }],
        hasStandard: true,
        hasMusician: true,
      }),
      [
        partial({
          magicItems: [partial({ name: "War Banner", combatResBonus: 1 })],
        }),
      ],
      undefined,
      currentGame(),
    );
    expect(cr).toEqual({
      total: 3,
      bonuses: ["Close Order +1", "Standard +1", "War Banner +1"],
      extras: [],
      musician: true,
    });
  });

  it("a unit with the BSB gets Battle Standard +1, on top of its own standard", () => {
    /** @type {import("../types").Unit} */
    const bsb = partial({ isBSB: true, hasStandard: true, magicItems: [] });
    expect(
      staticCombatResult(
        unit({ hasStandard: true }),
        [bsb],
        undefined,
        currentGame(),
      ),
    ).toMatchObject({
      total: 2,
      bonuses: ["Standard +1", "Battle Standard +1"],
    });
    // the BSB on its own: +1, not counted twice
    expect(
      staticCombatResult(unit(bsb), [], undefined, currentGame()),
    ).toMatchObject({
      total: 1,
      bonuses: ["Battle Standard +1"],
    });
  });

  it("no Close Order bonus under 10 Unit Strength", () => {
    const cr = staticCombatResult(
      unit({
        unitStrength: 9,
        specialRules: [{ id: "close order", displayName: "Close Order" }],
      }),
      [],
      undefined,
      currentGame(),
    );
    expect(cr).toEqual({
      total: 0,
      bonuses: [],
      extras: [],
      musician: false,
    });
  });

  it("Massed Infantry is for Regular and Heavy Infantry only", () => {
    const extrasOf = (/** @type {import("../types").TroopType} */ type) =>
      staticCombatResult(
        unit({ stats: [partial({ Name: "x", troopType: [type] })] }),
        [],
        undefined,
        currentGame(),
      ).extras;
    for (const type of /** @type {const} */ (["RI", "HI"]))
      expect(extrasOf(type)).toEqual([
        "Massed Infantry: +1 if your side has the higher Unit Strength",
      ]);
    for (const type of /** @type {const} */ (["MI", "HC", "Sw", "MCr"]))
      expect(extrasOf(type)).toEqual([]);
  });

  it("a lost standard takes its magic banner's bonus with it", () => {
    const banners = [
      partial({ name: "War Banner", type: "banner", combatResBonus: 1 }),
      partial({ name: "Battle Banner", type: "banner", combatResNote: "+D3" }),
    ];
    const host = unit({
      id: "host",
      hasStandard: true,
      magicItems: [
        ...banners,
        partial({ name: "Charm", type: "talisman", combatResBonus: 1 }),
      ],
    });
    const bsb = partial({ id: "bsb", isBSB: true, magicItems: [banners[0]] });
    saveUnitStatus("host", "standardLost", true);
    // the Battle Standard's own banner stays
    expect(
      staticCombatResult(host, [bsb], undefined, currentGame()),
    ).toMatchObject({
      total: 3,
      bonuses: ["Battle Standard +1", "Charm +1", "War Banner +1"],
      extras: [],
    });
    // and goes when the Battle Standard is lost
    saveUnitStatus("bsb", "standardLost", true);
    expect(
      staticCombatResult(host, [bsb], undefined, currentGame()),
    ).toMatchObject({ total: 1, bonuses: ["Charm +1"] });
    saveUnitStatus("host", "standardLost", false);
    saveUnitStatus("bsb", "standardLost", false);
  });

  it("an item's bonus that depends on the fight is listed, not counted", () => {
    const cr = staticCombatResult(
      unit({
        magicItems: [partial({ name: "Battle Banner", combatResNote: "+D3" })],
      }),
      [],
      undefined,
      currentGame(),
    );
    expect(cr).toMatchObject({ total: 0, extras: ["Battle Banner: +D3"] });
  });

  it.each([
    ["The Jade Banner", 2],
    ["Rune of Battle", 1],
    ["Stalwart Rune", 1],
    ["Master Rune of Stromni Redbeard", 1],
    ["Banner of the Wild Hunt", 1],
    // only near a woodland
    ["Banner of the Eternal Queen", undefined],
  ])("%s adds %s to combat result", (name, bonus) => {
    expect(defined(findMagicItem(name)).combatResBonus).toBe(bonus);
  });
});

describe("buildDefensiveStatsEntries", () => {
  it("returns entries with defensive stat shape", () => {
    const army = loadArmy("dark-elves");
    const rows = buildDefensiveStatsEntries(army, currentGame());
    expect(rows.length).toBeGreaterThan(0);
    const entry = rows[0];
    expect(entry).toHaveProperty("name");
    expect(entry).toHaveProperty("t");
    expect(entry).toHaveProperty("w");
    expect(entry).toHaveProperty("ld");
    expect(entry).toHaveProperty("ldNum");
  });

  it("sorts by leadership descending", () => {
    const army = loadArmy("dark-elves");
    const rows = buildDefensiveStatsEntries(army, currentGame());
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].ldNum).toBeLessThanOrEqual(rows[i - 1].ldNum);
    }
  });

  it("returns empty array for empty army", () => {
    expect(
      buildDefensiveStatsEntries(testArmy({ units: [] }), currentGame()),
    ).toEqual([]);
  });
});

describe("buildCombatLeadershipData — Large Target mounts extend command range", () => {
  it('a General on a Large Target mount (Dreadlord on Black Dragon) has an 18" Inspiring Presence', () => {
    const army = loadArmy("dark-elves");
    expect(
      defined(defined(army.units.find((u) => u.isGeneral)).mount).name,
    ).toBe("Black Dragon");
    expect(buildCombatLeadershipData(army, currentGame()).generalRange).toBe(
      18,
    );
  });

  it('a BSB on a Large Target mount (Griffon) has an 18" Hold Your Ground', () => {
    const army = loadArmy("santas-jolly-elves");
    expect(defined(defined(army.units.find((u) => u.isBSB)).mount).name).toBe(
      "Griffon",
    );
    expect(buildCombatLeadershipData(army, currentGame()).bsbRange).toBe(18);
  });

  it('a General without Large Target keeps 12"', () => {
    const army = loadArmy("dark-elves");
    const general = defined(army.units.find((u) => u.isGeneral));
    general.mount = null;
    addCombatProfile(general); // re-worked out, as when the army is read
    expect(buildCombatLeadershipData(army, currentGame()).generalRange).toBe(
      12,
    );
  });
});

describe("buildCombatEntries — combat rules granted by the mount", () => {
  const entryFor = (army, name) =>
    defined(
      buildCombatEntries(army, currentGame()).find((e) => e.unitName === name),
    );

  it("a Baron on a Bretonnian Warhorse shows Counter Charge and First Charge", () => {
    const army = loadArmy("bretonnia");
    const baron = defined(army.units.find((u) => u.name === "Baron"));
    expect(defined(baron.mount).name).toBe("Bretonnian Warhorse");
    const rules = entryFor(army, "Baron").combatRules;
    expect(rules).toContain("Counter Charge");
    expect(rules).toContain("First Charge");
  });

  it("a Duke on a Hippogryph shows Counter Charge", () => {
    const army = loadArmy("bretonnia");
    expect(entryFor(army, "Duke").combatRules).toContain("Counter Charge");
  });

  it("marks Strike First from a mount as the mount's", () => {
    const army = loadArmy("bretonnia");
    defined(
      defined(army.units.find((u) => u.name === "Baron")).mount,
    ).rules.push("Strike First");
    addCombatProfile(defined(army.units.find((u) => u.name === "Baron"))); // re-worked out, as when the army is read
    expect(entryFor(army, "Baron").combatRules).toContain(
      "Strike First (mount)",
    );
  });

  it("does not list a mount rule twice when the rider has it too", () => {
    const army = loadArmy("bretonnia");
    const baron = defined(army.units.find((u) => u.name === "Baron"));
    baron.specialRules.push({
      id: "first charge",
      displayName: "First Charge",
      phases: [],
    });
    addCombatProfile(baron); // re-worked out, as when the army is read
    const rules = entryFor(army, "Baron").combatRules;
    expect(rules.filter((r) => r === "First Charge")).toHaveLength(1);
  });
});

describe("buildCombatEntries — sorting by Initiative", () => {
  it("gives every entry a numeric Initiative, even on a mount with I '-' (Cauldron of Blood)", () => {
    const army = loadArmy("de-renegade-draft");
    const hag = defined(
      army.units.find((u) => u.mount?.name === "Cauldron of Blood"),
    );
    expect(defined(hag?.mount).i).toBe("-");
    for (const e of buildCombatEntries(army, currentGame())) {
      expect(Number.isFinite(e.iNum)).toBe(true);
    }
  });

  it("sorts combat entries from highest to lowest Initiative", () => {
    const iNums = buildCombatEntries(
      loadArmy("de-renegade-draft"),
      currentGame(),
    ).map((e) => e.iNum);
    expect(iNums).toEqual([...iNums].sort((a, b) => b - a));
  });
});

describe("a mount that doesn't fight", () => {
  it("a Cauldron of Blood (A -) has no weapon row of its own", () => {
    const army = loadArmy("de-renegade-draft");
    const hag = defined(
      buildCombatEntries(army, currentGame()).find((e) =>
        /Death Hag/.test(e.unitName),
      ),
    );
    expect(hag.fighters.some((f) => f.role === "mount")).toBe(false);
    // its crew still fight
    expect(hag.fighters.some((f) => f.role === "crew")).toBe(true);
  });
});

describe("a joined character's own mount", () => {
  it("fights alongside them, as on their own card (Lady Élisse on Ariandir)", () => {
    const army = loadArmy("bretonnia");
    const lady = defined(army.units.find((u) => /Élisse/.test(u.name)));
    const host = defined(army.units.find((u) => u.category !== "characters"));
    saveCharacterAssignments({ [lady.id]: host.id });
    const card = defined(
      buildCombatEntries(army, currentGame()).find((e) => e.unitId === host.id),
    );
    const profile = defined(
      card.assignedCharProfiles.find((c) => c.id === lady.id),
    );
    expect(defined(profile.mount).name).toBe("Ariandir");
    expect(defined(profile.mount).a).toBe(2);
    expect(defined(profile.mount).armourBane).toBe(2);
    saveCharacterAssignments({});
  });
});
