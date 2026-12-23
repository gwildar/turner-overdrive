import { defined } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import catalog from "../data/battle-builder-catalog.json";
import { bbToList } from "../parsers/from-battle-builder.js";
import { parseArmyList } from "../army.js";
import { hasRule } from "../utils/rules.js";
import fs from "node:fs";
import { getAllSubPhases, PHASES } from "../phases.js";
import { savePhaseIndex, saveIsOpponentTurn } from "../state.js";
import { renderGameScreen } from "../screens/game.js";
import { renderOpponentTurnScreen } from "../screens/opponent-turn.js";
import { renderDeploymentScreen } from "../screens/deployment.js";
import { startGame, getApp } from "./helpers.js";

/**
 * A Battle Builder list for an Army of Infamy
 * @param {string} faction - e.g. "beastmen-brayherds"
 * @param {string} template - the composition, e.g. "minotaur-blood-herd"
 * @param {(string | [string, Record<string, string>])[]} units - entry slugs,
 *   or [slug, { groupId: optionId }]
 */
const army = (faction, template, units) =>
  parseArmyList(
    bbToList(
      {
        factionId: `tow/${faction}`,
        forceTemplateId: `tow/${faction}/${template}`,
        units: units.map((u) => {
          const [slug, opts = {}] = Array.isArray(u) ? u : [u];
          return {
            unitEntryId: `tow/${faction}/${slug}`,
            quantity: 10,
            selectedOptions: Object.entries(opts).map(
              ([groupId, optionId]) => ({
                groupId,
                optionId,
              }),
            ),
          };
        }),
      },
      catalog,
    ),
  );
const named = (a, re) => a.units.find((u) => re.test(u.name));

describe("Army of Infamy rules (tow.whfb.app/warhammer-armies)", () => {
  beforeEach(() => localStorage.clear());

  it("Minotaur Blood Herd: Impetuous on Gor Herds; the General's Champions of Slaughter", () => {
    const a = army("beastmen-brayherds", "minotaur-blood-herd", [
      ["doombull", { "doombull-general": "general" }],
      "gor-herds",
    ]);
    expect(hasRule(named(a, /Gor/), "impetuous")).toBe(true);
    expect(hasRule(named(a, /Doombull/), "champions of slaughter")).toBe(true);
  });

  it("Wild Herd: Dark Coven on Bray-Shamans, with their spells", () => {
    const a = army("beastmen-brayherds", "wild-herd", ["bray-shaman"]);
    expect(hasRule(a.units[0], "dark coven")).toBe(true);
  });

  it("Host of Talsyn: every unit has Hatred (Beastmen Brayherds) and Protectors of the Ancient Wood", () => {
    const a = army("wood-elf-realms", "host-of-talsyn", ["glade-guard"]);
    const rules = a.units[0].specialRules.map((r) => r.displayName);
    expect(rules).toContain("Hatred (Beastmen Brayherds)");
    expect(rules).toContain("Protectors of the Ancient Wood");
  });

  it("Heralds of Darkness: Steeds of Darkness on cavalry and mounted characters, not infantry", () => {
    const a = army("warriors-of-chaos", "heralds-of-darkness", [
      "chaos-knights",
      "chaos-warriors",
      ["chaos-lord", { "chaos-lord-mount": "chaos-steed" }],
    ]);
    expect(hasRule(named(a, /Knight/), "steeds of darkness")).toBe(true);
    expect(hasRule(named(a, /Lord/), "steeds of darkness")).toBe(true);
    expect(hasRule(named(a, /Chaos Warrior/), "steeds of darkness")).toBe(
      false,
    );
  });

  it("Troll Horde: Oi! Dis Way! on Troll Mobs", () => {
    const a = army("orc-and-goblin-tribes", "troll-horde", [
      "stone-troll-mobs",
    ]);
    expect(hasRule(a.units[0], "oi! dis way!")).toBe(true);
  });

  it("Nomadic Waaagh!: Impact Hits (1) for Orcs on War Boars; Black Orcs lose Da Boyz", () => {
    const a = army("orc-and-goblin-tribes", "nomadic-waaagh", [
      ["orc-bigboss", { "orc-bigboss-mounts": "war-boar" }],
      "orc-boar-boy-mobs",
      "black-orc-warboss",
    ]);
    const boss = named(a, /Orc Bigboss|Orc Boss/);
    expect(boss.impactHits).toBe("1");
    expect(hasRule(boss, "hit 'em fast and hit 'em 'ard!")).toBe(true);
    expect(named(a, /Boar Boy/).impactHits).toBeTruthy();
    const blackOrc = named(a, /Black Orc/);
    expect(hasRule(blackOrc, "da boyz")).toBe(false);
    expect(hasRule(blackOrc, "quell impetuosity")).toBe(false);
  });

  it("City-state of Nuln: Handgun Drill on State Missile Troops", () => {
    const a = army("empire-of-man", "city-state-of-nuln", [
      "nuln-state-missile-troops",
    ]);
    expect(hasRule(a.units[0], "handgun drill")).toBe(true);
  });

  it("Nehekharan Royal Host: the General's Grind Them Down!", () => {
    const a = army("tomb-kings-of-khemri", "nehekharan-royal-hosts", [
      ["tomb-king", { "tomb-king-general": "general" }],
      "skeleton-chariots",
    ]);
    expect(hasRule(named(a, /Tomb King/), "grind them down!")).toBe(true);
    expect(hasRule(named(a, /Chariot/), "grind them down!")).toBe(false);
  });

  it("Mortuary Cult: Harmonious Incantations on Liche Priests", () => {
    const a = army("tomb-kings-of-khemri", "mortuary-cults", [
      "mortuary-priest",
    ]);
    expect(hasRule(a.units[0], "harmonious incantations")).toBe(true);
  });
});

describe("Army of Infamy rules on existing panels", () => {
  beforeEach(() => localStorage.clear());

  it("Troll Horde: a Troll Mob may use an Orc Shaman's Ld (Oi! Dis Way!)", async () => {
    const { renderCombatWeaponsContext } =
      await import("../combat/views/combat-card.js");
    const a = army("orc-and-goblin-tribes", "troll-horde", [
      "orc-weirdnob",
      "stone-troll-mobs",
    ]);
    // on the Shaman's card: what they give Troll units
    expect(renderCombatWeaponsContext(a)).toContain('data-info="aid:troll"');
    expect(renderCombatWeaponsContext(a)).toContain("Oi! Dis Way!:");
    // not outside a Troll Horde
    const grand = army("orc-and-goblin-tribes", "grand-army", [
      "orc-weirdnob",
      "stone-troll-mobs",
    ]);
    expect(renderCombatWeaponsContext(grand)).not.toContain("Oi! Dis Way!");
  });

  it("Slayer Host: a Daemon Slayer General has no Inspiring Presence (Worst Among Equals)", async () => {
    const { renderCombatWeaponsContext } =
      await import("../combat/views/combat-card.js");
    const slayers = army("dwarfen-mountain-holds", "slayer-host", [
      ["daemon-slayer", { "daemon-slayer-command": "general" }],
      "slayers",
    ]);
    expect(renderCombatWeaponsContext(slayers)).not.toContain(
      "aid:inspiring-presence",
    );
    expect(hasRule(named(slayers, /Daemon Slayer/), "worst among equals")).toBe(
      true,
    );
    // a Thane General of a Royal Clan still has it
    const clan = army("dwarfen-mountain-holds", "royal-clan", [
      ["thane", { "thane-command": "general" }],
      "slayers",
    ]);
    expect(renderCombatWeaponsContext(clan)).toContain(
      "aid:inspiring-presence",
    );
  });

  it("Royal Clans: Striking a Grudge's 75 VP on the score screen", async () => {
    const { renderScoringUI } = await import("../scoring/views/scoring.js");
    const clan = army("dwarfen-mountain-holds", "royal-clan", ["slayers"]);
    expect(renderScoringUI(clan)).toContain("Striking a Grudge");
  });
});

describe("army rules from tow.whfb.app's army pages", () => {
  it("each opens its rule", async () => {
    const { findAnyRule } = await import("../data/special-rules.js");
    for (const name of [
      "Future Sight",
      "Cannonade",
      "Plague Proboscis",
      "The Grudgestone",
      "Helblaster",
      "Helstorm",
      "Arcane Configuration",
      "Slithering Serpents",
      "Solar Radiance",
      "Spawn of Sotek",
      "Big Stabbas",
      "Avalanche of Flesh",
      "Feed",
      "Lightning Strike",
      "The Hierophant",
      "Resurrecting the Fallen",
      "Screaming Skulls",
      "Hellcannon Misfire Table",
      "Praising the Gods",
      "Spawn of Khorne",
      "Woodland Ambush",
      "Ithilmar Armour/Ithilmar Barding",
    ])
      expect(findAnyRule(name), name).toBeTruthy();
    expect(defined(findAnyRule("future sight")).ward).toBe("4+");
    expect(defined(findAnyRule("spawn of nurgle")).grantsRules).toEqual([
      "poisoned attacks",
    ]);
  });
});

describe("Army of Infamy rules the lists don't carry", () => {
  beforeEach(() => localStorage.clear());
  /** a list mixing armies (Hordes of Chaos, Jade Fleet's mercenaries) */
  const mixed = (faction, template, entries) =>
    parseArmyList(
      bbToList(
        {
          factionId: `tow/${faction}`,
          forceTemplateId: `tow/${faction}/${template}`,
          units: entries.map(([unitEntryId, opts = {}]) => ({
            unitEntryId,
            quantity: 10,
            selectedOptions: Object.entries(opts).map(
              ([groupId, optionId]) => ({
                groupId,
                optionId,
              }),
            ),
          })),
        },
        catalog,
      ),
    );

  it("Barrow Kingdoms: every Royal Herald has Honour Thy King (Vassals of the Great Land)", () => {
    const a = army("tomb-kings-of-khemri", "barrow-kingdoms", ["royal-herald"]);
    expect(hasRule(a.units[0], "honour thy king")).toBe(true);
  });

  it("Errantry Crusade: Earn Your Spurs on Knights Errant", () => {
    const a = army("kingdom-of-bretonnia", "errantry-crusades", [
      "knights-errant",
    ]);
    expect(hasRule(a.units[0], "earn your spurs")).toBe(true);
  });

  // Battle Builder's ids, which aren't Old World Builder's
  it("Errantry Crusade: Crusader's Zeal on mounted Knights of the Realm and Battle Pilgrims", () => {
    const a = army("kingdom-of-bretonnia", "errantry-crusades", [
      "mounted-knights-of-the-realm",
      "battle-pilgrims-grail-reliquae",
    ]);
    for (const u of a.units)
      expect(hasRule(u, "crusader's zeal"), u.name).toBe(true);
  });

  it("Questing Host: Acts of Gallantry on Battle Pilgrims", () => {
    const a = army("kingdom-of-bretonnia", "questing-host", [
      "battle-pilgrims-grail-reliquae",
    ]);
    expect(hasRule(a.units[0], "acts of gallantry")).toBe(true);
  });

  it("Witchfinders' Crusade: Hatred and Magic Resistance on Road Wardens (Pious Fury)", () => {
    const a = army("empire-of-man", "witchfinders-crusade", ["road-wardens"]);
    expect(hasRule(a.units[0], "hatred")).toBe(true);
    expect(a.units[0].magicResistance).toBe("-1");
  });

  it("Royal Clans: Ancestral Fury on every unit", () => {
    const a = army("dwarfen-mountain-holds", "royal-clan", ["dwarf-warriors"]);
    expect(hasRule(a.units[0], "ancestral fury")).toBe(true);
  });

  it("Troll Horde: Enhanced Regeneration on units with Regeneration", () => {
    const a = army("orc-and-goblin-tribes", "troll-horde", [
      "stone-troll-mobs",
    ]);
    expect(hasRule(a.units[0], "enhanced regeneration")).toBe(true);
  });

  it("Warriors of Wind & Field: Discipline of the Dragon on Sky Lanterns", () => {
    const a = army("grand-cathay", "warriors-of-wind-and-field", [
      "sky-lantern",
    ]);
    expect(hasRule(a.units[0], "discipline of the dragon")).toBe(true);
  });

  it("Hordes of Chaos: For the Dark Gods! and An Unholy Union", () => {
    const a = mixed("hordes-of-chaos", "hordes-of-chaos", [
      ["tow/warriors-of-chaos/chaos-warriors"],
    ]);
    expect(hasRule(a.units[0], "for the dark gods!")).toBe(true);
    expect(hasRule(a.units[0], "an unholy union")).toBe(true);
  });

  it("Jade Fleet: Cathayan Black Powder on units with handguns, not crossbows", () => {
    const a = mixed("grand-cathay", "jade-fleet", [
      [
        "tow/empire-of-man/state-missile-troops",
        { "state-missile-troops-weapons": "handguns" },
      ],
      // a real list always has the default kit chosen
      [
        "tow/empire-of-man/state-missile-troops",
        { "state-missile-troops-default-equipment": "hand-weapons-crossbows" },
      ],
    ]);
    const [guns, bows] = a.units;
    expect(bows.shootingWeapons.map((w) => w.name)).toEqual(["Crossbow"]);
    expect(hasRule(guns, "cathayan black powder")).toBe(true);
    expect(hasRule(bows, "cathayan black powder")).toBe(false);
  });

  it("Jade Fleet: Mercenary Handgun Drill on State Missile Troops; Unity & Harmony on Jade Warriors and Jade Lancers", () => {
    const a = mixed("grand-cathay", "jade-fleet", [
      ["tow/empire-of-man/state-missile-troops", {}],
      ["tow/grand-cathay/jade-warriors", {}],
      ["tow/grand-cathay/jade-lancers", {}],
    ]);
    /** @param {string} key */
    const unit = (key) =>
      defined(a.units.find((u) => u.id.split(".")[0] === key));
    const missile = unit("state-missile-troops");
    const warriors = unit("jade-warriors");
    const lancers = unit("jade-lancers");
    expect(hasRule(missile, "mercenary handgun drill")).toBe(true);
    expect(hasRule(warriors, "unity and harmony")).toBe(true);
    expect(hasRule(lancers, "unity and harmony")).toBe(true);
    expect(hasRule(missile, "unity and harmony")).toBe(false);
  });

  it("City-state of Nuln: Big Guns Know No Fear on Engineers", () => {
    const a = army("empire-of-man", "city-state-of-nuln", ["engineer"]);
    expect(hasRule(a.units[0], "big guns know no fear")).toBe(true);
  });
});

describe("a City-state of Nuln list from Old World Builder", () => {
  const nuln = () =>
    parseArmyList(
      JSON.parse(
        fs.readFileSync(
          "src/test/fixtures/city-state-of-nuln.owb.json",
          "utf8",
        ),
      ),
    );

  it("carries Nuln State Troops on the Veteran State Troops", () => {
    const army = nuln();
    expect(army.composition).toBe("city-state-of-nuln");
    const veterans = defined(
      army.units.find((u) => /veteran state/i.test(u.name)),
    );
    expect(hasRule(veterans, "nuln state troops")).toBe(true);
  });

  it("finds the profile of Empire Knights of a Knightly Order (empire-knights-morr)", () => {
    const knights = defined(nuln().units.find((u) => /morr/i.test(u.name)));
    expect(knights.name).toBe("Empire Knight of Morr");
    expect(knights.stats[0]).toMatchObject({ T: "3", WS: "4", I: "3" });
    expect(
      defined(defined(knights.fighters).find((f) => f.role === "rider")).ws,
    ).toBe("4");
  });

  it("shows Entrenched Position on deployment and renders every step", () => {
    const army = nuln();
    renderDeploymentScreen(army);
    expect(getApp().textContent).toContain("Entrenched Position");
    startGame(army);
    getAllSubPhases().forEach((_, i) => {
      savePhaseIndex(i);
      renderGameScreen(army);
    });
    PHASES.forEach((_, i) => {
      savePhaseIndex(i);
      saveIsOpponentTurn(true);
      renderOpponentTurnScreen(army);
    });
  });
});
