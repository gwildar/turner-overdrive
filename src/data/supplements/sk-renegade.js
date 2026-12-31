/**
 * Skaven Renegades supplement data.
 * Draft v1.5.2.2 — community supplement.
 */
import { legacyWith, withRuleChanges } from "./legacy-with.js";
import RLP_V15 from "./rlp-v1.5.js";

/**
 * The draft's Packmasters and Master Moulders: models that lead a unit of
 * Skaven Dregs, Rat Ogres or Giant Rats, with rules of their own (a
 * profile's rules replace its unit's). Only a Master Moulder has Verminous
 * Valour; with the Dregs, they lose Warband and gain Levies and Expendable.
 * @param {boolean} dregs
 */
function packLeaders(dregs) {
  const rules = [
    "Close Order",
    "Horde",
    "Leader of the Pack",
    "Motley Crew",
    "Scurry Away",
    ...(dregs ? ["Expendable", "Levies"] : ["Warband"]),
  ];
  const kit = { equipment: ["Hand weapons", "light armour"], as: 6 };
  // with the Dregs, the list's command group takes it (one champion); else
  // the list counts them
  const packmaster = {
    A: "1",
    I: "4",
    M: "6",
    S: "3",
    T: "3",
    W: "1",
    BS: "3",
    Ld: "6",
    WS: "3",
    Name: "Packmaster",
    ...(dregs ? {} : { countedBy: ["packmaster"], addsModels: true }),
    rules,
    ...kit,
  };
  const masterMoulder = {
    A: "2",
    I: "5",
    M: "6",
    S: "4",
    T: "4",
    W: "2",
    BS: "3",
    Ld: "7",
    WS: "5",
    Name: "Master Moulder",
    // one of the unit's Packmasters, upgraded
    upgradeOf: "Packmaster",
    rules: [...rules, "Verminous Valour"],
    ...kit,
  };
  return [packmaster, masterMoulder];
}

/** @type {import("../types").Supplement} */
const SUPPLEMENT = {
  units: {
    // Weapon Team: Skirmishers in place of v1.5's Open Order
    "weapon-team-renegade": withRuleChanges(
      RLP_V15.units?.["weapon-team-renegade"],
      { replace: { "Open Order": "Skirmishers" } },
    ),
    // Poisoned Wind Globadiers: +Life is Cheap
    "poisoned-wind-globadiers-renegade": legacyWith(
      "poisoned-wind-globadiers",
      { add: ["Life is Cheap"] },
    ),
    // Night Runners: +Regimental Unit, +Vanguard
    "night-runners-renegade": {
      shared: {
        rules: [
          "Evasive",
          "Fire & Flee",
          "Regimental Unit",
          "Scurry Away",
          "Skirmishers",
          "Vanguard",
        ],
        equipment: ["Hand weapons"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "5",
          M: "6",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "3",
          Name: "Night Runner",
        },
        {
          A: "2",
          I: "5",
          M: "6",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "3",
          Name: "Nightleader",
        },
      ],
    },

    "clanrats-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Horde",
          "Regimental Unit",
          "Scurry Away",
          "Warband",
        ],
        equipment: ["Hand weapons", "light armour"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "4",
          M: "5",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "4",
          WS: "3",
          Name: "Clanrat",
          as: 6,
        },
        {
          A: "2",
          I: "4",
          M: "5",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "3",
          Name: "Clawleader",
          as: 6,
        },
      ],
    },

    "screaming-bell-renegade": {
      shared: {
        crewed: true,
        // its base fills 3 × 4 places in a unit it joins
        footprint: { files: 3, ranks: 4 },
        joins: ["clanrats", "stormvermin"],
        rules: [
          "Armour Bane (2, Rat Ogre only)",
          "Blessings of the Horned Rat",
          "Impact Hits (D6+1)",
          "Large Target",
          "Magic Resistance (-3)",
          "Pushed Into Battle",
          "Scurrying Masses",
          "Stubborn",
          "Terror",
          "Tolling the Bell",
        ],
        troopType: ["HCh"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "-",
          I: "-",
          M: "5",
          S: "5",
          T: "6",
          W: "5",
          BS: "-",
          Ld: "-",
          WS: "-",
          Name: "Screaming Bell",
          "Impact-Hits": "D6+1",
          AS: "4",
          equipment: [],
        },
        {
          A: "3",
          I: "4",
          M: "-",
          S: "5",
          T: "-",
          W: "-",
          BS: "0",
          Ld: "5",
          WS: "3",
          Name: "Rat Ogre Crew (x1)",
          rules: ["Warpstone Weapons"],
          equipment: ["Hand weapon"],
        },
      ],
    },

    "plague-furnace-renegade": {
      shared: {
        crewed: true,
        // its base fills 3 × 4 places in a unit it joins
        footprint: { files: 3, ranks: 4 },
        joins: ["plague-monks"],
        rules: [
          "Frenzy",
          "Great Censer",
          "Impact Hits (D6+1)",
          "Large Target",
          "Magic Resistance (-1)",
          "Poisoned Attacks",
          "Pushed Into Battle",
          "Scurrying Masses",
          "Stomp Attacks (D3+1)",
          "Terror",
        ],
        troopType: ["HCh"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "-",
          I: "-",
          M: "5",
          S: "5",
          T: "6",
          W: "5",
          BS: "-",
          Ld: "-",
          WS: "-",
          Name: "Plague Furnace",
          Stomps: "D3+1",
          "Impact-Hits": "D6+1",
          AS: "4",
          equipment: ["Billowing Death"],
        },
        {
          A: "2",
          I: "3",
          M: "-",
          S: "3",
          T: "-",
          W: "-",
          BS: "0",
          Ld: "5",
          WS: "3",
          Name: "Plague Monk Crew (x3)",
          equipment: ["Hand weapons"],
        },
      ],
    },

    "hell-pit-abomination-renegade": [
      {
        A: "D6+1",
        I: "4",
        M: "3D6",
        S: "6",
        T: "6",
        W: "6",
        BS: "1",
        Ld: "8",
        WS: "3",
        Name: "Hell Pit Abomination",
        Stomps: "D3+1",
        "Impact-Hits": "D3+1",
        rules: [
          "Abominable Attacks",
          "Close Order",
          "Immune to Psychology",
          "Impact Hits (D3+1)",
          "Large Target",
          "Magic Resistance (-1)",
          "Random Attacks",
          "Random Movement",
          "Regeneration (5+)",
          "Stomp Attacks (D3+1)",
          "Terror",
          "Timmm-berrr!",
          "Too Horrible to Die",
          "Unbreakable",
          "Warpstone Spikes",
        ],
        equipment: ["Warpstone claws", "mutated hide"],
        troopType: ["Be"],
        magic: [],
        optionalRules: [],
      },
    ],
    "master-assassin-renegade": [
      {
        A: "4",
        I: "8",
        M: "6",
        S: "4",
        T: "4",
        W: "2",
        BS: "7",
        Ld: "7",
        WS: "8",
        Name: "Master Assassin",
        rules: [
          "Ambushers",
          "Dodge",
          "Eshin Infiltration",
          "Evasive",
          "Feigned Flight",
          "Fire & Flee",
          "Hidden",
          "Move Through Cover",
          "Poisoned Attacks",
          "Scurry Away",
          "Strike First",
          "Verminous Valour",
          "Warpstone Weapons",
        ],
        equipment: ["Hand weapon", "throwing weapons"],
        troopType: ["RI", "Ch"],
        magic: [],
        optionalRules: [],
      },
    ],
    "stormvermin-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Horde",
          "Regimental Unit",
          "Scurry Away",
          "Warband",
          "Warpstone Weapons",
        ],
        equipment: ["Hand weapons", "halberds", "heavy armour"],
        troopType: ["HI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "5",
          M: "5",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "4",
          Name: "Stormvermin",
          as: 5,
        },
        {
          A: "2",
          I: "5",
          M: "5",
          S: "3",
          T: "3",
          W: "1",
          BS: "3",
          Ld: "6",
          WS: "4",
          Name: "Fangleader",
          as: 5,
        },
      ],
    },
    "master-moulder-renegade": [
      {
        A: "2",
        I: "5",
        M: "6",
        S: "4",
        T: "4",
        W: "2",
        BS: "3",
        Ld: "7",
        WS: "5",
        Name: "Master Moulder",
        as: 6,
        rules: [
          "Close Order",
          "Horde",
          "Leader of the Pack",
          "Motley Crew",
          "Scurry Away",
          "Verminous Valour",
          "Warband",
        ],
        equipment: ["Hand weapon", "light armour"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
        optionalWeapons: ["Things-Catcher"],
      },
      {
        A: "1",
        I: "4",
        M: "6",
        S: "2",
        T: "3",
        W: "1",
        BS: "0",
        Ld: "3",
        WS: "2",
        Name: "Giant Rat",
        rules: [
          "Close Order",
          "Fight in Extra Rank",
          "Horde",
          "Scurry Away",
          "Warband",
        ],
        equipment: ["hand weapons"],
        troopType: ["WB"],
        magic: [],
        optionalRules: [],
      },
      {
        A: "3",
        I: "4",
        M: "6",
        S: "5",
        T: "4",
        W: "3",
        BS: "1",
        Ld: "5",
        WS: "4",
        Name: "Rat Ogre",
        as: 5,
        rules: [
          "Armour Bane (2)",
          "Close Order",
          "Fear",
          "Frenzy",
          "Horde",
          "Safe from Harm",
          "Scurry Away",
          "Warband",
        ],
        equipment: ["Hand weapons", "heavy armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: [],
      },
    ],
    "rat-ogres-renegade": {
      shared: {
        rules: [
          "Armour Bane (2)",
          "Close Order",
          "Fear",
          "Frenzy",
          "Horde",
          "Motley Crew",
          "Scurry Away",
          "Scurrying Masses",
          "Warband",
          "Warpstone Weapons",
        ],
        equipment: ["Hand weapons", "heavy armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "3",
          I: "4",
          M: "6",
          S: "5",
          T: "4",
          W: "3",
          BS: "1",
          Ld: "5",
          WS: "4",
          Name: "Rat Ogre",
          as: 5,
        },
        ...packLeaders(false),
      ],
    },
    "giant-rats-renegade": {
      shared: {
        rules: [
          "Fight in Extra Rank",
          "Horde",
          "Motley Crew",
          "Open Order",
          "Scurry Away",
          "Warband",
        ],
        equipment: ["hand weapons"],
        troopType: ["WB"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "4",
          M: "6",
          S: "3",
          T: "3",
          W: "1",
          BS: "0",
          Ld: "3",
          WS: "2",
          Name: "Giant Rat",
        },
        ...packLeaders(false),
      ],
    },
    "gutter-runners-renegade": {
      shared: {
        rules: [
          "Evasive",
          "Feigned Flight",
          "Fire & Flee",
          "Move Through Cover",
          "Poisoned Attacks",
          "Scouts",
          "Scurry Away",
          "Skirmishers",
        ],
        equipment: ["Two hand weapons"],
        troopType: ["RI"],
        magic: [],
        optionalRules: ["Ambushers", "Poisoned Attacks"],
      },
      stats: [
        {
          A: "1",
          I: "5",
          M: "6",
          S: "3",
          T: "3",
          W: "1",
          BS: "4",
          Ld: "7",
          WS: "4",
          Name: "Gutter Runner",
        },
        {
          A: "2",
          I: "5",
          M: "6",
          S: "3",
          T: "3",
          W: "1",
          BS: "5",
          Ld: "7",
          WS: "4",
          Name: "Assassin",
        },
      ],
    },
    "plague-censer-bearers-renegade": [
      {
        A: "2",
        I: "3",
        M: "5",
        S: "3",
        T: "4",
        W: "1",
        BS: "3",
        Ld: "5",
        WS: "3",
        Name: "Plague Censer Bearer",
        rules: [
          "Detachment",
          "Frenzy",
          "Hatred (all enemies)",
          "Plague Disciples",
          "Scurry Away",
          "Skirmishers",
          "Stubborn",
          "Warband",
        ],
        equipment: ["Hand weapons", "plague censers"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
      },
    ],
    "doomwheel-renegade": {
      shared: {
        crewed: true,
        rules: [
          "Close Order",
          "Crushing Bulk",
          "Immune to Psychology",
          "Impact Hits (D6+1)",
          "Large Target",
          "Random Attacks (Rats only)",
          "Random Movement",
          "Stomp Attacks (D3)",
          "Zzzzap!",
        ],
        troopType: ["HCh"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "-",
          I: "-",
          M: "3D6",
          S: "6",
          T: "5",
          W: "5",
          BS: "-",
          Ld: "-",
          WS: "-",
          Name: "Doomwheel",
          AS: "4",
          Stomps: "D3",
          "Impact-Hits": "D6+1",
          equipment: [],
        },
        {
          A: "1",
          I: "3",
          M: "-",
          S: "3",
          T: "-",
          W: "-",
          BS: "3",
          Ld: "7",
          WS: "3",
          Name: "Warlock (x1)",
          equipment: ["Hand weapon"],
        },
        {
          A: "2D6",
          I: "4",
          M: "-",
          S: "2",
          T: "-",
          W: "-",
          BS: "0",
          Ld: "5",
          WS: "2",
          Name: "Rats",
          equipment: ["hand weapon"],
        },
      ],
    },
    // Plague Monks: +Regimental Unit
    "plague-monks-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Frenzy",
          "Horde",
          "Regimental Unit",
          "Scurry Away",
          "Warband",
        ],
        equipment: ["Hand weapons"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "3",
          M: "5",
          S: "3",
          T: "4",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "3",
          Name: "Plague Monk",
        },
        {
          A: "2",
          I: "3",
          M: "5",
          S: "3",
          T: "4",
          W: "1",
          BS: "3",
          Ld: "5",
          WS: "3",
          Name: "Plague Deacon",
        },
      ],
    },
    "skaven-dregs-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Cornered Rats",
          "Expendable",
          "Horde",
          "Levies",
          "Loner",
          "Scurry Away",
        ],
        equipment: ["Hand weapons"],
        troopType: ["RI"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "1",
          I: "4",
          M: "5",
          S: "3",
          T: "3",
          W: "1",
          BS: "2",
          Ld: "2",
          WS: "2",
          Name: "Dreg-rat",
        },
        ...packLeaders(true),
      ],
    },
  },

  specialRules: [
    {
      id: "scurry away",
      displayName: "Scurry Away",
      description:
        "This model has a +1 modifier to the result of any Flee roll.",
      phases: ["declare-charges"],
    },
    {
      id: "verminous valour",
      displayName: "Verminous Valour",
      description:
        'A model with this special rule may voluntarily "retire" during the Combat phase if joined to a unit with US 10+, not in a challenge, and before attacks are allocated. The unit may still use this character\'s Leadership. In subsequent turns, the model may return to a fighting rank before challenges are issued.',
      phases: ["choose-fight"],
    },
    {
      id: "expendable-renegade",
      displayName: "Expendable",
      aliases: ["Expendable {renegade}"],
      description:
        "If all friendly Skaven models engaged in a combat have this rule, friendly Skaven units may target the engaged enemy during the Shooting Phase. Failed To Hit rolls are rolled To Wound against a friendly Expendable unit chosen by the opponent.",
      phases: ["shoot"],
    },
    {
      id: "pushed into battle",
      displayName: "Pushed Into Battle",
      description:
        "This model (Heavy Chariot) may join a unit of Infantry with Unit Strength 10+. When it does, it must be placed in the centre of the front rank and loses the Lumbering rule. Only one such model may join each unit.",
      phases: [],
    },
    {
      id: "scurrying masses",
      displayName: "Scurrying Masses",
      fight: "left out",
      description:
        "Whilst within 3\" of a friendly Skaven unit, this unit may add a positive modifier to its Leadership equal to that unit's current Rank Bonus (max Ld 10). Cannot combine with Warband or Inspiring Presence.",
      phases: [],
    },
    {
      id: "blessings of the horned rat",
      displayName: "Blessings of the Horned Rat",
      description:
        "This model has a 5+ Ward save against any wounds suffered. Any unit joined by the Screaming Bell gains the Stubborn special rule.",
      phases: [],
      ward: "5+",
      wardCoversRider: true,
    },
    {
      id: "tolling the bell",
      displayName: "Tolling the Bell",
      phases: [
        {
          subPhaseId: "command",
          yourTurnOnly: true,
          description:
            "You may ring the bell. Roll 2D6. A double, except 1-1 and 6-6, also causes Magical Backlash:",
          table: {
            dice: "2D6",
            rows: [
              {
                roll: "2",
                result: "Magical Backlash",
                effect:
                  'The Screaming Bell and every unit within 3" (friend or foe) suffer D3 wounds, AP -1.',
              },
              {
                roll: "3-4",
                result: "Emboldened",
                effect:
                  "Friendly units in its Command range may re-roll Leadership and Break tests until your next Start of Turn.",
              },
              {
                roll: "5-6",
                result: "Unholy Clamour",
                effect:
                  'Friendly units in its Command range when you declare charges this turn have +3" maximum charge range and may add D3 to their Charge roll.',
              },
              {
                roll: "7",
                result: "Deafening Peals",
                effect:
                  'Enemy models within 24" with Toughness 6+ suffer D3 wounds (armour saves as normal).',
              },
              {
                roll: "8-9",
                result: "Resonant Power",
                effect:
                  "Friendly Skaven Wizards in its Command range have +1 to Casting rolls this turn.",
              },
              {
                roll: "10-11",
                result: "Rapturous Ringing",
                effect:
                  "Friendly Skaven units in its Command range have Extra Attacks (+1) until your next Start of Turn.",
              },
              {
                roll: "12",
                result: "Sonorous Knell",
                effect:
                  "Each enemy unit in its Command range, fleeing or in combat too, takes a Leadership test. Failed: D3+3 wounds, no armour save.",
              },
            ],
          },
        },
      ],
    },
    {
      id: "great censer",
      displayName: "Great Censer",
      description:
        'Stomp Attacks made by a Plague Furnace have AP -2. Whilst within 6", enemy units suffer -1 to their Toughness (min 1).',
      phases: ["choose-fight"],
    },
    {
      id: "crushing bulk",
      displayName: "Crushing Bulk",
      description:
        "Stomp Attacks made by the Doomwheel have AP -2. The first time an enemy unit suffers Impact Hits from this model, the enemy becomes Disrupted until end of Combat phase.",
      phases: ["choose-fight"],
      fight: { on: "stomp", ap: 1 },
    },
    {
      id: "abominable attacks",
      displayName: "Abominable Attacks",
      description:
        'Instead of attacking normally, may choose: Feed (single model in base contact, D3 auto-wounds, no armour save) or Avalanche of Flesh (3" blast, S6 AP-2 hits on all models under template).',
      phases: ["choose-fight"],
    },
    {
      id: "warpstone spikes",
      displayName: "Warpstone Spikes",
      description:
        "Impact Hits made by a Hell Pit Abomination have AP -2 and Magical Attacks.",
      phases: ["choose-fight"],
      fight: { on: "impact", ap: 2, magical: true },
    },
    {
      id: "warpstone weapons",
      displayName: "Warpstone Weapons",
      description:
        "A single ordinary hand weapon carried by this model has the Magical Attacks special rule and AP -1. Does not apply if using two hand weapons or any other weapon.",
      phases: ["choose-fight"],
      // never its mount's
      riderOnly: true,
      fight: { on: "rider", with: "hand weapon", ap: 1, magical: true },
    },
    {
      id: "poisoned wind",
      displayName: "Poisoned Wind",
      fight: "left out",
      description:
        "When rolling To Wound, 5+ always succeeds regardless of Toughness. No armour save permitted (Ward and Regeneration saves allowed). Models with this rule are immune to it.",
      phases: [],
    },
    {
      id: "cloud of flies",
      displayName: "Cloud of Flies",
      description:
        "Any enemy model directing attacks against this character during the Combat phase suffers -1 To Hit.",
      phases: ["choose-fight"],
    },
    {
      id: "cornered rats",
      displayName: "Cornered Rats",
      description:
        'If this unit breaks and flees, it is destroyed. If 10+ models, every unit within 2D6" suffers D3 S3 hits (+1 per 5 models over 5, max +3). Engaged opponents may overrun.',
      phases: ["choose-fight"],
    },
    {
      id: "life is cheap",
      displayName: "Life is Cheap",
      description:
        "If not in base contact with an enemy, may target any enemy within range even if engaged in combat. Failed To Hit rolls are rolled To Wound against a friendly unit in the combat chosen by the opponent.",
      phases: ["shoot"],
    },
    {
      id: "zzzzap!",
      displayName: "Zzzzap!",
      description:
        "Each Shooting phase (even in combat), automatically shoots 3 Warp Lightning Bolts at nearest unit (friend or foe). Controlling player may prevent by passing a Ld test. On Misfire, consult Doomwheel Mishap chart.",
      phases: ["shoot"],
    },
    {
      id: "eshin infiltration",
      displayName: "Eshin Infiltration",
      description:
        'When a friendly Night Runner or Gutter Runner unit with Ambushers arrives from reserve, it may be placed completely within 12" of this revealed Master Assassin and not within 6" of the enemy, instead of entering as reinforcements. It cannot charge that turn and counts as having moved. Not while hidden.',
      phases: ["remaining-moves"],
    },
    {
      id: "hidden-skaven",
      displayName: "Hidden",
      aliases: ["Hidden {skaven}"],
      description:
        "Not placed at deployment. Hidden in a friendly Skaven infantry unit with US 10+. Revealed during any Start of Turn or start of any Combat phase. If host unit is destroyed or flees before reveal, this model is removed.",
      phases: ["start-of-turn"],
    },
    {
      id: "dodge-skaven",
      displayName: "Dodge",
      aliases: ["Dodge {skaven}", "Dodge {renegade}"],
      description: "This model has a 5+ Ward Save.",
      phases: [],
    },
    {
      id: "warlock optics",
      displayName: "Warlock Optics",
      description: "+1 Ballistic Skill and the Ignores Cover rule.",
      phases: ["shoot"],
      yourTurnOnly: true,
    },
    {
      id: "leader of the pack",
      displayName: "Leader of the Pack",
      description:
        "Only part of a unit of Dregs, Rat Ogres or Giant Rats, and may be placed behind the front rank. A Master Moulder may move through the ranks like a character and issue/accept challenges outside the fighting rank.",
      phases: ["choose-fight"],
    },
    {
      id: "plague disciples",
      displayName: "Plague Disciples",
      description: "As a detachment, only for a regiment of Plague Monks.",
      phases: [],
    },
  ],

  spells: {
    "horned-rat-renegade": {
      name: "Lore of the Horned Rat",
      faction: "Skaven",
      signatureOnly: true,
      spells: [
        {
          num: "S",
          name: "Skitterleap",
          type: "conveyance",
          cv: "7+",
          range: '18"',
        },
        {
          num: "S",
          name: "Warp Lightning",
          type: "magic-missile",
          cv: "9+",
          range: '18"',
        },
        {
          num: "S",
          name: "Cloud of Corruption",
          type: "magical-vortex",
          cv: "9+",
          range: '9"',
        },
      ],
    },
  },

  magicItems: [
    {
      name: "The Fellblade",
      type: "weapon",
      points: 100,
      effect:
        "S+3, Magical Attacks, Multiple Wounds (D3), Poisoned Attacks. No Armour, Ward or Regeneration saves permitted. During Command sub-phase, roll D6: on 1-2, wielder suffers 1 wound (no armour save, Ward/Regen allowed).",
      rules: ["Magical Attacks", "Multiple Wounds (D3)", "Poisoned Attacks"],
      notes: ["No armour, Ward or Regeneration saves."],
      phases: ["combat"],
    },
    {
      name: "Weeping Blade",
      type: "weapon",
      points: 40,
      effect: "AP -2, Magical Attacks, Multiple Wounds (D3), Poisoned Attacks.",
      rules: ["Magical Attacks", "Multiple Wounds (D3)", "Poisoned Attacks"],
      phases: ["combat"],
    },
    {
      name: "Blade of Nurglitch",
      type: "weapon",
      points: 15,
      effect:
        "S+1, Magical Attacks. Any enemy suffering unsaved wounds must pass a Toughness test or suffer -1T (min 1) for the rest of the game.",
      rules: ["Magical Attacks"],
      notes: [
        "A model it wounds tests Toughness or has -1 Toughness for the game.",
      ],
      phases: ["combat"],
    },
    {
      name: "Death Globe",
      type: "enchanted-item",
      points: 25,
      singleUse: true,
      effect:
        'Single use. Range 9", Move & Shoot, Quick Shot, Poisoned Wind. May target a specific model. On hit, centre 3" blast over target — all models under template risk being hit.',
      phases: ["shooting"],
    },
    {
      name: "Warpstone Armour",
      type: "armour",
      points: 15,
      effect:
        "Heavy armour. May be purchased and worn even without an armour option. A Wizard may wear this without penalty.",
      phases: ["passive"],
      armourBase: 5,
    },
    {
      name: "Cautious Shield",
      type: "armour",
      points: 20,
      effect:
        "Shield. May wield with two hands when combat is chosen — improves armour value by 3 but Attacks reduced to 0 until end of Combat phase.",
      phases: ["combat"],
    },
    {
      name: "Shadow Magnet",
      type: "talisman",
      points: 40,
      effect:
        "Any enemy targeting the bearer or their unit during the Shooting phase suffers an additional -1 To Hit.",
      phases: ["shooting"],
    },
    {
      name: "Warpstone Amulet",
      type: "talisman",
      points: 35,
      effect:
        "4+ Ward save against wounds caused by non-magical enemy attacks.",
      phases: ["passive"],
    },
    {
      name: "Storm Banner",
      moves: true,
      type: "banner",
      points: 75,
      singleUse: true,
      effect:
        "Single use. Activate in Command sub-phase. For this turn and next: no Fly, missile range halved, war machines cannot shoot.",
      phases: ["strategy"],
      subPhases: ["command"],
      yourTurnOnly: true,
    },
    {
      name: "Grand Banner of Superiority",
      type: "banner",
      points: 40,
      effect: "Unit claims +D3 additional combat result points.",
      phases: ["combat"],
      combatResNote: "+D3",
    },
    {
      name: "Dwarf Hide Banner",
      fight: "left out",
      type: "banner",
      points: 40,
      effect: "Unit gains Hatred (Dwarfs) and Stubborn.",
      phases: ["passive"],
    },
    {
      name: "Banner of Verminous Scurrying",
      type: "banner",
      points: 35,
      effect: "Unit gains the Swiftstride special rule.",
      phases: ["passive"],
    },
    {
      name: "Plague Banner",
      type: "banner",
      points: 30,
      singleUse: true,
      effect:
        "Plague Monks only. Single use. Activate at start of Combat phase. All Plague Monk models re-roll failed To Hit and To Wound rolls for the remainder of the phase.",
      phases: ["combat"],
    },
    {
      name: "Brass Orb",
      type: "enchanted-item",
      points: 50,
      singleUse: true,
      effect:
        "Single use. Instead of attacking in combat, toss at a single engaged model. Roll To Hit. If successful, target makes an Initiative test — if failed, removed as a casualty.",
      phases: ["combat"],
    },
    {
      name: "Skalm",
      type: "enchanted-item",
      points: 35,
      singleUse: true,
      effect:
        "Single use. During Command sub-phase, recover D3 Wounds and gain +1T until next Start of Turn.",
      phases: ["strategy"],
      subPhases: ["command"],
      yourTurnOnly: true,
    },
    {
      name: "Skavenbrew",
      type: "enchanted-item",
      points: 20,
      singleUse: true,
      effect:
        "Single use. Warlords/Chieftains only. During Command sub-phase, if not in combat, pass a Ld test to give character and joined unit Frenzy until next Start of Turn.",
      phases: ["strategy"],
      subPhases: ["command"],
      yourTurnOnly: true,
    },
    {
      name: "Warp Condenser",
      type: "arcane-item",
      points: 50,
      effect:
        'Dispel range +3". +1 to Casting rolls for Magic Missile spells. May re-roll Miscast table result.',
      phases: ["strategy", "shooting"],
    },
    {
      name: "Storm Daemon",
      type: "arcane-item",
      points: 40,
      effect:
        "Bearer can cast Warp Lightning (Lore of the Horned Rat) as a Bound spell, Power Level 2.",
      // the draft's Casting Value
      boundSpell: { spell: "Warp Lightning", cv: "9+", powerLevel: 2 },
      phases: ["passive"],
    },
    {
      name: "Warpstone Tokens",
      type: "arcane-item",
      points: 15,
      singleUse: true,
      effect:
        "Single use each. Before a Casting roll, consume a token to add D3 to the roll. Then roll D6 — on a 1, the Wizard loses 1 Wound.",
      phases: ["strategy"],
    },
  ],
  ranged_weapons: {
    "billowing death": {
      name: "Billowing Death",
      s: "—",
      ap: "—",
      rules: ["Breath Weapon", "Magical Attacks"],
      notes: [
        "Models hit take a Toughness test: failed = a wound, no armour save.",
      ],
      range: "Template",
      noBS: true,
    },
    "plagueclaw catapult": {
      name: "Plagueclaw Catapult",
      s: "2(4)",
      ap: "-3",
      rules: ["Bombardment", "Cumbersome", "Move or Shoot", "Indirect Fire"],
      notes: [
        'Stone thrower, 5" template, Skaven Misfire table. Natural 6s always wound. A unit taking wounds must take a Panic test.',
      ],
      range: '12"-72"',
      noBS: true,
    },
    "warp lightning bolt": {
      name: "Warp Lightning Bolt",
      range: '18"',
      s: "Artillery dice",
      ap: "-3",
      noBS: true,
      rules: ["Magical Attacks", "Multiple Wounds (D3)", "Zzzzap!"],
    },
    doomrocket: {
      name: "Doomrocket",
      range: '36"',
      s: "5(10)",
      ap: "-2",
      noBS: true,
      rules: ["Bombardment", "Multiple Wounds (D3+1)", "Indirect Fire"],
      notes: [
        'One use. Stone thrower, 5" template, Skaven Misfire table; Multiple Wounds only on the model under the central hole.',
      ],
    },
  },
  combat_weapons: {
    "plague censer": {
      name: "Plague Censer",
      s: "S+2",
      ap: "-1",
      rules: ["Poisoned Attacks", "Requires Two Hands"],
      notes: [
        "Strength bonus only against models it charged this turn. Re-roll To Wound rolls of a natural 1.",
      ],
      fight: { charging: ["s"], rerollWounds: "ones" },
    },
  },
};

export default SUPPLEMENT;
