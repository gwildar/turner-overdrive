import { defined } from "./typed.js";
import { describe, it, expect } from "vitest";
import { resolveMagicItems, resolveSpecialRules } from "../parsers/resolve.js";
import {
  resolveMagicShootingWeapons,
  resolveWeapons,
} from "../parsers/weapons.js";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";

const RELICS = [
  "The Axe of Abandon",
  "The Briar-bow",
  "The Flaming Sword",
  "Helmcutter",
  "The Armour of Dust",
  "The Armour of Fate",
  "The Bronze Shield",
  "The Armour of Jet",
  "The Pariah Stone",
  "The Obsidian Pendant",
  "The Mouldering Banner",
  "The Banner of the Resolute Dead",
  "Robes of Phakth",
  "Barrow-dirt",
  "The Crown of Fury",
  "The Tome of Oppression",
  "Crude Canopics",
  "Morithein's Magnifier",
];

describe("River of Bones: Relics of Ancient Barrows", () => {
  it.each(RELICS)("%s is a common magic item", (name) => {
    expect(resolveMagicItems([name]).map((i) => i.name)).toEqual([name]);
  });

  it("matches names with or without a leading 'The'", () => {
    expect(resolveMagicItems(["Axe of Abandon"])[0]?.name).toBe(
      "The Axe of Abandon",
    );
    expect(resolveMagicItems(["Crude Canopics*"])[0]?.name).toBe(
      "Crude Canopics",
    );
  });

  it("the Axe of Abandon fights as a magic weapon", () => {
    const [weapon] = resolveWeapons([], ["The Axe of Abandon"]);
    expect(weapon).toMatchObject({ s: "S+1", ap: "-2", magical: true });
  });

  it('the Briar-bow is a 30" shooting attack', () => {
    const [bow] = resolveMagicShootingWeapons(
      resolveMagicItems(["The Briar-bow"]),
    );
    expect(bow).toMatchObject({ name: "The Briar-bow", range: '30"', s: "3" });
  });
});

describe("River of Bones: army special rules", () => {
  it.each([
    "Battle Wizards",
    "Finest Charioteers",
    "Noble Cavalry",
    "Shades of Death",
    "Vassals of the Great Land",
    "Blessings of the Elder Wood",
    "Deepwood Ambush",
    "Kinbands of Cavaroc",
    "The Kinbands of Argwylon",
    "Kinbands of Atylwyth",
    "Kinbands of Modryn",
    "Kinbands of Cythral",
    "Kinbands of Torgovann",
    "Honour Thy King",
  ])("%s is a known rule", (name) => {
    const [rule] = resolveSpecialRules(name);
    expect(rule?.id).toBeTruthy();
    expect(defined(rule.description).length).toBeGreaterThan(20);
  });

  it("Honour Thy King offers its three bonuses in the Command step", () => {
    const [rule] = resolveSpecialRules("Honour Thy King");
    const command = defined(
      rule.phases.find(
        /** @returns {p is import("../data/types").RulePhase} */
        (p) => typeof p === "object" && p.subPhaseId === "command",
      ),
    );
    expect(defined(command.table).rows.map((row) => row.result)).toEqual([
      "Hasty Advance",
      "Finest Warriors",
      "Swiftest Swords",
    ]);
  });

  it("Blessings resolve as items under either name", () => {
    expect(resolveMagicItems(["Blessing of the Oak"])[0]?.armourMod).toBe(-1);
    expect(resolveMagicItems(["Blessings of the Willow"])[0]?.mr).toBe(-2);
  });
});

describe("River of Bones from a Battle Builder list", () => {
  const army = parseArmyList(
    bbToList(
      {
        factionId: "tow/wood-elf-realms",
        forceTemplateId: "tow/wood-elf-realms/grand-army",
        units: [
          {
            unitEntryId: "tow/wood-elf-realms/glade-guard",
            quantity: 10,
            selectedOptions: [
              {
                groupId: "glade-guard-kinband",
                optionId: "kinbands-of-cavaroc",
              },
            ],
          },
          {
            unitEntryId: "tow/wood-elf-realms/gargantuan-treeman-ancient",
            traitIds: [
              "tow/wood-elf-realms/blessings-of-the-elder-wood/blessing-of-the-oak",
              "tow/common/briar-bow",
            ],
          },
        ],
      },
      catalog,
    ),
  );

  it("a Kinband upgrade gives its rule", () => {
    const gladeGuard = defined(
      army.units.find((u) => /Glade Guard/.test(u.name)),
    );
    expect(gladeGuard.specialRules.map((r) => r.id)).toContain(
      "kinbands of cavaroc",
    );
  });

  it("a Blessing and a Relic come through as magic items", () => {
    const ancient = defined(
      army.units.find((u) => /Treeman Ancient/.test(u.name)),
    );
    expect(ancient.magicItems.map((i) => i.name)).toEqual(
      expect.arrayContaining(["Blessing of the Oak", "The Briar-bow"]),
    );
    expect(ancient.shootingWeapons.map((w) => w.name)).toContain(
      "The Briar-bow",
    );
  });
});
