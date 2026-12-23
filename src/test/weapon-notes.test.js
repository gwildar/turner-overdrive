/**
 * A weapon's notes (text that isn't a rule) go from the data to every
 * screen, next to its rules
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { importArmy, convertArmyFile } from "../army.js";
import { CORE_RULESET } from "../parsers/resolve.js";
import {
  resolveMagicShootingWeapons,
  resolveShootingWeapons,
  resolveWeapons,
} from "../parsers/weapons.js";
import { loadArmy } from "./helpers.js";
import { defined } from "./typed.js";
import { addCombatProfile } from "../parsers/derive.js";
import { collectWeaponRows } from "../combat/rules/weapon-rows.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { weaponLinesOf } from "../combat/views/weapon-lines.js";
import { shootingView } from "../shooting/views/shooting.js";
import { splitWeaponRules } from "../shooting/rules/shooting.js";
import { saveCharacterAssignments } from "../state.js";
import { applyRunes } from "../parsers/runes.js";
import { RANGED_WEAPONS } from "../data/weapons.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { openArmyList } from "../tools/army-list-sheet.js";
import { startGame } from "./helpers.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import { currentGame } from "../state.js";

/** @param {any} over */
const ruleset = (over) => /** @type {any} */ ({ ...CORE_RULESET, ...over });

describe("resolved weapons carry their notes", () => {
  it("a shooting weapon", () => {
    const rs = ruleset({
      rangedWeapons: {
        sling: {
          name: "Sling",
          range: '18"',
          s: "3",
          ap: "—",
          rules: [],
          notes: ["N."],
        },
      },
    });
    expect(resolveShootingWeapons(["Sling"], rs)[0].notes).toEqual(["N."]);
  });

  it("each profile's, then the weapon's", () => {
    const rs = ruleset({
      combatWeapons: {
        halberd: {
          name: "Halberd",
          s: "S+1",
          ap: "-1",
          rules: [],
          notes: ["W."],
          profiles: [
            { name: "Cut", s: "S+1", ap: "-1", rules: [], notes: ["P."] },
            { name: "Thrust", s: "S", ap: "-1", rules: [], notes: ["P."] },
          ],
        },
      },
    });
    const rows = resolveWeapons(["Halberd"], [], rs);
    expect(rows.map((w) => w.notes)).toEqual([
      ["P.", "W."],
      ["P.", "W."],
    ]);
  });

  it("an army's own weapon replaces the notes too", () => {
    const rs = ruleset({
      combatWeapons: {
        club: {
          name: "Club",
          s: "S",
          ap: "—",
          rules: [],
          notes: ["Base."],
          byArmy: { lizardmen: { rules: ["Armour Bane (1)"], notes: [] } },
        },
      },
    });
    expect(
      resolveWeapons(["Club"], [], rs, { army: "lizardmen" })[0].notes,
    ).toEqual([]);
  });

  const FIXTURES = path.resolve("src/test/fixtures");
  const files = fs
    .readdirSync(FIXTURES)
    .filter((f) => f.endsWith(".owb.json") || f.endsWith(".bb.json"));
  it.each(files)("every weapon of %s", async (file) => {
    const json = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), "utf8"));
    const army = importArmy(
      file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
    );
    for (const u of army.units)
      for (const w of [
        ...(u.weapons ?? []),
        ...(u.shootingWeapons ?? []),
        ...Object.values(u.modelKit ?? {}).flat(),
        ...(u.detachments ?? []).flatMap(
          (/** @type {any} */ d) => d.weapons ?? [],
        ),
      ].filter((w) => w && typeof w === "object"))
        expect(Array.isArray(w.notes), `${u.name}: ${w.name}`).toBe(true);
  });
});

describe("screens show a weapon's notes", () => {
  beforeEach(() => saveCharacterAssignments({}));

  it("the shooting panel", () => {
    const army = loadArmy("bretonnian-exiles");
    const shooter = defined(army.units.find((u) => u.shootingWeapons?.length));
    shooter.shootingWeapons[0].notes = ["Shooting note."];
    expect(JSON.stringify(shootingView(army))).toContain("Shooting note.");
  });

  it("the combat card", () => {
    const army = loadArmy("dark-elves");
    const first = buildCombatEntries(army, currentGame())[0];
    const unit = defined(army.units.find((u) => u.id === first.unitId));
    unit.weapons = unit.weapons.map((w) => ({ ...w, notes: ["Combat note."] }));
    addCombatProfile(unit);
    const entry = defined(
      buildCombatEntries(army, currentGame()).find((r) => r.unitId === unit.id),
    );
    const lines = weaponLinesOf(
      collectWeaponRows(entry),
      unit.id,
      unit.name,
      null,
    );
    expect(JSON.stringify(lines)).toContain("Combat note.");
  });

  it("the army list", () => {
    const bow = /** @type {any} */ (RANGED_WEAPONS).longbow;
    bow.notes = ["Army list note."];
    try {
      startGame(importArmy(exiles));
      openArmyList();
      const lines = [...document.querySelectorAll("[data-weapon-line]")];
      const longbow = lines.find((l) => l.textContent?.includes("Longbow"));
      expect(longbow?.textContent).toContain("Army list note.");
    } finally {
      delete bow.notes;
      document.getElementById("army-list")?.remove();
    }
  });
});

describe("notes stay on their own weapon", () => {
  it("a magic lance's note is on the lance, not the hand weapon", () => {
    const army = loadArmy("bretonnia-charge");
    const lord = defined(army.units.find((u) => u.category === "characters"));
    const lance = defined(
      Object.values(MAGIC_ITEMS)
        .flat()
        .find((i) => i?.name === "Crusader's Lance"),
    );
    lord.magicItems = [/** @type {any} */ (lance)];
    addCombatProfile(lord);
    const weapons = (lord.fighters ?? []).flatMap((f) => f.weapons ?? []);
    const row = defined(weapons.find((w) => w.name === "Crusader's Lance"));
    const hand = defined(weapons.find((w) => w.name === "Hand Weapon"));
    expect(row.notes).toContain("Charge turn only.");
    expect(row.rules).not.toContain("Charge turn only.");
    expect(hand.notes).toEqual([]);
  });

  it("a shared rule goes with the unit's name; each note stays", () => {
    const row = (/** @type {string} */ note) => ({
      weapon: { name: note, rules: ["Cumbersome"], notes: [note] },
    });
    const { shared } = splitWeaponRules([row("A."), row("B.")], []);
    expect(shared).toContain("Cumbersome");
  });
});

describe("magic weapons state their rules", () => {
  /** @param {any} i */
  const effectIn = (i, /** @type {any} */ w) =>
    Boolean(i.effect) && [...(w.rules ?? [])].includes(i.effect);

  it("the Frontier Axe", () => {
    const [axe] = resolveWeapons([], ["Frontier Axe"]);
    expect(axe.rules).toEqual([
      "Magical Attacks",
      "Multiple Wounds (2)",
      "Requires Two Hands",
    ]);
    expect(axe.notes).toEqual([]);
  });

  it("no resolved magic weapon carries its item's effect as a rule", () => {
    const weapons = MAGIC_ITEMS.filter((i) => i.type === "weapon" && !i.rune);
    for (const i of weapons) {
      for (const w of resolveWeapons([], [i.name]).filter((w) => w.magical))
        expect(effectIn(i, w), `${i.name} (combat)`).toBe(false);
      for (const w of resolveMagicShootingWeapons([/** @type {any} */ (i)]))
        expect(effectIn(i, w), `${i.name} (shooting)`).toBe(false);
    }
  });

  it("off your Shoot step, a magic weapon's name opens its item", () => {
    const army = loadArmy("bretonnian-exiles");
    const shooter = defined(army.units.find((u) => u.shootingWeapons?.length));
    const lifetaker = defined(MAGIC_ITEMS.find((i) => i.name === "Lifetaker"));
    shooter.shootingWeapons = resolveMagicShootingWeapons([
      /** @type {any} */ (lifetaker),
    ]);
    expect(JSON.stringify(shootingView(army))).toContain(
      'data-info=\\"item:Lifetaker\\"',
    );
  });
});

describe("runes add rules and items, not text", () => {
  /** @param {string} name */
  const item = (name) =>
    /** @type {any} */ (defined(MAGIC_ITEMS.find((i) => i.name === name)));
  const hand = { name: "Hand Weapon", s: "S", ap: "—", rules: [], notes: [] };
  const runic = () =>
    applyRunes({
      items: [
        { name: "Rune of Fury", count: 2 },
        { name: "Rune of Banishment" },
      ].map((i) => /** @type {any} */ (i)),
      magicItems: [item("Rune of Fury"), item("Rune of Banishment")],
      weapons: [hand],
      shootingWeapons: [],
    }).weapons[0];

  it("a runic weapon: Magical Attacks, and each rune as an item", () => {
    const w = runic();
    expect(w.rules).toContain("Magical Attacks");
    expect(
      w.rules.filter((/** @type {string} */ r) => r.startsWith("Runes:")),
    ).toEqual([]);
    expect(w.items).toEqual(["Rune of Fury ×2", "Rune of Banishment"]);
  });

  it("the combat line has a chip for each rune", () => {
    const w = runic();
    const [line] = weaponLinesOf(
      [
        /** @type {any} */ ({
          i: "2",
          ws: "5",
          displayS: "4",
          displayA: "3",
          label: null,
          name: w.name,
          ap: w.ap,
          rules: "",
          notes: [],
          items: w.items,
          tags: null,
        }),
      ],
      "thane",
      "Thane",
      null,
    );
    expect(line.chips.map((c) => c.key)).toEqual(
      expect.arrayContaining(["item:Rune of Fury", "item:Rune of Banishment"]),
    );
    expect(line.chips.map((c) => c.name)).toContain("Rune of Fury ×2");
  });

  it("a thrown Master Rune of Flight states its rules, not its effect", () => {
    const flight = { ...item("Master Rune of Flight"), championOnly: true };
    const [thrown] = applyRunes({
      items: [/** @type {any} */ ({ name: flight.name })],
      magicItems: [flight],
      weapons: [hand],
      shootingWeapons: [],
    }).shootingWeapons;
    expect(thrown.rules).not.toContain(flight.effect);
  });
});

describe("a combat weapon's notes", () => {
  it("join with a middle dot", () => {
    const [line] = weaponLinesOf(
      [
        /** @type {any} */ ({
          i: "2",
          ws: "5",
          displayS: "4",
          displayA: "3",
          label: null,
          name: "Hand Weapon",
          ap: "—",
          rules: [],
          notes: ["A.", "B."],
          items: [],
          tags: null,
        }),
      ],
      "x",
      "X",
      null,
    );
    expect(line.notes?.[0].text).toBe("A. · B.");
  });
});

describe("a magic weapon with profiles", () => {
  it("each profile has the item's notes too", () => {
    const army = loadArmy("bretonnia-charge");
    const lord = defined(army.units.find((u) => u.category === "characters"));
    const sword = defined(
      MAGIC_ITEMS.find((i) => i.name === "Sword of the Quest"),
    );
    lord.magicItems = [/** @type {any} */ (sword)];
    addCombatProfile(lord);
    const rows = (lord.fighters ?? [])
      .flatMap((f) => f.weapons ?? [])
      .filter((w) => w.choiceOf === "Sword of the Quest");
    expect(rows.length).toBe(2);
    for (const w of rows)
      expect(w.notes).toContain("Choose a profile at the start of each round.");
  });
});

describe("Grand Cathay weapons", () => {
  it("the Great Blade: a profile for each way it strikes", () => {
    const rows = resolveWeapons(["Great blade"], []);
    expect(rows.map((w) => [w.name, w.s, w.ap, w.attacks, w.rules])).toEqual([
      [
        "Scything Blow",
        "S",
        "-2",
        "+2D3",
        ["Armour Bane (1)", "Extra Attacks (+2D3)", "Strike Last"],
      ],
      [
        "Deadly Strike",
        "S+1",
        "-4",
        null,
        ["Killing Blow", "Monster Slayer", "Multiple Wounds (D3)"],
      ],
    ]);
    for (const w of rows)
      expect(w.notes).toEqual(["Choose a profile at the start of each round."]);
  });

  it("the Cathayan Lance: charge turn only, nothing restated", () => {
    const lance = resolveWeapons(["Cathayan lance"], []).find(
      (w) => w.name === "Cathayan Lance",
    );
    expect(lance?.notes).toEqual(["Charge turn only."]);
  });
});

describe("a magic shooting weapon's range is data", () => {
  it.each([
    ["Sword of Sorrow", '30"'],
    ["Dragon Bow", '36"'],
    ["Von Trickschotte's Wondrous Arquebus", '36"'],
    ["Death Globe", '9"'],
  ])("%s: %s, not read from its effect", (name, range) => {
    const item = defined(MAGIC_ITEMS.find((i) => i.name === name));
    const [w] = resolveMagicShootingWeapons([
      /** @type {any} */ ({ ...item, effect: "" }),
    ]);
    expect(w.range).toBe(range);
  });
});
