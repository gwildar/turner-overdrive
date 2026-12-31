/**
 * Ogre Kingdoms Renegades supplement data.
 * Draft v1.5.2.2 — community supplement.
 */
import { legacyWith } from "./legacy-with.js";

// the draft's Ogre Kingdoms Charge in place of the legacy Ogre Charge
const OK_CHARGE = { replace: { "Ogre Charge": "Ogre Kingdoms Charge" } };

// what a Tyrant or Bruiser has on foot only
const ON_FOOT = ["impact hits", "bull charge", "ogre-kingdoms-charge"];

// a Thundertusk always has it (until the final), a Stonehorn as an option
const CREW = {
  A: "3",
  I: "2",
  M: "-",
  S: "4",
  T: "-",
  W: "-",
  BS: "3",
  Ld: "7",
  WS: "3",
  Name: "Ogre Crew",
  equipment: ["Hand weapon", "harpoon launcher"],
};
const OPTIONAL_CREW = { ...CREW, byOption: "Ogre Crew" };

/**
 * A legacy character's mount, changed, with a crew
 * @param {import("../types").UnitProfile} crew
 * @param {string} key - the legacy mount's
 * @param {import("./legacy-with.js").UnitChanges} changes
 */
const crewedBy = (crew, key, changes) => [
  .../** @type {import("../types").UnitProfile[]} */ (legacyWith(key, changes)),
  crew,
];

/** @type {import("../types").Supplement} */
const SUPPLEMENT = {
  units: {
    // Hunter: Ogre Kingdoms Charge replaces Ogre Charge, +Ogre Club, Vanguard standard (not optional)
    "hunter-renegade": legacyWith("hunter", {
      replace: { "Ogre Charge": "Ogre Kingdoms Charge" },
      add: ["Ogre Club", "Vanguard"],
      optionalRules: ["Ambushers", "Scouts"],
      fields: {
        // as its rule: a mounted Hunter has the mount's instead
        "Impact-Hits": undefined,
        lostWhenMounted: [
          "impact hits",
          "ogre-kingdoms-charge",
          "move through cover",
          "running with the pack",
        ],
      },
    }),
    // Firebelly: Ogre Kingdoms Charge replaces Ogre Charge
    "firebelly-renegade": legacyWith("firebelly", OK_CHARGE),
    // Butcher: Ogre Kingdoms Charge replaces Ogre Charge
    "butcher-renegade": legacyWith("butcher", OK_CHARGE),
    // Slaughtermaster: Ogre Kingdoms Charge replaces Ogre Charge
    "slaughtermaster-renegade": legacyWith("slaughtermaster", OK_CHARGE),
    // Gnoblar Trappers: +Entourage
    "gnoblar-trappers-renegade": legacyWith("gnoblar-trappers", {
      add: ["Entourage"],
    }),
    // Tyrant/Bruiser: "Ogre Kingdoms Charge" replaces "Ogre Charge", +Ogre Club
    "tyrant-renegade": [
      {
        A: "5",
        I: "5",
        M: "6",
        S: "5",
        T: "5",
        W: "5",
        BS: "4",
        Ld: "9",
        WS: "6",
        AS: "6",
        Name: "Tyrant",
        as: 6,
        lostWhenMounted: ON_FOOT,
        rules: [
          "Armour Bane (1)",
          "Bull Charge",
          "Fear",
          "Impact Hits (2)",
          "Ogre Club",
          "Ogre Kingdoms Charge",
        ],
        equipment: ["Hand weapon", "light armour"],
        troopType: ["MI", "Ch"],
        magic: [],
        optionalRules: [],
        optionalWeapons: ["Ironfist", "Ogre Pistol", "Brace of Ogre Pistols"],
      },
    ],
    "bruiser-renegade": [
      {
        A: "4",
        I: "4",
        M: "6",
        S: "5",
        T: "5",
        W: "4",
        BS: "3",
        Ld: "8",
        WS: "5",
        AS: "6",
        Name: "Bruiser",
        as: 6,
        lostWhenMounted: ON_FOOT,
        rules: [
          "Armour Bane (1)",
          "Bull Charge",
          "Fear",
          "Impact Hits (2)",
          "Ogre Club",
          "Ogre Kingdoms Charge",
        ],
        equipment: ["Hand weapon", "light armour"],
        troopType: ["MI", "Ch"],
        magic: [],
        optionalRules: [],
        optionalWeapons: ["Ironfist", "Ogre Pistol", "Brace of Ogre Pistols"],
      },
    ],

    // Ogre Bulls: +Ogre Kingdoms Charge, +Ravenous Hunger, +Ogre Club
    "ogre-bulls-renegade": {
      shared: {
        rules: [
          "Armour Bane (1)",
          "Close Order",
          "Fear",
          "Impact Hits (1)",
          "Ogre Club",
          "Ogre Kingdoms Charge",
          "Ravenous Hunger",
        ],
        equipment: ["Hand weapons", "light armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: ["Look-out Gnoblar"],
      },
      stats: [
        {
          A: "3",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "2",
          Ld: "7",
          WS: "3",
          AS: "6",
          Name: "Ogre",
          as: 6,
          "Impact-Hits": "1",
        },
        {
          A: "4",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "2",
          Ld: "7",
          WS: "3",
          Name: "Crusher",
        },
      ],
    },

    // Ironguts: +Ogre Kingdoms Charge, +Ravenous Hunger
    "ironguts-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Fear",
          "Impact Hits (1)",
          "Ogre Kingdoms Charge",
          "Ravenous Hunger",
        ],
        equipment: ["Hand weapons", "great weapons", "heavy armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: ["Look-out Gnoblar", "Veteran"],
      },
      stats: [
        {
          A: "3",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "2",
          Ld: "8",
          WS: "3",
          AS: "5",
          Name: "Irongut",
          as: 5,
        },
        {
          A: "4",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "2",
          Ld: "8",
          WS: "3",
          Name: "Gutlord",
        },
      ],
    },

    // Leadbelchers: -Close Order +Open Order, +Ogre Kingdoms Charge, +Ogre Club, +Ravenous Hunger
    "leadbelchers-renegade": {
      shared: {
        rules: [
          "Fear",
          "Impact Hits (1)",
          "Ogre Club",
          "Ogre Kingdoms Charge",
          "Open Order",
          "Ravenous Hunger",
        ],
        equipment: ["Hand weapons", "leadbelcher guns", "light armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: ["Veteran"],
      },
      stats: [
        {
          A: "3",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "3",
          Ld: "7",
          WS: "3",
          AS: "6",
          Name: "Leadbelcher",
          as: 6,
          "Impact-Hits": "1",
        },
        {
          A: "4",
          I: "2",
          M: "6",
          S: "4",
          T: "4",
          W: "3",
          BS: "4",
          Ld: "7",
          WS: "3",
          Name: "Thunderfist",
        },
      ],
    },

    // Maneaters: +Ogre Kingdoms Charge, +Ogre Club, Veteran standard (not optional)
    "maneaters-renegade": {
      shared: {
        rules: [
          "Close Order",
          "Fear",
          "Impact Hits (1)",
          "Motley Crew",
          "Ogre Club",
          "Ogre Kingdoms Charge",
          "Veteran",
        ],
        equipment: ["Hand weapons", "Ogre pistol", "light armour"],
        troopType: ["MI"],
        magic: [],
        optionalRules: [
          "Look-out Gnoblar",
          "Immune to Psychology",
          "Poisoned Attacks",
          "Stubborn",
          "Vanguard",
          "Scouts",
          "Move Through Cover",
          "Swiftstride",
        ],
      },
      stats: [
        {
          A: "4",
          I: "3",
          M: "6",
          S: "5",
          T: "4",
          W: "3",
          BS: "4",
          Ld: "8",
          WS: "4",
          AS: "6",
          Name: "Maneater",
          as: 6,
          "Impact-Hits": "1",
        },
        {
          A: "5",
          I: "3",
          M: "6",
          S: "5",
          T: "4",
          W: "3",
          BS: "4",
          Ld: "8",
          WS: "4",
          Name: "Maneater Captain",
        },
      ],
    },

    // Yhetees: +Ravenous Hunger
    "yhetees-renegade": {
      shared: {
        rules: [
          "Armoured Hide (1)",
          "Fear",
          "Flammable",
          "Loner",
          "Move Through Cover",
          "Numbing Chill",
          "Open Order",
          "Ravenous Hunger",
          "Swiftstride",
        ],
        equipment: ["Grimfrost weapons"],
        troopType: ["MI"],
        magic: [],
        optionalRules: ["Scouts", "Vanguard"],
      },
      stats: [
        {
          A: "3",
          I: "4",
          M: "7",
          S: "5",
          T: "4",
          W: "3",
          BS: "0",
          Ld: "7",
          WS: "3",
          Name: "Yhetee",
        },
        {
          A: "4",
          I: "4",
          M: "7",
          S: "5",
          T: "4",
          W: "3",
          BS: "0",
          Ld: "7",
          WS: "3",
          Name: "Greyback",
        },
      ],
    },

    // Mournfang Cavalry: +Ogre Club
    "mournfang-cavalry-renegade": {
      shared: {
        rules: [
          "Armoured Hide (1)",
          "Close Order",
          "Fear",
          "Impact Hits (D3)",
          "Mournfang Charge",
          "Ogre Club",
          "Swiftstride",
        ],
        equipment: ["Hand weapons", "light armour", "Monstrous tusks"],
        troopType: ["MCa"],
        magic: [],
        optionalRules: [],
        optionalWeapons: ["Ironfists", "Brace of Ogre Pistols"],
      },
      stats: [
        {
          A: "3",
          I: "2",
          M: "-",
          S: "4",
          T: "4",
          W: "4",
          BS: "2",
          Ld: "7",
          WS: "3",
          AS: "6",
          Name: "Ogre",
          as: 6,
          "Impact-Hits": "D3",
        },
        {
          A: "4",
          I: "2",
          M: "-",
          S: "4",
          T: "4",
          W: "4",
          BS: "2",
          Ld: "7",
          WS: "3",
          Name: "Crusher",
        },
        {
          A: "3",
          I: "2",
          M: "8",
          S: "5",
          T: "-",
          W: "-",
          BS: "-",
          Ld: "-",
          WS: "3",
          Name: "Mournfang",
          rules: ["Armour Bane (1)"],
        },
      ],
    },

    // Gorger: W4→W5, -Close Order +Open Order, +Armoured Hide (2), -Killing Blow
    "gorger-renegade": [
      {
        A: "4",
        I: "2",
        M: "6",
        S: "5",
        T: "5",
        W: "5",
        BS: "0",
        Ld: "8",
        WS: "3",
        AS: "6",
        Name: "Gorger",
        as: 6,
        rules: [
          "Ambushers",
          "Armoured Hide (2)",
          "Fear",
          "Frenzy",
          "Open Order",
          "Ravenous Hunger",
          "Regeneration (6+)",
          "Swiftstride",
          "Unbreakable",
        ],
        equipment: ["Wicked claws", "distensible jaw", "light armour"],
        troopType: ["MCr"],
        magic: [],
        optionalRules: ["Scouts", "Vanguard"],
      },
    ],

    // Thundertusk Riders: -Swiftstride, +Strike Last, +Smooth Ride, +Ogre Club, Stomp D3+1
    "thundertusk-riders-renegade": {
      shared: {
        crewed: true,
        rules: [
          "Close Order",
          "First Charge",
          "Howdah",
          "Impact Hits (D3)",
          "Large Target",
          "Numbing Chill",
          "Ogre Club",
          "Smooth Ride",
          "Stomp Attacks (D3+1)",
          "Strike Last",
          "Terror",
        ],
        troopType: ["Be"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "4",
          I: "2",
          M: "6",
          S: "6",
          T: "6",
          W: "6",
          BS: "-",
          Ld: "-",
          WS: "3",
          AS: "5",
          Name: "Thundertusk",
          Stomps: "D3+1",
          weapons: ["great tusks"],
          equipment: ["Great tusks", "Sphere of Frost-wreathed Ice"],
        },
        {
          A: "4",
          I: "2",
          M: "-",
          S: "4",
          T: "-",
          W: "-",
          BS: "3",
          Ld: "7",
          WS: "3",
          Name: "Ogre Beast Rider",
          equipment: ["Hand weapon", "chaintrap"],
        },
        CREW,
      ],
    },

    // Stonehorn Riders: +Ogre Club (already has Howdah in core)
    "stonehorn-riders-renegade": {
      shared: {
        crewed: true,
        rules: [
          "Armour Bane (2, Stonehorn only)",
          "Close Order",
          "First Charge",
          "Howdah",
          "Impact Hits (D6+1)",
          "Large Target",
          "Ogre Club",
          "Stomp Attacks (D3)",
          "Stone Skeleton",
          "Swiftstride",
          "Terror",
          "Thunderous Charge",
        ],
        troopType: ["Be"],
        magic: [],
        optionalRules: [],
      },
      stats: [
        {
          A: "4",
          I: "2",
          M: "7",
          S: "6",
          T: "6",
          W: "6",
          BS: "-",
          Ld: "-",
          WS: "3",
          AS: "4",
          Name: "Stonehorn",
          "Impact-Hits": "D6+1",
          weapons: ["horns of stone"],
          equipment: ["Horns of stone"],
        },
        {
          A: "4",
          I: "2",
          M: "-",
          S: "4",
          T: "-",
          W: "-",
          BS: "3",
          Ld: "7",
          WS: "3",
          Name: "Ogre Beast Rider",
          equipment: ["Hand weapon", "chaintrap"],
        },
        OPTIONAL_CREW,
      ],
    },

    // the beasts as a character's mount: Howdah, so a Toughness and 5 Wounds
    // of their own
    "stonehorn-renegade": crewedBy(OPTIONAL_CREW, "stonehorn", {
      add: ["Howdah", "Ogre Club", "Stomp Attacks (D3)"],
      fields: { T: "6", W: "5", Stomps: "D3" },
    }),
    "thundertusk-renegade": crewedBy(CREW, "thundertusk", {
      remove: ["Swiftstride"],
      replace: { "Stomp Attacks (3)": "Stomp Attacks (D3+1)" },
      add: ["Howdah", "Ogre Club", "Smooth Ride", "Strike Last"],
      fields: {
        T: "6",
        W: "5",
        Stomps: "D3+1",
        equipment: [
          "Great tusks",
          "Sphere of Frost-wreathed Ice",
          "heavy armour",
        ],
      },
    }),
  },

  specialRules: [
    {
      id: "smooth ride",
      displayName: "Smooth Ride",
      description: "Ignores the To Hit modifier for Moving and Shooting.",
      phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    },
    {
      id: "ogre-kingdoms-charge",
      displayName: "Ogre Kingdoms Charge",
      aliases: ["ogre kingdoms charge"],
      description:
        "The Strength and AP of Impact Hits are improved by the unit's current Rank Bonus (or the joined unit's Rank Bonus for characters). In addition, if a unit makes a Charge move of 6\" or more following a Charge roll that includes one or more natural 6s, all models gain Impact Hits (1) and treat low linear obstacles as open ground during the turn they charge.",
      phases: ["declare-charges", "choose-fight"],
    },
    {
      id: "ogre-club",
      displayName: "Ogre Club",
      aliases: ["ogre club"],
      description:
        "A hand weapon carried by this model has an AP of -1. Only applies to a single non-magical hand weapon. Ceases to apply if using an Ironfist or any other weapon.",
      phases: ["choose-fight"],
      fight: { on: "rider", with: "hand weapon", ap: 1 },
    },
    {
      id: "deluge-of-sharp-instruments",
      displayName: "Deluge of Sharp Instruments",
      aliases: ["deluge of sharp instruments"],
      description:
        "If a natural 6 is rolled when making a roll To Wound with this weapon, enemy models whose troop type is regular infantry, heavy infantry, light cavalry, heavy cavalry or war beasts are not permitted an armour or Regeneration save.",
      phases: ["shoot"],
    },
    {
      id: "entourage",
      displayName: "Entourage",
      description:
        "A unit of Gnoblar Trappers within Command Range of a non-fleeing Hunter may use the Hunter's Leadership instead of their own.",
      phases: [],
    },
    {
      id: "ravenous hunger",
      displayName: "Ravenous Hunger",
      chargeMod: { range: 0, tag: "Ravenous", color: "orange", order: 3 },
      description:
        "If most models in the unit have this rule, it may re-roll its Charge roll.",
      phases: ["declare-charges"],
      yourTurnOnly: true,
    },
    {
      id: "numbing chill",
      displayName: "Numbing Chill",
      description:
        "Enemy units engaged in combat with a model with this rule have Strike Last and -1 Weapon Skill (min 1).",
      phases: ["choose-fight"],
    },
    {
      id: "bull charge",
      displayName: "Bull Charge",
      description:
        "Impact Hits caused by this model (including its mount) have AP -1.",
      phases: ["choose-fight"],
      fight: { on: "impact", ap: 1 },
    },
    {
      id: "mournfang charge",
      displayName: "Mournfang Charge",
      description:
        'Impact Hits have Armour Bane (1) and AP -1. After a Charge move of 6"+ from a Charge roll with a natural 6, every model gains Impact Hits (1) and treats low linear obstacles as open ground that turn.',
      phases: ["declare-charges", "choose-fight"],
      fight: { on: "impact", ap: 1, onSix: { ap: 1 } },
    },
    {
      id: "running with the pack",
      displayName: "Running with the Pack",
      description:
        "A Hunter joining Sabretusks gains Swiftstride and the Sabretusks lose Impetuous; the unit may stay in Skirmish formation. While a Sabretusk remains, the Hunter can't be targeted by shooting and gets a Look Out, Sir! roll.",
      phases: ["shoot"],
    },
    {
      id: "blessings of the volcano god",
      displayName: "Blessings of the Volcano God",
      description:
        "May discard a random spell to learn Fireball instead (if it didn't already roll it). 4+ Ward save against wounds from Flaming Attacks.",
      phases: [],
      ward: "4+ (Flaming Attacks)",
    },
    {
      id: "traps and snares",
      displayName: "Traps & Snares",
      aliases: ["traps & snares"],
      description:
        'Any enemy model ending its move within 6" of a model with this rule (not fleeing or fighting another unit) takes a Dangerous Terrain test.',
      phases: ["remaining-moves", "compulsory-moves"],
      opponentOnly: true,
      fight: "none",
    },
  ],

  spells: {
    "great-maw-renegade": {
      name: "Lore of the Great Maw",
      faction: "Ogre Kingdoms",
      signatureOnly: true,
      spells: [
        {
          num: "S",
          name: "Toothcracker",
          type: "enchantment",
          cv: "7+/10+",
          range: '12"',
          effect:
            "Until your next Start of Turn: cast 7+: friendly unit +1 T; 10+: +2 T.",
          lasts: "next-start",
        },
        {
          num: "S",
          name: "Trollguts",
          type: "enchantment",
          cv: "7+/10+",
          range: '15"',
          effect:
            "Until your next Start of Turn: cast 7+: friendly unit Regeneration (6+); 10+: (5+).",
        },
      ],
    },
  },

  magicItems: [
    {
      name: "Tooth-Gnoblar",
      type: "arcane-item",
      points: 10,
      singleUse: true,
      effect:
        "Single use each. After making a Casting roll for a spell from the Lore of the Great Maw, apply a +1 modifier to the result. A model may only use one Tooth-Gnoblar per Casting roll.",
      phases: ["strategy"],
    },
    {
      name: "Beastkiller",
      type: "enchanted-item",
      points: 40,
      effect:
        "0-1 per army. Hunter only. Unless wielding a magic weapon, gains Monster Slayer (not its mount; not for shooting).",
      phases: ["combat"],
    },
    {
      name: "Mawseeker",
      type: "enchanted-item",
      points: 30,
      effect:
        "0-1 per army. +1 Toughness (including its mount). Subject to Stupidity.",
      phases: ["combat"],
      statMods: { T: 1 },
      gainsRules: ["stupidity"],
    },
    {
      name: "Wallcrusher",
      type: "enchanted-item",
      points: 30,
      effect:
        "Gains Impact Hits (1) (not its mount). It and any unit it joins treat low linear obstacles as open ground.",
      phases: ["combat"],
    },
    {
      name: "Mountaineater",
      type: "enchanted-item",
      points: 25,
      effect:
        "0-1 per army. Cannot be wounded by a To Wound roll of 2, whatever the Strength.",
      phases: ["combat"],
    },
    {
      name: "Giantbreaker",
      type: "enchanted-item",
      points: 20,
      effect:
        "+1 Strength (not its mount). Cannot refuse a challenge; neither it nor its unit can Flee as a charge reaction.",
      phases: ["combat"],
      strengthMod: "+1",
    },
    {
      name: "Kineater",
      type: "enchanted-item",
      points: 15,
      effect:
        "Characters only. Unless fleeing, friendly models within its Command range may re-roll failed Panic and Rally tests.",
      phases: ["strategy", "movement", "shooting", "combat"],
      subPhases: ["rally"],
    },
    {
      name: "Deathcheater",
      oncePerGame: true,
      type: "enchanted-item",
      points: 5,
      effect:
        "Once per game, make your opponent re-roll one To Wound roll against this model.",
      phases: ["combat"],
    },
    {
      name: "Thundermace",
      type: "weapon",
      points: 90,
      effect:
        'Instead of attacking normally, may make a Thunderstrike: place a 3" blast template over the centre of an engaged enemy unit (no To Hit roll); models under it risk being hit.',
      rules: [
        "Armour Bane (1)",
        "Magical Attacks",
        "Requires Two Hands",
        "Strike Last",
      ],
      notes: [
        'Instead of its attacks, it may make a Thunderstrike: a 3" blast template on an engaged enemy unit.',
      ],
      phases: ["combat"],
      s: "S+2",
      ap: "-2",
    },
    {
      name: "Gut Maw",
      type: "armour",
      points: 45,
      effect:
        "May be worn with other armour: improves the armour save by 1. Recovers a Wound for each unsaved wound it causes in a challenge.",
      phases: ["combat"],
      armourBase: 5,
      armourMod: -1,
    },
    {
      name: "Cathayan Jet Pendant",
      type: "talisman",
      points: 10,
      effect:
        "The bearer and any unit it joins have a 6+ Ward save against wounds from Magic Missiles, Magical Vortexes and Assailment spells.",
      phases: ["shooting"],
      ward: "6+ (spells)",
    },
    {
      name: "Dragonhide Banner",
      type: "banner",
      points: 75,
      effect:
        "The unit may re-roll To Hit rolls of a natural 1 and has the Numbing Chill rule.",
      phases: ["combat"],
    },
  ],
  ranged_weapons: {
    "scraplauncher catapult": {
      name: "Scraplauncher Catapult",
      range: '12"-48"',
      s: "3(4)",
      ap: "-(-2)",
      rules: [
        'Bombardment (5" blast)',
        "Cumbersome",
        "Deluge of Sharp Instruments",
        "Indirect Fire",
      ],
      noBS: true,
    },
    "harpoon launcher": {
      name: "Harpoon Launcher",
      range: '36"',
      s: "6",
      ap: "-2",
      rules: ["Cumbersome", "Multiple Wounds (2)"],
      notes: ["Through & Through", "+1 To Hit against Monsters."],
    },
    "leadbelcher gun (scatter shot)": {
      name: "Leadbelcher Gun (Scatter Shot)",
      range: '18"',
      s: "4",
      ap: "-1",
      rules: ["Armour Bane (2)"],
      notes: [
        "A hit causes D3 hits. Ignores penalties for moving and long range.",
      ],
    },
    "sphere of frost-wreathed ice": {
      name: "Sphere of Frost-wreathed Ice",
      range: '6"-24"',
      s: "3(6)",
      ap: "-1(-2)",
      noBS: true,
      rules: [
        "Bombardment",
        "Cumbersome",
        "Multiple Wounds (D3)",
        "Indirect Fire",
      ],
      notes: [
        "Shoots like a stone thrower with a 3\" template. Misfire: the model suffers a Wound and doesn't shoot. Multiple Wounds only on the model under the central hole.",
      ],
    },
  },
  combat_weapons: {
    ironfist: {
      name: "Ironfist (Smash)",
      s: "S",
      ap: "—",
      attacks: "+1",
      rules: ["Extra Attacks (+1)", "Requires Two Hands"],
      notes: [
        "Two profiles, chosen each round: Stab (S, AP -1) or Smash. Counts as a shield; used as a weapon it improves armour value by 1 more (max 3+).",
      ],
    },
  },
};

export default SUPPLEMENT;
