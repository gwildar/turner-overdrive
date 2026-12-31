/**
 * Dark Elves Renegades supplement data.
 * Final v1.5.3.2.1: what it changes from the v1.5.2.2 draft, which gives the
 * rest.
 */
import draft from "./de-renegade.js";
import { legacyWith, withRuleChanges } from "./legacy-with.js";

/**
 * A unit as the draft has it, with the final's changes
 * @param {string} key - the draft's
 * @param {import("./legacy-with.js").UnitChanges} changes
 */
const draftWith = (key, changes) =>
  withRuleChanges(draft.units?.[key], changes);

// a noble hates every enemy, and is no longer Murderous
const HATES_ALL = {
  remove: ["Murderous"],
  replace: { "Hatred (High Elves)": "Hatred (all enemies)" },
};
const NOT_MURDEROUS = { remove: ["Murderous"] };

// what both altars have, the Cauldron and the Shrine
const ALTAR_RULES = [
  "Close Order",
  "Elven Reflexes",
  "Impact Hits (D6+1)",
  "Large Target",
  "Magic Resistance (-1)",
  "Terror",
];

const CAULDRON_RULES = [
  ...ALTAR_RULES,
  "Altar of Khaine",
  // by id: a mount's rules find their Command ability by it
  "blessings of khaine-v1.5.3.2.1",
  "Frenzy",
  "Hatred (High Elves)",
  "Will of the Gods",
];

const SHRINE_RULES = [
  ...ALTAR_RULES,
  "Aura of Agony",
  "Impetuous",
  "Poisoned Attacks",
];

// its two profiles, ranged and combat; lists may still name the gaze it
// replaces
const STARE_NOTES = [
  "Wounds against Initiative, not Toughness. No armour saves.",
];
const STARE_SHOT = {
  name: "Bloodwrack Stare",
  range: '18"',
  s: "2",
  ap: "—",
  rules: [
    "Avert Your Gaze!",
    "Magical Attacks",
    "Move & Shoot",
    "Multiple Shots (D3)",
    "Quick Shot",
  ],
  notes: STARE_NOTES,
};
const STARE_IN_COMBAT = {
  name: "Bloodwrack Stare",
  s: "2",
  ap: "—",
  rules: ["Avert Your Gaze!", "Magical Attacks"],
  notes: STARE_NOTES,
  bonusAttacks: "D3",
};

const LASH_AND_BUCKLER = {
  name: "Lash & Buckler",
  s: "S",
  ap: "-1",
  rules: ["Armour Bane (1)", "Fight In Extra Rank"],
  notes: ["Counts as a hand weapon and a shield, and may Parry."],
  fight: { parries: ["lash & buckler"] },
};

/** @type {import("../types").Supplement} */
const SUPPLEMENT = {
  units: {
    "dark-elf-dreadlord-renegade": legacyWith("dark-elf-dreadlord", HATES_ALL),
    "dark-elf-master-renegade": legacyWith("dark-elf-master", HATES_ALL),
    "high-beastmaster-renegade": legacyWith("high-beastmaster", HATES_ALL),
    "sorceress-renegade": legacyWith("sorceress", NOT_MURDEROUS),
    "supreme-sorceress-renegade": legacyWith(
      "supreme-sorceress",
      NOT_MURDEROUS,
    ),
    "death-hag-renegade": draftWith("death-hag-renegade", {
      replace: { Loner: "Khainite" },
    }),
    "khainite-assassin-renegade": draftWith("khainite-assassin-renegade", {
      add: ["Ambushers", "Feint", "Khainite", "Scouts"],
    }),

    "dark-elf-warriors-renegade": legacyWith("dark-elf-warriors", {
      optionalRules: ["Shieldwall", "Veteran"],
    }),
    "black-ark-corsairs-renegade": draftWith("black-ark-corsairs-renegade", {
      optionalRules: ["Ambushers", "Skirmishers", "Veteran"],
      fields: { optionReplaces: { Skirmishers: ["open order"] } },
      profiles: { Reaver: { BS: "5" } },
    }),
    "black-guard-of-naggarond-renegade": draftWith(
      "black-guard-of-naggarond-renegade",
      { add: ["Drilled"], optionalRules: [] },
    ),
    "har-ganeth-executioners-renegade": legacyWith("har-ganeth-executioners", {
      add: ["Furious Charge", "Khainite"],
      optionalRules: ["Drilled"],
    }),
    "witch-elves-renegade": draftWith("witch-elves-renegade", {
      replace: { Loner: "Khainite", "Strike First": "Elven Reflexes" },
      add: ["Furious Charge", "Martial Prowess"],
    }),
    "sisters-of-slaughter-renegade": draftWith(
      "sisters-of-slaughter-renegade",
      {
        remove: ["Murderous"],
        replace: { "Strike First": "Elven Reflexes" },
        add: ["First Charge", "Martial Prowess"],
        fields: {
          equipment: ["Hand weapons", "lash & buckler (counts as a shield)"],
        },
        profiles: {
          "Sister of Slaughter": { S: "4" },
          Hag: { S: "4", Name: "Handmaiden of Shards" },
        },
      },
    ),
    "cold-one-knights-renegade": draftWith("cold-one-knights-renegade", {
      optionalRules: ["Drilled"],
    }),
    "dark-riders-renegade": legacyWith("dark-riders", {
      optionalRules: ["Fire & Flee", "Reserve Move", "Scouts"],
    }),

    "dark-pegasus-renegade": legacyWith("dark-pegasus", {
      fields: { frontArcOnly: true },
    }),

    // a unit of its own, or a Death Hag's mount
    "cauldron-of-blood-renegade": {
      shared: {
        crewed: true,
        rules: CAULDRON_RULES,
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
          T: "5",
          W: "5",
          BS: "-",
          Ld: "-",
          WS: "-",
          Name: "Cauldron of Blood",
          footprint: { files: 3, ranks: 4, anySize: true },
          "Impact-Hits": "D6+1",
          AS: "4",
          equipment: [],
        },
        {
          A: "1",
          I: "5",
          M: "-",
          S: "3",
          T: "-",
          W: "-",
          BS: "4",
          Ld: "8",
          WS: "4",
          Name: "Witch Elf Crew (x2)",
          rules: [
            ...CAULDRON_RULES,
            "Furious Charge",
            "Murderous",
            "Poisoned Attacks",
          ],
          equipment: ["Two hand weapons"],
        },
      ],
    },
    "bloodwrack-shrine-renegade": draftWith("bloodwrack-shrine-renegade", {
      fields: { rules: SHRINE_RULES },
      profiles: {
        "Bloodwrack Medusa": {
          rules: [...SHRINE_RULES, "Furious Charge", "Hatred (all enemies)"],
          equipment: ["Halberd", "Bloodwrack Stare"],
        },
      },
    }),
    "bloodwrack-medusa-renegade": draftWith("bloodwrack-medusa-renegade", {
      remove: ["Murderous", "Stony Stare"],
      replace: { "Hatred (High Elves)": "Hatred (all enemies)" },
      add: ["Furious Charge"],
      fields: {
        equipment: [
          "Hand weapon",
          "halberd",
          "Bloodwrack Stare",
          "light armour",
        ],
      },
    }),
    "cold-one-chariot-renegade": legacyWith("cold-one-chariot", {
      profiles: { Chariot: { AS: "3" } },
    }),
    "war-hydra-renegade": draftWith("war-hydra-renegade", {
      replace: { "Regeneration (5+)": "Regeneration (4+)" },
      profiles: { "War Hydra": { AS: "5" } },
    }),
    "kharibdyss-renegade": draftWith("kharibdyss-renegade", {
      profiles: { Kharibdyss: { T: "6" } },
    }),
  },

  specialRules: [
    {
      id: "hekarti's blessing",
      magic: true,
      displayName: "Hekarti's Blessing",
      description:
        "+1 to Casting rolls for spells from the Lore of Naggaroth and Dark Magic.",
      phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
      yourTurnOnly: true,
      fight: "none",
    },
    {
      id: "khainite",
      displayName: "Khainite",
      joining: "unit",
      description: "Only a character with this rule can join the unit.",
      phases: [],
    },
    {
      id: "murderous-renegade",
      displayName: "Murderous",
      aliases: ["murderous {renegade}"],
      description:
        "In combat, re-roll To Wound rolls of a natural 1; a natural 6 To Wound has Armour Bane (1). Mundane weapons only, and not the model's mount.",
      phases: ["choose-fight"],
      fight: {
        on: "rider",
        with: "mundane weapon",
        rerollWounds: "ones",
        onSix: { ap: 1 },
      },
    },
    {
      id: "will of the gods",
      displayName: "Will of the Gods",
      description:
        "As a character's mount, it may join Close Order infantry, though a Heavy Chariot. It goes in the centre of the front rank and, while with the unit, isn't Lumbering and can't refuse a challenge. One such model to a unit.",
      phases: [],
      joinRules: { mayJoin: ["close order infantry"] },
    },
    {
      id: "altar of khaine",
      displayName: "Altar of Khaine",
      description:
        "This model has a 5+ Ward save against any wounds. A Khainite unit it joins has a 6+ Ward save against any wounds.",
      phases: ["choose-fight", "shoot"],
      ward: "5+",
      wardCoversRider: true,
      joinedUnitWard: { ward: "6+", to: "khainite" },
      fight: "none",
    },
    {
      // its own id: the abilities recorded on the Command step go by it
      id: "blessings of khaine-v1.5.3.2.1",
      displayName: "Blessings of Khaine",
      aliases: ["blessings of khaine"],
      phases: [
        {
          subPhaseId: "command",
          description:
            "Take a Leadership test on the model's own Leadership. Pass: until your next Start of Turn, it and one friendly Khainite character or unit within 12\" have one Blessing (tell your opponent which unit). No unit can have more than one Blessing a turn, however many Cauldrons you have.",
          table: {
            resultLabel: "Blessing",
            rows: [
              { result: "Fury of Khaine", effect: "Extra Attacks (+1)" },
              { result: "Strength of Khaine", effect: "Cleaving Blow" },
              {
                result: "Bloodshield of Khaine",
                effect: "5+ Ward save against any wounds",
              },
            ],
          },
        },
      ],
      yourTurnOnly: true,
    },
    {
      id: "dance of death",
      displayName: "Dance of Death",
      description:
        "6+ Ward save against any wounds, or 5+ against wounds in the Combat phase.",
      phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
      ward: "6+ (5+ in the Combat phase)",
    },
    {
      id: "feint",
      displayName: "Feint",
      description: "6+ Ward save against any wounds.",
      phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
      ward: "6+",
      fight: "none",
    },
    {
      id: "hidden",
      displayName: "Hidden",
      aliases: ["Hidden (Dark Elves)", "Hidden {dark elves}"],
      description:
        "Before deployment, you may hide the Assassin in a friendly Dark Elf infantry unit of Unit Strength 5+ (not Harpies; a Khainite unit may hide one). Until revealed, they can't use special rules or magic items. Reveal them at a Start of Turn or when a Combat phase begins (either player's). They're lost if the unit is destroyed or flees the battlefield first. Can't be the General.",
      phases: ["start-of-turn", "choose-fight"],
      fight: "none",
    },
    {
      id: "cry of war",
      displayName: "Cry of War",
      description:
        "Enemy units in Command range of a Death Hag with this rule (not fleeing) have -1 Leadership (min 2).",
      phases: ["choose-fight"],
    },
    {
      id: "witchbrew",
      displayName: "Witchbrew",
      description:
        "This character, their mount and any unit they have joined can't lose Frenzy. The enemy gets no combat result bonus for the flank of a Witch Elves unit they have joined.",
      phases: ["choose-fight"],
    },
    {
      id: "black lotus",
      displayName: "Black Lotus",
      description:
        "Each unsaved Wound this character inflicts on an enemy character gives them -1 Leadership (min 2) for the rest of the game.",
      phases: ["choose-fight"],
    },
    {
      id: "abyssal howl",
      displayName: "Abyssal Howl",
      description: 'Enemy units within 6" have -1 Leadership (min 2).',
      phases: ["choose-fight"],
    },
    {
      id: "aura of agony",
      displayName: "Aura of Agony",
      description: 'Enemy units within 12" have -1 Initiative (min 1).',
      phases: ["shoot", "choose-fight"],
    },
    {
      id: "avert your gaze!",
      displayName: "Avert Your Gaze!",
      description:
        "If this weapon makes one or more successful To Wound rolls, the target has -1 Movement (min 1, not cumulative) and can't use Swiftstride until your next Start of Turn.",
      phases: ["shoot", "choose-fight"],
      fight: "none",
    },
    {
      id: "if one head is severed",
      regrowsWounds: true,
      displayName: "If One Head is Severed\u2026Another Takes Its Place",
      aliases: [
        "If One Head is Severed\u2026Another Takes Its Place",
        // as the army lists write it
        "If One Head Is Severed... Another Takes Its Place",
      ],
      description:
        "In your Command sub-phase, roll a D6 for each Wound this model has lost. Each 6+ recovers a Wound.",
      phases: ["command"],
      yourTurnOnly: true,
    },
  ],

  spells: {
    "naggaroth-v1.5.3.2.1": {
      name: "Lore of Naggaroth",
      faction: "Dark Elves",
      signatureOnly: true,
      spells: [
        {
          num: "S",
          name: "Cursing Word",
          type: "hex",
          cv: "9+",
          range: '18"',
          effect:
            "Until your next Start of Turn: target -2 WS or BS (your choice, min 1). Ends other Hexes on it.",
        },
        {
          num: "S",
          name: "Black Horror",
          type: "magical-vortex",
          cv: "9+",
          range: '18"',
          effect:
            'Remains in Play. 5" template within 18", difficult terrain, scatters D6" each Start of Turn. Enemy units that move through it, or it moves over: D3+3 S tests, lose 1 Wound per failed test.',
        },
      ],
    },
  },

  magicItems: [
    {
      name: "Executioner's Axe",
      type: "weapon",
      points: 70,
      effect:
        "Always wounds on a 2+, whatever the Toughness. The wielder gains Murderous, which works with this weapon though it is magic.",
      rules: ["Killing Blow", "Magical Attacks", "Strike Last"],
      gainsRules: ["murderous-renegade"],
      notes: ["Wounds on 2+ whatever the Toughness. Murderous works with it."],
      fight: { woundsOn: 2 },
      phases: ["combat"],
      s: "S",
      ap: "-2",
    },
    {
      name: "Sword of Ruin",
      type: "weapon",
      points: 65,
      effect: "No armour, Ward or Regeneration saves against its wounds.",
      rules: ["Magical Attacks"],
      notes: ["No armour, Ward or Regeneration saves."],
      phases: ["combat"],
      s: "S+1",
      ap: "*",
    },
    {
      name: "Lifetaker",
      type: "weapon",
      points: 35,
      effect:
        'Range 24", S4, AP -1. Armour Bane (1), Magical Attacks, Multiple Shots (D3+1), Poisoned Attacks.',
      phases: ["shooting"],
      ranged: {
        range: '24"',
        s: "4",
        ap: "-1",
        rules: [
          "Armour Bane (1)",
          "Magical Attacks",
          "Multiple Shots (D3+1)",
          "Poisoned Attacks",
        ],
      },
    },
    {
      name: "Whip of Agony",
      type: "weapon",
      points: 20,
      effect:
        "An enemy model that suffers an unsaved wound from it has -1 Toughness (min 1) for the rest of the game.",
      rules: ["Magical Attacks", "Strike First"],
      notes: ["A model it wounds has -1 Toughness (min 1) for the game."],
      phases: ["combat"],
      s: "S+1",
      ap: "-1",
    },
    {
      name: "Pendant of Khaeleth",
      type: "talisman",
      points: 40,
      effect:
        "5+ Ward save against any wounds, or 4+ against wounds from an attack of Strength 5 or higher.",
      phases: ["combat", "shooting"],
      ward: "5+ (4+ vs S5+)",
    },
    {
      name: "Hydra's Tooth",
      type: "enchanted-item",
      points: 30,
      effect:
        'Missile weapon. Range 9", S user, AP -3. Magical Attacks, Move & Shoot, Multiple Wounds (2), Quick Shot. Can target a specific model within the target unit.',
      phases: ["shooting"],
    },
  ],

  ranged_weapons: {
    "ravager harpoon": {
      name: "Ravager Harpoon",
      range: '24"',
      s: "6",
      ap: "-3",
      rules: ["Cumbersome", "Move & Shoot", "Multiple Wounds (D3)"],
    },
    "bloodwrack stare": STARE_SHOT,
    "petrifying gaze": STARE_SHOT,
  },
  combat_weapons: {
    "bloodwrack stare": STARE_IN_COMBAT,
    "petrifying gaze": STARE_IN_COMBAT,
    "dread halberd": {
      name: "Dread Halberd",
      s: "S+1",
      ap: "-1",
      rules: ["Armour Bane (1)", "Fight In Extra Rank", "Requires Two Hands"],
      notes: [
        "AP -2 against enemies it charged this turn, but no supporting attacks that turn.",
      ],
      fight: { when: "charging", ap: 1 },
    },
    "lash & buckler": LASH_AND_BUCKLER,
    "lash and buckler": LASH_AND_BUCKLER,
    "serrated maws": {
      name: "Serrated Maws",
      s: "S",
      ap: "—",
      attacksFrom: "wounds",
      rules: ["Armour Bane (2)", "Multiple Wounds (2)"],
      notes: ["Attacks = remaining Wounds"],
    },
    "cavernous maw": {
      name: "Cavernous Maw",
      s: "S",
      ap: "-2",
      rules: ["Armour Bane (1)", "Killing Blow", "Monster Slayer"],
      reservedAttacks: 1,
    },
  },
};

export default SUPPLEMENT;
