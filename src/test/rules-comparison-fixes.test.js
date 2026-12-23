import { describe, it, expect } from "vitest";
import { casualtyControlsHtml } from "./rules-text.js";
import { defined } from "./typed.js";
import fs from "node:fs";
import { parseArmyList } from "../army.js";
import {
  resolveWeapons,
  resolveMagicShootingWeapons,
} from "../parsers/weapons.js";
import { resolveStats, getRuleset } from "../parsers/resolve.js";
import { computeArmourSave } from "../parsers/defences.js";
import { fightersOf } from "../parsers/profiles.js";
import { findMagicWeapon } from "../parsers/fighter-weapons.js";
import catalog from "../data/battle-builder-catalog.json";
import { bbToList } from "../parsers/from-battle-builder.js";
import { findAnyRule } from "../data/special-rules.js";
import { saveSupplementVersion } from "../state.js";
import { startGame, combatCardText } from "./helpers.js";
import warriorsOfChaos from "../data/units/warriors-of-chaos.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { itemShownAt } from "../core/rules/items.js";
import { currentGame } from "../state.js";

describe("from the rules comparison (npm run compare:rules)", () => {
  it("Silver Helms' steeds have barding: heavy armour 5+, barding 4+", () => {
    const stats = resolveStats("silver-helms", "Silver Helms");
    expect(stats[0].equipment).toContain("barding");
    // a list that names only the riders' armour still gets the barding
    expect(
      computeArmourSave(
        {
          equipment: ["Hand weapons", "lances"],
          armour: ["Heavy armour"],
          magicItems: [],
        },
        null,
        [],
        stats,
      ),
    ).toBe("4+");
  });

  it("Slashing Talons: AP -1 (a Gigantic Spawn's), AP -3 in a Lizardmen list (a Carnosaur's)", () => {
    expect(resolveWeapons(["Slashing talons"], [])[0]).toMatchObject({
      ap: "-1",
    });
    expect(
      resolveWeapons(["Slashing talons"], [], undefined, {
        army: "lizardmen",
      })[0],
    ).toMatchObject({
      ap: "-3",
      rules: ["Multiple Wounds (D3)"],
      notes: ["Multiple Wounds against monsters only."],
    });
  });

  it("Filth-encrusted Claws: AP -1 and poisoned (a Vampire Counts unit's), a hand weapon in a Daemons list (a Rot Fly's)", () => {
    expect(resolveWeapons(["Filth-encrusted claws"], [])[0]).toMatchObject({
      ap: "-1",
      rules: ["Poisoned Attacks"],
    });
    expect(
      resolveWeapons(["Filth-encrusted claws"], [], undefined, {
        army: "daemons-of-chaos",
      })[0],
    ).toMatchObject({ s: "S", ap: "—", rules: [] });
  });

  it("Venom Sting: one Rot Fly attack a turn, every attack in the Daemons v1.5.2.1 draft", () => {
    const sting = (/** @type {any} */ ruleset) =>
      resolveWeapons(["Venom sting"], [], ruleset, {
        army: "daemons-of-chaos",
      })[0];
    expect(sting(getRuleset("doc-renegade", "v1.5"))).toMatchObject({
      reservedAttacks: 1,
    });
    const draft = sting(getRuleset("doc-renegade", "v1.5.2.1"));
    expect(draft).toMatchObject({
      s: "S",
      ap: "-1",
      rules: ["Armour Bane (1)"],
    });
    expect(draft.reservedAttacks ?? null).toBeNull();
    expect(draft.notes ?? []).toEqual([]);
  });

  it("Renegade Plague Drones: hand weapons (not filth-encrusted claws), Regeneration (5+) on every profile", () => {
    const stats = resolveStats(
      "plague-drones-of-nurgle-renegade",
      "Plague Drones of Nurgle",
      getRuleset("doc-renegade", "v1.5.2.1"),
    );
    expect(stats[0].equipment).not.toContain("Filth-encrusted claws");
    expect(
      stats.map((p) => String(p.rules).includes("Regeneration (5+)")),
    ).toEqual([true, true, true]);
  });

  it("a polearm's two profiles are rows the unit chooses between", () => {
    const rows = resolveWeapons(["Hand weapons", "polearms"], []).filter(
      (w) => w.choiceOf === "Polearm",
    );
    expect(rows.map((w) => [w.name, w.s, w.ap])).toEqual([
      ["Polearm (single-handed)", "S", "—"],
      ["Polearm (double-handed)", "S+1", "-1"],
    ]);
  });

  it("Ensorcelled Weapons: a hand weapon is AP -1 with Magical Attacks", () => {
    const warriors = {
      id: "chaos-warriors.1",
      name: "Chaos Warrior",
      category: "core",
      strength: 10,
      stats: [
        {
          Name: "Chaos Warrior",
          I: "4",
          WS: "5",
          S: "4",
          A: "1",
          T: "4",
          W: "1",
        },
      ],
      weapons: resolveWeapons(["Hand weapons"], []),
      specialRules: [
        { id: "ensorcelled weapons", displayName: "Ensorcelled Weapons" },
      ],
      magicItems: [],
    };
    const rider = fightersOf(/** @type {any} */ (warriors))?.fighters.find(
      (f) => f.role === "rider",
    );
    expect(rider?.weapons[0]).toMatchObject({
      name: "Ensorcelled Weapon",
      ap: "-1",
      magicalAttacks: true,
    });
  });

  it("Ensorcelled Weapons: a chariot's crew have them, its beasts hooves", () => {
    for (const [id, crew, beast] of [
      ["chaos-chariot", "Chaos Charioteer (x2)", "Chaos Steed (x2)"],
      ["chosen-chaos-chariot", "Chosen Charioteer (x2)", "Chaos Steed (x2)"],
      ["gorebeast-chariot", "Chaos Charioteer (x2)", "Gorebeast (x1)"],
    ]) {
      const { shared, stats } = /** @type {any} */ (warriorsOfChaos)[id];
      const fighters = defined(
        fightersOf(
          /** @type {any} */ ({
            id: `${id}.1`,
            stats: stats.map((/** @type {any} */ s) => ({ ...shared, ...s })),
            specialRules: [{ id: "ensorcelled weapons" }],
            magicItems: [],
            weapons: [],
          }),
        ),
      ).fighters;
      const weaponsOf = (/** @type {string} */ name) =>
        fighters.find((f) => f.name === name)?.weapons.map((w) => w.name);
      expect(weaponsOf(crew), id).toContain("Ensorcelled Weapon");
      expect(weaponsOf(beast), id).toEqual(["Hand Weapon"]);
    }
  });

  it("Deepwood Ambush names the Gargantuan Treemen Ancients", () => {
    expect(findAnyRule("deepwood ambush")?.description).toContain(
      "Gargantuan Treemen Ancients",
    );
  });
});

describe("with real Old World Builder lists", () => {
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );

  it("High Elves: Silver Helms 3+ (heavy armour, barding, shields); a Dragon Mage has her Sun Dragon's 4+", () => {
    const army = load("high-elf-realms.owb.json");
    expect(army.units.find((u) => u.name === "Silver Helm")?.armourSave).toBe(
      "3+",
    );
    expect(army.units.find((u) => u.name === "Dragon Mage")?.armourSave).toBe(
      "4+",
    );
  });

  it("Bretonnia: Men-at-Arms' polearms, both profiles", () => {
    const men = load("bretonnia-men-at-arms.owb.json").units.find(
      (u) => u.name === "Man-at-Arms",
    );
    expect(
      men?.weapons.filter((w) => w.choiceOf === "Polearm").map((w) => w.name),
    ).toEqual(["Polearm (single-handed)", "Polearm (double-handed)"]);
  });
});

describe("Ogre, Lizardmen, Dwarf and Wood Elf lists", () => {
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );

  it("Orion has his profile (both builders call him 'orion')", () => {
    const orion = load("wood-elf-realms.owb.json").units.find((u) =>
      /orion/i.test(u.name),
    );
    expect(orion?.stats.length).toBeGreaterThan(0);
  });

  it("Thorgrim's armour, which the app doesn't know, falls back to his data's 3+", () => {
    const thorgrim = load("dwarfs.owb.json").units.find((u) =>
      /thorgrim/i.test(u.name),
    );
    expect(thorgrim?.armourSave).toBe("3+");
  });

  it("an Ironfist adds its attack: A3+1", () => {
    const mournfang = load("ogre-kingdoms-core.owb.json").units.find((u) =>
      /mournfang/i.test(u.name),
    );
    expect(
      mournfang?.fighters?.find((f) => f.role === "rider")?.weapons[0],
    ).toMatchObject({ name: "Ironfist", attacks: "+1" });
  });
});

describe("kit a list gives one model (Prince Ulther's Dragon Company)", () => {
  it("'Dragonblade (Prince Ulther), Great weapon (Borri Forkbeard)': each model its own", () => {
    const company = parseArmyList(
      JSON.parse(fs.readFileSync("src/test/fixtures/dwarfs.owb.json", "utf8")),
    ).units.find((u) => /ulther/i.test(u.name));
    const kit = (name) =>
      company?.fighters
        ?.find((f) => (f.name ?? "").startsWith(name))
        ?.weapons.map((w) => w.name);
    expect(kit("Prince Ulther")).toEqual(["Dragonblade"]);
    // Gromril Weapons: their hand weapons are AP -1
    expect(kit("Borri Forkbeard")).toEqual([
      "Gromril Hand Weapon",
      "Great Weapon",
    ]);
    expect(kit("Dragon Company trooper")).toEqual(["Gromril Hand Weapon"]);
  });
});

describe("Chaos Dwarf, Renegade Crowns, Knights of Morr, Chracian and Wolves of the Sea lists", () => {
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );
  const LISTS = [
    "chaos-dwarfs.owb.json",
    "renegade-crowns.owb.json",
    "knightly-order-morr.owb.json",
    "the-chracian-warhost.owb.json",
    "wolves-of-the-sea.owb.json",
  ];

  it.each(LISTS)(
    "%s: every unit has a profile, and no rule is unknown",
    (f) => {
      for (const u of load(f).units) {
        expect(u.stats.length, u.name).toBeGreaterThan(0);
        const unknown = u.specialRules.filter(
          (r) => !r.id && !/\(/.test(r.displayName),
        );
        expect(
          unknown.map((r) => r.displayName),
          u.name,
        ).toEqual([]);
      }
    },
  );

  it('an Organ Gun shoots: 30", S5, AP -1', () => {
    const gun = load("renegade-crowns.owb.json").units.find((u) =>
      /organ gun/i.test(u.name),
    );
    expect(gun?.shootingWeapons[0]).toMatchObject({
      name: "Organ Gun",
      range: '30"',
      s: "5",
      ap: "-1",
    });
  });
});

describe("magic weapons have their profiles (the snapshot's)", () => {
  const ITEMS = [
    "beastmen",
    "bretonnia",
    "chaos-dwarfs",
    "dark-elves",
    "empire",
    "grand-cathay",
    "high-elves",
    "lizardmen",
    "orcs-and-goblins",
    "skaven",
    "vampire-counts",
    "warriors-of-chaos",
    "wood-elves",
  ];
  /** @param {string} name */
  const weaponOf = async (name) => {
    for (const army of ITEMS) {
      const mod = await import(`../data/magic-items/${army}.js`);
      for (const list of Object.values(mod))
        if (Array.isArray(list)) {
          const item = list.find((i) => i?.name === name);
          if (item)
            return findMagicWeapon(/** @type {any} */ ({ magicItems: [item] }));
        }
    }
    return null;
  };

  it("every combat magic weapon is a weapon on the card (not runes, which inscribe one)", async () => {
    for (const army of ITEMS) {
      const mod = await import(`../data/magic-items/${army}.js`);
      for (const list of Object.values(mod)) {
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (item?.type !== "weapon" || !item.phases?.includes("combat"))
            continue;
          if (/\brune\b/i.test(item.name) || item.name === "Hunter's Spear")
            continue;
          expect(
            findMagicWeapon(/** @type {any} */ ({ magicItems: [item] })),
            `${army}: ${item.name}`,
          ).not.toBeNull();
        }
      }
    }
  });

  it("Da Choppiest Choppa: S+1, AP -3", async () => {
    expect(await weaponOf("Da Choppiest Choppa")).toMatchObject({
      s: "S+1",
      ap: "-3",
    });
  });

  it("the Sword of the Quest: two profiles, one chosen", async () => {
    const w = await weaponOf("Sword of the Quest");
    expect(w?.profiles?.map((p) => [p.name, p.s, p.ap, p.choiceOf])).toEqual([
      ["Single-handed", "S+1", "-1", "Sword of the Quest"],
      ["Double-handed", "S+2", "-2", "Sword of the Quest"],
    ]);
  });

  it("a magic lance is used on the charge, a hand weapon otherwise", async () => {
    const w = await weaponOf("Heartwood Lance");
    expect(w).toMatchObject({ s: "S+3", ap: "-3", chargeOnly: true });
  });

  it("a unit's magic weapon is its champion's (Battle Builder's Marauders)", () => {
    const army = parseArmyList(
      bbToList(
        JSON.parse(
          fs.readFileSync(
            "src/test/fixtures/warriors-of-chaos.bb.json",
            "utf8",
          ),
        ),
        catalog,
      ),
    );
    const unit = army.units.find((u) =>
      u.magicItems.some((i) => i.name === "Taskmaster's Scourge"),
    );
    const kit = (name) =>
      unit?.fighters?.find((f) => f.name === name)?.weapons.map((w) => w.name);
    expect(kit("Marauder Headman")).toEqual(["Taskmaster's Scourge"]);
    expect(kit("Chaos Marauder")).toEqual(["Great Weapon"]);
  });
});

describe("Empire and Grand Cathay lists", () => {
  /** @param {string} f */
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );
  const LISTS = [
    "empire-of-man.owb.json",
    "grand-cathay-miao-ying.owb.json",
    "warriors-of-wind-and-field.owb.json",
  ];

  it.each(LISTS)(
    "%s: every unit has a profile, and no rule is unknown",
    (f) => {
      for (const u of load(f).units) {
        expect(u.stats.length, u.name).toBeGreaterThan(0);
        const unknown = u.specialRules.filter(
          (r) => !r.id && !/\(/.test(r.displayName),
        );
        expect(
          unknown.map((r) => r.displayName),
          u.name,
        ).toEqual([]);
      }
    },
  );

  it("Old World Builder's steam-tank is the Steam Tank (a unit alias)", () => {
    const tank = load("empire-of-man.owb.json").units.find(
      (u) => u.name === "Steam Tank",
    );
    expect(tank?.stats[0]).toMatchObject({ T: "7", W: "10" });
  });

  it("Celestial Forged Armour (5+): its Ward save from the bracket", () => {
    const lord = load("warriors-of-wind-and-field.owb.json").units.find(
      (u) => u.name === "Shugengan General",
    );
    expect(lord?.ward).toBe("5+");
  });

  it("Celestial Dragon Guard: +1 WS and Ld, and a 6+ Ward save", () => {
    const jade = load("grand-cathay-miao-ying.owb.json").units.find(
      (u) => u.name === "Jade Warrior",
    );
    expect(jade?.stats[0]).toMatchObject({ WS: "5", Ld: "9" });
    expect(jade?.ward).toBe("6+");
  });
});

describe("Dwarf runes are inscribed on a weapon", () => {
  /** Old World Builder's form: a Thane's great weapon, an Engineer's handgun */
  const army = () => {
    const list = JSON.parse(
      fs.readFileSync("src/test/fixtures/dwarfs.owb.json", "utf8"),
    );
    const eq = (/** @type {string} */ n) => ({
      name_en: n,
      points: 0,
      active: true,
    });
    const rune = (/** @type {string} */ n, amount = 1) => ({
      name_en: n,
      type: "weapon-runes",
      points: 10,
      amount,
    });
    list.characters = [
      {
        id: "thane.runes",
        name_en: "Thane",
        points: 100,
        equipment: [eq("Hand weapon"), eq("Great weapon")],
        armor: [eq("Heavy armour")],
        options: [],
        mounts: [eq("On foot")],
        command: [],
        items: [
          {
            name_en: "Runic items",
            selected: [
              rune("Rune of Fury", 2),
              rune("Rune of Might"),
              rune("Master Rune of Alaric the Mad"),
            ],
          },
        ],
      },
      {
        id: "engineer.runes",
        name_en: "Engineer",
        points: 60,
        equipment: [eq("Hand weapon"), eq("Handgun")],
        armor: [eq("Heavy armour")],
        options: [],
        mounts: [],
        command: [],
        items: [
          {
            name_en: "Runic items",
            selected: [
              rune("Rune of Rapid Fire"),
              rune("Master Rune of Piercing"),
            ],
          },
        ],
      },
    ];
    return parseArmyList(list);
  };

  it("a Thane's runic great weapon: Fury ×2 and Might change him, Alaric the weapon", () => {
    const thane = army().units.find((u) => u.name === "Thane");
    expect(thane?.stats[0]).toMatchObject({ S: "5", A: "5" });
    const [weapon] = thane?.fighters?.[0].weapons ?? [];
    expect(weapon).toMatchObject({
      name: "Runic Great Weapon",
      s: "S+2",
      ap: "-2",
    });
    expect(weapon.rules).toContain("Magical Attacks");
    expect(weapon.items).toContain("Master Rune of Alaric the Mad");
  });

  it("an Engineer's runic handgun: Piercing +1 S, Rapid Fire's Multiple Shots (2)", () => {
    const engineer = army().units.find((u) => u.name === "Engineer");
    const [gun] = engineer?.shootingWeapons ?? [];
    expect(gun).toMatchObject({ name: "Runic Handgun", s: "5" });
    expect(gun.rules).toEqual(
      expect.arrayContaining(["Multiple Shots (2)", "Through & Through"]),
    );
  });
});

describe("magic missile weapons shoot with their own profile", () => {
  it.each([
    ["dark-elves", "Lifetaker", '24"', "3", "-1"],
    ["lizardmen", "Staff of the Lost Sun", '12"', "4", "-3"],
    ["high-elves", "Bow of the Seafarer", '30"', "5", "-3"],
    ["wood-elves", "Hawk's Talon", '30"', "S", "-1"],
  ])("%s: %s", async (army, name, range, s, ap) => {
    const mod = await import(`../data/magic-items/${army}.js`);
    const item = Object.values(mod)
      .flatMap((l) => (Array.isArray(l) ? l : []))
      .find((i) => i?.name === name);
    const [w] = resolveMagicShootingWeapons([item]);
    expect(w).toMatchObject({ range, s, ap });
  });
});

describe("army variants, and a real Dwarf list's champions' runes", () => {
  /** @param {string} f */
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );

  it.each([
    "dwarfs-runes.owb.json",
    "nomadic-waaagh.owb.json",
    "hordes-of-chaos.owb.json",
    "heralds-of-darkness.owb.json",
    "host-of-talsyn.owb.json",
    "questing-host.owb.json",
  ])("%s: every unit has a profile, and no rule is unknown", (f) => {
    for (const u of load(f).units) {
      expect(u.stats.length, u.name).toBeGreaterThan(0);
      const unknown = u.specialRules.filter(
        (r) => !r.id && !/\(/.test(r.displayName),
      );
      expect(
        unknown.map((r) => r.displayName),
        u.name,
      ).toEqual([]);
    }
  });

  it("a champion's runes are its own: an Elder's Rune of Fury, an Ironbeard's Cleaving", () => {
    const units = load("dwarfs-runes.owb.json").units;
    const row = (/** @type {string} */ unit, /** @type {string} */ role) =>
      units
        .find((u) => u.name === unit)
        ?.fighters?.find((f) => f.role === role);
    expect(row("Longbeard", "champion")).toMatchObject({ a: "3" });
    expect(row("Longbeard", "champion")?.weapons[0].name).toBe(
      "Runic Hand Weapon",
    );
    expect(row("Longbeard", "rider")).toMatchObject({ a: "1" });
    expect(row("Longbeard", "rider")?.weapons[0].name).toBe(
      "Gromril Hand Weapon",
    );
    expect(row("Ironbreaker", "champion")?.weapons[0]).toMatchObject({
      ap: "-1",
    });
    expect(row("Ironbreaker", "rider")?.weapons[0]).toMatchObject({ ap: "-1" });
  });

  it("Old World Builder's araloth is Araloth, Lord of Talsyn", () => {
    const araloth = load("host-of-talsyn.owb.json").units.find((u) =>
      /Araloth/.test(u.name),
    );
    expect(araloth?.stats[0]).toMatchObject({ WS: "8", I: "8" });
  });
});

describe("the last army variants", () => {
  /** @param {string} f */
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );

  it.each([
    "sea-guard-garrison.owb.json",
    "jade-fleet.owb.json",
    "royal-clan.owb.json",
    "barrow-kingdoms.owb.json",
    "nehekharan-royal-hosts.owb.json",
  ])("%s: every unit has a profile, and no rule is unknown", (f) => {
    for (const u of load(f).units) {
      expect(u.stats.length, u.name).toBeGreaterThan(0);
      const unknown = u.specialRules.filter(
        (r) => !r.id && !/\(/.test(r.displayName),
      );
      expect(
        unknown.map((r) => r.displayName),
        u.name,
      ).toEqual([]);
    }
  });

  it("a Grudge Thrower shoots its stone thrower", () => {
    const thrower = load("royal-clan.owb.json").units.find(
      (u) => u.name === "Grudge Thrower",
    );
    expect(thrower?.shootingWeapons[0]).toMatchObject({
      name: "Stone Thrower",
      range: '12"-60"',
      s: "4(8)",
      ap: "-1(-3)",
    });
  });
});

describe("Slayer Host, and the Skaven and Vampire Counts Renegades", () => {
  /** @param {string} f */
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );
  /** @param {import("../types").Unit[]} units */
  const unknownRules = (units) =>
    units.flatMap((u) =>
      u.specialRules
        .filter((r) => !r.id && !/\(/.test(r.displayName))
        .map((r) => `${u.name}: ${r.displayName}`),
    );

  it("every Slayer Host unit has a profile and known rules", () => {
    const units = load("slayer-host.owb.json").units;
    expect(units.filter((u) => !u.stats.length)).toEqual([]);
    expect(unknownRules(units)).toEqual([]);
  });

  it("Skaven Renegades on the draft: every rule known (Dodge {renegade} too)", () => {
    saveSupplementVersion("sk-renegade", "v1.5.2.2");
    expect(unknownRules(load("sk-renegade.owb.json").units)).toEqual([]);
  });

  it("the Skaven army's own rules are core rules: Scurry Away on v1.5", () => {
    saveSupplementVersion("sk-renegade", "v1.5");
    const warlord = load("sk-renegade.owb.json").units.find(
      (u) => u.name === "Skaven Warlord",
    );
    const ids = warlord?.specialRules.map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "scurry away",
        "verminous valour",
        "warpstone weapons",
      ]),
    );
  });

  it.each(["v1.5", "v1.5.3.1"])(
    "Vampire Counts Renegades (%s): the Vampire Lord and Skeleton Warriors have profiles",
    (v) => {
      saveSupplementVersion("vc-renegade", v);
      const units = load("vc-renegade.owb.json").units;
      expect(units.filter((u) => !u.stats.length).map((u) => u.name)).toEqual(
        [],
      );
    },
  );

  it("the draft's Vampire Lord is its own profile, not the core Vampire Count's", () => {
    saveSupplementVersion("vc-renegade", "v1.5.3.1");
    const lord = load("vc-renegade.owb.json").units.find(
      (u) => u.name === "Vampire Lord",
    );
    expect(lord?.stats[0]).toMatchObject({ WS: "7", A: "5" });
  });

  it("a footnote mark before or after a rule's name: *Giant Attacks, Aquatic**", () => {
    const giants = load("trolls.owb.json").units.filter((u) =>
      /Giant/.test(u.name),
    );
    expect(giants[0].specialRules.map((r) => r.id)).toContain("giant attacks");
    expect(unknownRules(load("lizardmen.owb.json").units)).toEqual([]);
  });
});

describe("items and rules in the steps they act in (the rules index's phase pages)", () => {
  /** @param {string} name */
  const item = (name) => {
    const found = MAGIC_ITEMS.find((i) => i.name === name);
    if (!found) throw new Error(name);
    return found;
  };

  it.each([
    ["Cloak of Isha", "strategy", "start-of-turn"],
    ["Icon of Heavenly Fury", "strategy", "command"],
    ["Skalm", "strategy", "command"],
    ["Storm Banner", "strategy", "command"],
    ["Sceptre of De Noirot", "strategy", "command"],
    ["Golden Lion", "strategy", "rally"],
    ["Kineater", "strategy", "rally"],
    ["Siren Standard", "movement", "declare-charges"],
    ["Sun Standard of Chotec", "movement", "declare-charges"],
    ["Banner of Unholy Victory", "combat", "choose-fight"],
  ])("%s: in your %s phase's %s step", (name, phase, step) => {
    expect(itemShownAt(item(name), /** @type {any} */ (phase), step)).toBe(
      true,
    );
  });

  it.each([
    ["Banner of Confidence", "movement"],
    ["Siren Song", "movement"],
  ])("%s: in your opponent's %s phase (charge reactions)", (name, phase) => {
    expect(itemShownAt(item(name), /** @type {any} */ (phase), null)).toBe(
      true,
    );
  });

  /** @param {string} id */
  const steps = (id) =>
    (findAnyRule(id)?.phases ?? []).map((p) =>
      typeof p === "string" ? p : p.subPhaseId,
    );

  it("Indiscriminate Hunger: Command, an enemy unit's Initiative test", () => {
    expect(steps("indiscriminate hunger")).toEqual(["command"]);
    expect(findAnyRule("indiscriminate hunger")?.description).toMatch(
      /Initiative test/,
    );
  });

  it("Sky Lantern Bombs: Remaining Moves, not Shooting", () => {
    expect(steps("sky lantern bombs")).toEqual(["remaining-moves"]);
  });

  it.each([
    "stupidity",
    "immune to psychology",
    "quick shot",
    "naval discipline",
    "steadfast discipline",
  ])("%s: the opponent's charge reactions", (id) => {
    expect(steps(id)).toContain("declare-charges");
  });

  it("Hidden: revealed at Start of Turn or the start of combat", () => {
    expect(steps("hidden (dark elves)")).toEqual([
      "start-of-turn",
      "choose-fight",
    ]);
  });
});

describe("Orion: his Hounds fight in their own row, and his Spear of Kurnous", () => {
  const orion = () =>
    parseArmyList(
      JSON.parse(
        fs.readFileSync("src/test/fixtures/wood-elf-realms.owb.json", "utf8"),
      ),
    ).units.find((u) => /Orion/.test(u.name));

  it("a row for his two Hounds of Orion beside his own", () => {
    const rows = orion()?.fighters ?? [];
    expect(rows.map((f) => f.name)).toContain("Hound of Orion (x2)");
    expect(rows.find((f) => f.name === "Hound of Orion (x2)")).toMatchObject({
      a: "1",
      ws: "4",
    });
  });

  it("Unit Strength 5: Orion is Monstrous Infantry (3), each Hound a War Beast (1); T6", () => {
    const o = defined(orion());
    expect(o.unitStrength).toBe(5);
    expect(o.stats[0].T).toBe("6");
  });

  it("his Hounds die apart from him: Unit Strength, their row and his losses follow", async () => {
    const { casualtiesOf } = await import("../core/rules/casualties.js");
    const { buildCombatEntries } =
      await import("../combat/rules/combat-data.js");
    const { saveCasualties } = await import("../state.js");
    localStorage.clear();
    const army = parseArmyList(
      JSON.parse(
        fs.readFileSync("src/test/fixtures/wood-elf-realms.owb.json", "utf8"),
      ),
    );
    startGame(army);
    const o = defined(army.units.find((u) => /Orion/.test(u.name)));
    const card = () =>
      defined(
        buildCombatEntries(army, currentGame()).find((c) => c.unitId === o.id),
      );
    const hounds = () =>
      (card().fighters ?? []).find((f) => /Hound/.test(f.name ?? ""));
    expect(casualtiesOf(o, {}, currentGame()).companions).toMatchObject({
      max: 2,
      lost: 0,
      left: 2,
    });
    expect(card().unitStrength).toBe(5);
    // a stepper for the Hounds beside his Wounds
    const html = casualtyControlsHtml(
      o.id,
      casualtiesOf(o, {}, currentGame()),
      {
        character: true,
      },
    );
    expect(html).toContain("Hounds");
    expect(html).toContain(`data-casualty-unit="${o.id}:companions"`);

    saveCasualties(`${o.id}:companions`, 1);
    expect(card().unitStrength).toBe(4);
    expect(hounds()?.name).toBe("Hound of Orion (x1)");

    saveCasualties(`${o.id}:companions`, 2);
    expect(card().unitStrength).toBe(3);
    expect(hounds()).toBeUndefined();
    expect(casualtiesOf(o, {}, currentGame()).destroyed).toBe(false);

    // Orion slain, a Hound left: the unit isn't gone
    saveCasualties(`${o.id}:companions`, 1);
    saveCasualties(o.id, 5);
    expect(casualtiesOf(o, {}, currentGame()).destroyed).toBe(false);
    expect(card().unitStrength).toBe(1);
    saveCasualties(`${o.id}:companions`, 2);
    expect(casualtiesOf(o, {}, currentGame()).destroyed).toBe(true);
  });

  it("Spectral Hounds shows while a Hound remains, and goes with the last", async () => {
    const { opponentPhaseInfo } = await import("../core/rules/step-chips.js");
    const { yourRulesAt } = await import("../core/rules/rules-at-step.js");
    const { PHASES } = await import("../phases.js");
    const { saveCasualties } = await import("../state.js");
    localStorage.clear();
    const army = parseArmyList(
      JSON.parse(
        fs.readFileSync("src/test/fixtures/wood-elf-realms.owb.json", "utf8"),
      ),
    );
    startGame(army);
    const o = defined(army.units.find((u) => /Orion/.test(u.name)));
    const shooting = defined(PHASES.find((p) => p.id === "shooting"));
    const atTheirShoot = () =>
      [...opponentPhaseInfo(army, shooting, currentGame()).values()]
        .flat()
        .some((c) => c.name.startsWith("Spectral Hounds"));
    const inCombat = () =>
      yourRulesAt(army, "choose-fight", currentGame()).some(
        ({ unit, rule }) =>
          unit.id === o.id && rule.displayName === "Spectral Hounds",
      );
    expect(atTheirShoot()).toBe(true);
    expect(inCombat()).toBe(true);
    saveCasualties(`${o.id}:companions`, 1);
    expect(atTheirShoot()).toBe(true);
    saveCasualties(`${o.id}:companions`, 2);
    expect(atTheirShoot()).toBe(false);
    expect(inCombat()).toBe(false);
    // nor in his combat card's rules
    const { buildCombatEntries } =
      await import("../combat/rules/combat-data.js");
    const card = defined(
      buildCombatEntries(army, currentGame()).find((c) => c.unitId === o.id),
    );
    expect(card.combatRules?.join()).not.toMatch(/Spectral Hounds/);
  });

  it('named gear finds "The Spear of Kurnous": he fights and throws with it', () => {
    const o = orion();
    expect(o?.magicItems.map((i) => i.name)).toContain("The Spear of Kurnous");
    expect(o?.fighters?.[0].weapons[0]).toMatchObject({
      name: "The Spear of Kurnous",
      s: "S+1",
      ap: "-2",
    });
    expect(o?.shootingWeapons.map((w) => w.name)).toContain(
      "The Spear of Kurnous",
    );
  });
});

describe("a combat card's rules come from the rules' data, not a list of names", () => {
  /** @param {string} f */
  const load = (f) => {
    const army = parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );
    startGame(army);
    return army;
  };

  it("a rule its data puts in combat is on the card: a Giant Slayer's Fight Me!", () => {
    const army = load("slayer-host.owb.json");
    expect(combatCardText(army, "Troll Slayers")).toContain("Fight Me!");
  });

  it("the Sea Dragon Cloak (non-magical shooting) isn't on a combat card", () => {
    const army = load("dark-elves.owb.json");
    for (const opponent of [false, true])
      expect(
        combatCardText(army, "Dark Elf Master", { opponent }),
      ).not.toContain("Sea Dragon Cloak");
  });

  it("Armour Bane on a model's card however it's timed (combatCard)", () => {
    expect(findAnyRule("armour bane")?.combatCard).toBe(true);
  });
});
