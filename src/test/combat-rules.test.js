import { defined, partial, testArmy } from "./typed.js";
import { addCombatProfile } from "../parsers/derive.js";
import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy, withCombatProfiles } from "./helpers.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { leadershipView } from "../combat/views/leadership-panel.js";
import { saveCharacterAssignments } from "../state.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { getCasters } from "../army.js";
import { parseArmyList } from "../army.js";
import chaosJson from "./fixtures/chaos.own.json";
import { currentGame } from "../state.js";

beforeEach(() => {
  saveCharacterAssignments({});
});

describe("Cursed Coven — Doomfire Warlocks as casters", () => {
  it("Doomfire Warlocks are detected as casters", () => {
    const army = loadArmy("dark-elves");
    const warlocks = defined(
      army.units.find((u) => u.name === "Doomfire Warlock"),
    );
    expect(warlocks).toBeDefined();
    expect(warlocks.isCaster).toBe(true);
  });

  it("Doomfire Warlocks have dark-magic and daemonology lores", () => {
    const army = loadArmy("dark-elves");
    const warlocks = defined(
      army.units.find((u) => u.name === "Doomfire Warlock"),
    );
    expect(warlocks.lores).toContain("dark-magic");
    expect(warlocks.lores).toContain("daemonology");
  });

  it("Doomfire Warlocks appear in getCasters", () => {
    const army = loadArmy("dark-elves");
    const casters = getCasters(army);
    const warlocks = defined(
      casters.find((u) => u.name === "Doomfire Warlock"),
    );
    expect(warlocks).toBeDefined();
  });

  it("Doomfire Warlocks have maxSpells 1 in spellSelectionMode", () => {
    const army = loadArmy("dark-elves");
    const warlocks = defined(
      army.units.find((u) => u.name === "Doomfire Warlock"),
    );
    expect(warlocks.spellSelectionMode.maxSpells).toBe(1);
  });
});

describe("Elven Reflexes labelling", () => {
  it("Glade Riders (regular cavalry) show 'Elven Reflexes (rider)' — applies to rider not mount", () => {
    const army = loadArmy("wood-elves");
    const gladeRiders = defined(
      army.units.find((u) => u.id.startsWith("glade-riders")),
    );
    expect(gladeRiders).toBeDefined();
    const html = renderCombatWeaponsContext(testArmy({ units: [gladeRiders] }));
    expect(html).toContain("Elven Reflexes (rider)");
  });

  it("Spellsinger on Warhawk (character on cavalry mount) shows 'Elven Reflexes (rider)'", () => {
    const spellsingerArmy = withCombatProfiles(
      testArmy({
        units: [
          {
            id: "spellsinger.t",
            name: "Spellsinger",
            category: "heroes",
            strength: 1,
            unitStrength: 3,
            points: 120,
            stats: [{ troopType: ["RI", "Ch"], Name: "Spellsinger" }],
            mount: { name: "Warhawk", troopType: "MCa", wBonus: 0 },
            specialRules: [
              {
                id: "elven reflexes",
                displayName: "Elven Reflexes",
                phases: ["choose-fight"],
                riderOnly: true,
              },
            ],
            weapons: [],
            magicItems: [],
            detachments: [],
            hasStandard: false,
            hasMusician: false,
          },
        ],
      }),
    );
    const html = renderCombatWeaponsContext(spellsingerArmy);
    expect(html).toContain("Elven Reflexes (rider)");
  });
});

describe("removesRules — magic item rule suppression", () => {
  it("Da Thinkin' Orc's 'At removes Impetuous from the unit's special rules", () => {
    const army = parseArmyList({
      core: [
        {
          id: "orc-mob.test",
          name_en: "Orc Mob",
          points: 5,
          strength: 10,
          lores: [],
          specialRules: { name_en: "Close Order, Impetuous" },
          equipment: [],
          armor: [],
          options: [],
          mounts: [],
          items: [
            {
              selected: [
                {
                  name_en: "Da Thinkin' Orc's 'At",
                  type: "enchanted-item",
                  points: 25,
                },
              ],
            },
          ],
          command: [],
        },
      ],
    });

    const orcMob = army.units[0];
    expect(orcMob.specialRules.some((r) => r.id === "impetuous")).toBe(false);
  });

  it("removesRules does not affect other rules on the unit", () => {
    const army = parseArmyList({
      core: [
        {
          id: "orc-mob.test",
          name_en: "Orc Mob",
          points: 5,
          strength: 10,
          lores: [],
          specialRules: { name_en: "Close Order, Impetuous" },
          equipment: [],
          armor: [],
          options: [],
          mounts: [],
          items: [
            {
              selected: [
                {
                  name_en: "Da Thinkin' Orc's 'At",
                  type: "enchanted-item",
                  points: 25,
                },
              ],
            },
          ],
          command: [],
        },
      ],
    });

    const orcMob = army.units[0];
    expect(orcMob.specialRules.some((r) => r.id === "close order")).toBe(true);
  });

  it("unit without the item retains Impetuous", () => {
    const army = parseArmyList({
      core: [
        {
          id: "orc-mob.test",
          name_en: "Orc Mob",
          points: 5,
          strength: 10,
          lores: [],
          specialRules: { name_en: "Close Order, Impetuous" },
          equipment: [],
          armor: [],
          options: [],
          mounts: [],
          items: [],
          command: [],
        },
      ],
    });

    const orcMob = army.units[0];
    expect(orcMob.specialRules.some((r) => r.id === "impetuous")).toBe(true);
  });
});

describe("Troll Vomit — weapon resolution", () => {
  let troll;

  beforeEach(() => {
    const army = loadArmy("trolls");
    troll = army.units.find((u) => u.name === "Stone Troll");
  });

  it("Stone Troll has both Hand Weapon and Troll Vomit", () => {
    expect(troll.weapons.some((w) => w.name === "Hand Weapon")).toBe(true);
    expect(troll.weapons.some((w) => w.name === "Troll Vomit")).toBe(true);
  });

  it("Troll Vomit has correct stats (S3, AP-2)", () => {
    const vomit = troll.weapons.find((w) => w.name === "Troll Vomit");
    expect(vomit.s).toBe("3");
    expect(vomit.ap).toBe("-2");
  });
});

describe("Additional Hand Weapon — attack bonus display", () => {
  it("shows +1 attacks on the weapon line for an Orc Boy with Additional Hand Weapon", () => {
    const army = parseArmyList({
      core: [
        {
          id: "orc-mob.test",
          name_en: "Orc Mob",
          points: 5,
          strength: 10,
          lores: [],
          specialRules: { name_en: "Close Order" },
          equipment: [{ active: true, name_en: "Additional Hand Weapon" }],
          armor: [],
          options: [],
          mounts: [],
          items: [],
          command: [],
        },
      ],
    });
    const html = renderCombatWeaponsContext(army);
    expect(html).toContain("A1+1");
  });
});

describe("perModel items in slots — points scale with unit size", () => {
  it("7-model Marauder Horsemen with Unnatural Fortitude (2pts/model) total 124pts", () => {
    const army = parseArmyList(chaosJson);
    const unit = defined(
      army.units.find((u) => u.id === "marauder-horsemen.hfahidnnqet"),
    );
    expect(unit.points).toBe(124);
  });

  it("6-model Marauder Horsemen with Unnatural Fortitude (2pts/model) total 108pts", () => {
    const army = parseArmyList(chaosJson);
    const unit = defined(
      army.units.find((u) => u.id === "marauder-horsemen.ygvvm"),
    );
    expect(unit.points).toBe(108);
  });
});

describe("leadershipView — character assignment grouping", () => {
  /** The Exiles' Baron, Knights of the Realm, and the Leadership rows */
  function leadership(/** @type {boolean} */ assign) {
    const army = loadArmy("bretonnian-exiles");
    const baron = defined(army.units.find((u) => u.name === "Baron"));
    const knights = defined(
      army.units.find((u) => u.name === "Knight of the Realm"),
    );
    saveCharacterAssignments(assign ? { [baron.id]: knights.id } : {});
    const rows = defined(leadershipView(army)).rows;
    return {
      baronRow: rows.find((r) => r.unitId === baron.id),
      knightsRow: defined(rows.find((r) => r.unitId === knights.id)),
    };
  }

  it("character assigned to unit shows no separate Ld row for the character", () => {
    const { baronRow, knightsRow } = leadership(true);
    expect(baronRow).toBeUndefined();
    expect(knightsRow.joined.map((j) => j.name)).toEqual(["Baron"]);
  });

  it("unit shows Baron's Ld 9 (higher than Knights Ld 8) when assigned", () => {
    expect(leadership(true).knightsRow.pills[0].value).toBe("9");
  });

  it("unassigned character shows as its own row", () => {
    const { baronRow, knightsRow } = leadership(false);
    expect(baronRow?.pills[0].value).toBe("9");
    expect(knightsRow.pills[0].value).toBe("8");
  });
});

describe("war machine toughness in combat", () => {
  const warmachineArmy = withCombatProfiles(
    testArmy({
      units: [
        {
          id: "bolt-thrower.test",
          name: "Bolt Thrower",
          category: "special",
          strength: 1,
          unitStrength: 1,
          points: 45,
          stats: [
            {
              crewed: true,
              A: "-",
              I: "-",
              M: "-",
              S: "-",
              T: "6",
              W: "3",
              BS: "-",
              Ld: "-",
              WS: "-",
              Name: "Bolt Thrower",
            },
            {
              A: "3",
              I: "2",
              M: "3",
              S: "3",
              T: "4",
              W: "3",
              BS: "3",
              Ld: "9",
              WS: "3",
              Name: "Dwarf Crew",
            },
          ],
          mount: null,
          specialRules: [],
          weapons: [],
          magicItems: [],
          detachments: [],
          hasStandard: false,
          hasMusician: false,
        },
      ],
    }),
  );

  it("uses crew toughness (T4) not machine toughness (T6) in combat", () => {
    const html = renderCombatWeaponsContext(warmachineArmy);
    expect(html).toContain("T:4");
    expect(html).not.toContain("T:6");
  });
});

describe("combat screen deduplication — units with different magic items are not merged", () => {
  it("both Exalted Champions appear separately when they have different magic items", () => {
    const army = parseArmyList(chaosJson);
    const html = renderCombatWeaponsContext(army);
    // Champion uzqecv has Talisman of the Carrion Crow; Champion lcqequnzw has Crown of Everlasting Conquest
    // Both must appear — if they were merged only one would be shown
    expect(html).toContain("Talisman of the Carrion Crow");
    expect(html).toContain("Crown of Everlasting Conquest");
  });
});

describe("a joined character's item that poisons the whole unit", () => {
  it("shows Poisoned Attacks on the unit's own weapons too", () => {
    const army = loadArmy("bretonnian-exiles");
    const baron = defined(army.units.find((u) => u.name === "Baron"));
    const knights = defined(
      army.units.find((u) => u.name === "Knight of the Realm"),
    );
    baron.magicItems = [
      ...baron.magicItems,
      partial({
        name: "Amulet of the Serpent",
        type: "talisman",
        effect:
          "The bearer and any unit they join gain the Poisoned Attacks special rule.",
        phases: ["combat"],
        grantsRules: ["poisoned attacks"],
      }),
    ];
    addCombatProfile(baron); // re-worked out, as when the army is read
    saveCharacterAssignments({ [baron.id]: knights.id });
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (e) => e.unitName === "Knight of the Realm",
      ),
    );
    expect(card.riderTags.rules).toContain("Poisoned Attacks");
  });
});
