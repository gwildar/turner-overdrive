/**
 * Ogre Kingdoms Renegades supplement data.
 * Final v1.5.3.2.1: what it changes from the v1.5.2.2 draft, which gives the
 * rest.
 */
import draft from "./ok-renegade.js";
import { legacyWith, withRuleChanges } from "./legacy-with.js";

/** @typedef {import("./legacy-with.js").UnitChanges} UnitChanges */

/**
 * A unit as the draft has it, with the final's changes
 * @param {string} key - the draft's
 * @param {UnitChanges} changes
 */
const draftWith = (key, changes) =>
  withRuleChanges(draft.units?.[key], changes);

// every character has it now
const RAVENOUS = { add: ["Ravenous Hunger"] };
const LOST_WITH_MOUNT = ["impact hits", "bull charge", "ogre-kingdoms-charge"];
const MOUNTED = {
  ...RAVENOUS,
  fields: { lostWhenMounted: [...LOST_WITH_MOUNT, "ravenous hunger"] },
};
// a Thundertusk's crew is an option now
const CREW_OPTION = { "Ogre Crew": { byOption: "Ogre Crew" } };
const CLUB = { add: ["Ogre Club", "Ravenous Hunger"] };

/** @type {import("../types").Supplement} */
const SUPPLEMENT = {
  units: {
    "tyrant-renegade": draftWith("tyrant-renegade", MOUNTED),
    "bruiser-renegade": draftWith("bruiser-renegade", MOUNTED),
    "hunter-renegade": draftWith("hunter-renegade", {
      ...RAVENOUS,
      fields: {
        lostWhenMounted: [
          "impact hits",
          "ogre-kingdoms-charge",
          "move through cover",
          "running with the pack",
          "vanguard",
          "ravenous hunger",
        ],
      },
    }),
    "slaughtermaster-renegade": draftWith("slaughtermaster-renegade", CLUB),
    "butcher-renegade": draftWith("butcher-renegade", CLUB),
    "firebelly-renegade": draftWith("firebelly-renegade", CLUB),

    "leadbelchers-renegade": draftWith("leadbelchers-renegade", {
      optionalRules: ["Close Order", "Veteran"],
      fields: { optionReplaces: { "Close Order": ["open order"] } },
    }),
    "maneaters-renegade": draftWith("maneaters-renegade", {
      ...RAVENOUS,
      optionalRules: [
        "Ambushers",
        "Immune to Psychology",
        "Look-out Gnoblar",
        "Move Through Cover",
        "Poisoned Attacks",
        "Scouts",
        "Stubborn",
        "Vanguard",
      ],
      // the pistol is an option
      fields: { equipment: ["Hand weapons", "light armour"] },
    }),
    "yhetees-renegade": draftWith("yhetees-renegade", {
      remove: ["Armoured Hide (1)", "Flammable"],
      add: ["Furious Charge"],
      optionalRules: ["Ambushers", "Scouts", "Vanguard"],
      fields: { equipment: ["Grimfrost weapons", "light armour"], as: 6 },
    }),
    "mournfang-cavalry-renegade": draftWith("mournfang-cavalry-renegade", {
      optionalRules: ["First Charge"],
    }),
    "gorger-renegade": draftWith("gorger-renegade", {
      remove: ["Armoured Hide (2)"],
      fields: {
        equipment: ["Wicked claws", "distensible jaw", "heavy armour"],
        AS: undefined,
        as: 5,
      },
    }),
    "ironblaster-renegade": legacyWith("ironblaster", {
      add: ["Ogre Club (Leadbelcher only)"],
    }),

    "thundertusk-riders-renegade": draftWith("thundertusk-riders-renegade", {
      replace: { "Strike Last": "Thunderous Charge" },
      profiles: CREW_OPTION,
    }),
    "thundertusk-renegade": draftWith("thundertusk-renegade", {
      replace: { "Strike Last": "Thunderous Charge" },
      profiles: CREW_OPTION,
    }),
  },

  specialRules: [
    {
      id: "ogre-kingdoms-charge",
      displayName: "Ogre Kingdoms Charge",
      aliases: ["ogre kingdoms charge"],
      description:
        "Infantry: the unit's Rank Bonus (or that of the unit a character has joined) improves the Strength and AP of Impact Hits. A charge move of 3\" or more, with a natural 6 on the Charge or Pursuit roll, gives every model Impact Hits (1) for the turn, or +1 to the Impact Hits it has, and low linear obstacles are open ground.",
      phases: ["declare-charges", "choose-fight"],
    },
    {
      id: "mournfang charge",
      displayName: "Mournfang Charge",
      description:
        'Impact Hits have Armour Bane (1) and AP -1. A charge move of 3" or more, with a natural 6 on the Charge roll, gives every model +1 to its Impact Hits (or Impact Hits (1) if it has none) for the turn, and low linear obstacles are open ground.',
      phases: ["declare-charges", "choose-fight"],
      fight: { on: "impact", ap: 1, onSix: { ap: 1 } },
    },
    {
      id: "largely insignificant",
      displayName: "Largely Insignificant",
      joining: "unit",
      description:
        "Causes Panic tests only for friendly units that have this rule too. Only a character with this rule can join.",
      phases: [],
    },
    {
      // its own id: the abilities recorded on the Command step go by it
      id: "butcher's cauldron-v1.5.3.2.1",
      oncePerGame: true,
      displayName: "Butcher's Cauldron",
      aliases: ["butcher's cauldron", "butchers cauldron"],
      phases: [
        {
          subPhaseId: "choose-fight",
          description: "Has Impact Hits (D3+1), not Impact Hits (2).",
        },
        {
          subPhaseId: "command",
          yourTurnOnly: true,
          description:
            "Once per game, if not in combat, take a Leadership test on the character's own Leadership. Pass: until your next Start of Turn, it and its unit have Hatred (all enemies), Regeneration (5+) or Stubborn (your choice). Fail: it loses 1 Wound.",
        },
      ],
    },
    {
      id: "running with the pack",
      displayName: "Running with the Pack",
      description:
        "A Hunter with Sabretusks gains Swiftstride but loses Ravenous Hunger, and the Sabretusks lose Impetuous; the unit may stay in Skirmish formation. While a Sabretusk remains, the Hunter can't be targeted by shooting and gets a Look Out, Sir! roll.",
      phases: ["shoot"],
    },
    {
      id: "traps and snares",
      displayName: "Traps & Snares",
      aliases: ["traps & snares"],
      description:
        'An enemy model that ends its move within 6" of a unit with this rule takes a Dangerous Terrain test, unless the unit was fleeing or in combat when the phase started.',
      phases: ["remaining-moves", "compulsory-moves"],
      opponentOnly: true,
      fight: "none",
    },
  ],

  spells: {
    "great-maw-v1.5.3.2.1": {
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
            "Remains in Play. Cast 7+: friendly unit Regeneration (6+); 10+: (5+).",
          lasts: "dispelled",
        },
      ],
    },
  },

  magicItems: [
    {
      name: "Wallcrusher",
      type: "enchanted-item",
      points: 30,
      effect:
        "Gains Impact Hits (1), or +1 to the Impact Hits it has (not its mount). It and any unit it joins treat low linear obstacles as open ground.",
      phases: ["combat"],
    },
    {
      name: "Longstrider",
      type: "enchanted-item",
      points: 20,
      effect: "Infantry only. +2 Movement.",
      phases: ["movement"],
      subPhases: ["declare-charges", "remaining-moves"],
      yourTurnOnly: true,
      statMods: { M: 2 },
    },
    {
      name: "Thundermace",
      type: "weapon",
      points: 90,
      effect:
        'Instead of attacking normally, may make a Thunderstrike: place a 3" blast template over the centre of the target unit; models under it risk being hit.',
      rules: [
        "Armour Bane (1)",
        "Magical Attacks",
        "Requires Two Hands",
        "Strike Last",
      ],
      notes: [
        'Instead of its attacks, it may make a Thunderstrike: a 3" blast template over the target unit.',
      ],
      phases: ["combat"],
      s: "S+2",
      ap: "-2",
    },
    {
      name: "Bloodcleaver",
      type: "weapon",
      points: 30,
      effect:
        "Emissaries of the Great Maw only. If it causes one or more unsaved wounds in the Combat phase, the wielder recovers 1 Wound.",
      rules: ["Magical Attacks"],
      notes: ["If it causes an unsaved wound, the wielder heals 1 Wound."],
      phases: ["combat"],
      s: "S+1",
      ap: "-1",
    },
    {
      name: "Spangleshard",
      type: "talisman",
      points: 30,
      effect:
        "4+ Ward save against any wounds. A natural 1 on the save destroys it.",
      phases: ["combat", "shooting"],
      ward: "4+",
    },
    {
      name: "Grut's Sickle",
      type: "arcane-item",
      points: 40,
      effect:
        "Before a Casting roll, the bearer may add a D3 to it; a friendly model within 3\" then loses 1 Wound. The D3 can't cause a miscast or a perfect invocation.",
      phases: ["strategy"],
    },
    {
      name: "Dragonhide Banner",
      type: "banner",
      points: 80,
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
      notes: ["Front arc only."],
      noBS: true,
    },
    "leadbelcher gun (scatter shot)": {
      name: "Leadbelcher Gun (Scatter Shot)",
      range: '18"',
      s: "4",
      ap: "-1",
      rules: ["Armour Bane (1)", "Multiple Shots (D3)"],
      notes: ["No penalty for long range, Multiple Shots or moving."],
    },
    "cannon of the sky-titans (scatter shot)": {
      name: "Cannon of the Sky-Titans (Scatter Shot)",
      range: '12"',
      s: "4",
      ap: "-1",
      rules: ["Cumbersome", "Needs More Nails"],
      notes: ["Shoots like a cannon firing grapeshot. Front arc only."],
      noBS: true,
    },
  },
  combat_weapons: {
    "distensible jaw": {
      name: "Distensible Jaw",
      s: "S",
      ap: "—",
      rules: ["Killing Blow"],
      notes: [
        "One attack each turn. Heals 1 Wound for each unsaved wound it causes.",
      ],
      reservedAttacks: 1,
    },
  },
};

export default SUPPLEMENT;
