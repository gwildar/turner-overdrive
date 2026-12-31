/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "ancestral grudge",
    displayName: "Ancestral Grudge",
    description:
      "Hatred (enemy characters). If joined to Longbeards or Hammerers, that unit also gains this rule.",
    phases: ["choose-fight"],
  },
  {
    id: "ancestral fury",
    displayName: "Ancestral Fury",
    description:
      'During a turn in which the unit charged 3" or more, or made a follow-up move, gains +1 Strength.',
    phases: ["choose-fight"],
    yourTurnOnly: true,
    fight: { when: "charging 3", s: 1 },
  },
  {
    id: "gromril armour",
    displayName: "Gromril Armour",
    description: "Re-roll natural 1s on Armour Save rolls.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    opponentOnly: false,
  },
  {
    id: "gromril weapons",
    displayName: "Gromril Weapons",
    // a hand weapon becomes this weapon (not a runic or other weapon)
    handWeaponBecomes: "gromril hand weapon",
    description:
      "A single, ordinary hand weapon has AP -1. Not with two hand weapons, any other weapon, or a hand weapon with Weapon runes.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "deathblow",
    displayName: "Deathblow",
    description:
      "When reduced to zero Wounds by an enemy attack during Combat, the unit that killed it suffers a S3 AP -1 hit (or the attacking model if in a challenge).",
    phases: ["choose-fight"],
  },
  {
    id: "dwarf crafted",
    displayName: "Dwarf Crafted",
    description:
      "No -1 To Hit penalty for shooting as a Stand & Shoot charge reaction.",
    phases: ["declare-charges"],
    opponentOnly: true,
  },
  {
    id: "rune lore",
    magic: true,
    displayName: "Rune Lore",
    description:
      'May attempt a Wizardly Dispel as if a Wizard, without Wizard Levels: Anvil of Doom 24" range, +3; Runelord 21", +2; Runesmith 18", +1.',
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    opponentOnly: true,
    fight: "none",
  },
  {
    id: "forgefire",
    displayName: "Forgefire",
    description:
      "A unit this character joins gains Armour Bane (2) and Flaming Attacks (lost if the character leaves).",
    phases: ["choose-fight"],
  },
  {
    id: "doomseeker",
    displayName: "Doomseeker",
    description:
      "At the end of the battle a slain Doomseeker is worth no Victory Points; a surviving one gives the enemy bonus VP equal to its points cost.",
    phases: ["scoring"],
  },
  {
    id: "whirlwind of death",
    displayName: "Whirlwind of Death",
    description:
      "Impact Hits use the whirling blades of death profile. To Wound rolls of 4+ always succeed, regardless of Toughness.",
    phases: ["choose-fight"],
    fight: { on: "impact", woundsOn: 4 },
  },
  {
    id: "runes of warding",
    displayName: "Runes of Warding",
    description: "5+ Ward save against wounds from Flaming Attacks.",
    phases: [],
    ward: "5+ (Flaming Attacks)",
  },
  {
    id: "ancestral shield",
    displayName: "Ancestral Shield",
    description:
      "The Anvil of Doom and the Forgefather & Anvil Guard have a 5+ Ward save against any wounds suffered.",
    phases: [],
    ward: "5+",
  },
  {
    id: "strike the runes",
    grantsSpell: true,
    magic: true,
    displayName: "Strike the Runes",
    description:
      "Can cast the Bound spells (Power Level 2) Rune of Oath & Steel, Rune of Hearth & Home, Rune of Haste & Urgency and Rune of Wrath & Ruin.",
    phases: ["conjuration", "shoot"],
    yourTurnOnly: true,
  },
  {
    id: "slayer of daemons",
    displayName: "Slayer of Daemons",
    description:
      "To Wound rolls of 4+ always succeed, regardless of Toughness. Unsaved wounds against Warp-spawned models or Behemoths have Multiple Wounds (D3).",
    phases: ["choose-fight"],
  },
  {
    id: "artillery master",
    displayName: "Artillery Master",
    description:
      "Unless fleeing or in combat, once per turn a friendly Quarrellers, Thunderers or Dwarf war machine unit within Command range may re-roll natural 1s To Hit, or re-roll one Artillery dice.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "entrenchment",
    displayName: "Entrenchment",
    description:
      "For each character with this rule, Entrench one non-character war machine during deployment: it counts as behind partial cover and defending a low linear obstacle until it moves.",
    phases: ["deployment"],
  },
  {
    id: "stand back chief",
    displayName: '"Stand Back Chief"',
    aliases: ['"stand back chief"', "stand back, chief"],
    description:
      'Cannot be targeted by enemy shooting or enemy spells whilst within 3" of a friendly war machine unit.',
    phases: ["shoot", "conjuration"],
    opponentOnly: true,
  },
  {
    id: "venerable",
    displayName: "Venerable",
    description:
      'Unless this unit is fleeing, friendly units within 6" may re-roll failed Panic tests.',
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    fight: "none",
  },
  {
    id: "runes of protection",
    displayName: "Runes of Protection",
    description: "6+ Ward save against wounds from non-magical enemy attacks.",
    phases: [],
    ward: "6+ (non-magical)",
  },
  {
    id: "fight me!",
    displayName: '"Fight Me!"',
    aliases: ['"fight me!"', "fight me"],
    description:
      "Every model with this rule can issue and accept challenges as if it were a character.",
    phases: ["choose-fight"],
  },
  {
    id: "dive bomb",
    oncePerGame: true,
    displayName: "Dive Bomb",
    description:
      "Once per game, fly over one enemy unit not in combat: after moving, it suffers D6 S3 AP -1 hits per model that moved over it. Each natural 1 rolled for hits: this unit loses a Wound instead.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "royal guard",
    displayName: "Royal Guard",
    description:
      "One Hammerers unit per King or Thane. While joined by a King or Thane, every model can issue and accept challenges as if a character.",
    phases: ["choose-fight"],
  },
  {
    id: "stoic defenders",
    displayName: "Stoic Defenders",
    description: "In a turn it was charged, +1 Initiative and +1 Attacks.",
    phases: ["choose-fight"],
    opponentOnly: true,
    fight: { when: "charged", i: 1, a: "1" },
  },
  {
    id: "bombing run",
    displayName: "Bombing Run",
    description:
      "Fly over one enemy unit not in combat; after moving, roll D6 on the Bombing Run table.",
    phases: [
      {
        subPhaseId: "remaining-moves",
        description:
          "Fly over one enemy unit not in combat; after moving, roll D6 on the Bombing Run table.",
        yourTurnOnly: true,
        table: {
          dice: "D6",
          rows: [
            {
              roll: "1",
              result: "Premature Detonation: this model loses 1 Wound",
            },
            { roll: "2", result: "Dud: the enemy unit loses 1 Wound" },
            {
              roll: "3-4",
              result:
                'Direct Hit: large (5") template over the unit\'s centre, scatters D6"; S4 AP -1 hits',
            },
            {
              roll: "5-6",
              result:
                'Bombs Away: two small (3") templates over the unit, each scatters D6"; S4 AP -1 hits',
            },
          ],
        },
      },
    ],
  },
  {
    id: "dig in!",
    displayName: '"Dig In!"',
    aliases: ['"dig in!"', "dig in"],
    description:
      "If not in combat, take a Leadership test: if passed, this character and its unit are Entrenched (partial cover, defending a low linear obstacle) until they move.",
    phases: ["command"],
  },
  {
    id: "hostile terrain",
    displayName: "Hostile Terrain",
    description:
      "Any enemy model ending its move within the Command range of a non-fleeing, non-engaged character with this rule takes a Dangerous Terrain test.",
    phases: ["remaining-moves", "compulsory-moves"],
    opponentOnly: true,
  },
  {
    id: "hit & run",
    displayName: "Hit & Run",
    aliases: ["hit and run"],
    description:
      "If it wins a round of combat, may Fall Back in Good Order instead of following up or pursuing.",
    phases: ["choose-fight"],
  },
  {
    id: "king of the slayer hold",
    displayName: "King of the Slayer Hold",
    fight: "left out",
    joinRules: { mayJoin: ["slayers", "hammerers"] },
    description:
      "Ungrim may join Hammerers or Slayers. Hammerers he joins gain Immune to Psychology and Unbreakable. As General of a Royal Clan army: Daemon and Dragon Slayers as Characters, 0-1 Slayers per 1,000 pts as Core, 0-4 Doomseekers per 1,000 pts as Special.",
    phases: [],
  },
  {
    id: "blessings of grimnir",
    magic: true,
    displayName: "Blessings of Grimnir",
    description:
      'May attempt a Wizardly Dispel as if a Wizard: Dispel range 21", +1 to Dispel rolls.',
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    opponentOnly: true,
    fight: "none",
  },
  {
    id: "slayer",
    displayName: "Slayer",
    description:
      "To Wound rolls of 4+ always succeed, regardless of target's Toughness.",
    phases: ["choose-fight"],
    fight: { woundsOn: 4 },
  },
  {
    id: "slayer of dragons",
    displayName: "Slayer of Dragons",
    description:
      "To Wound rolls of 4+ always succeed. Each unsaved wound against a behemoth has Multiple Wounds (D3).",
    phases: ["choose-fight"],
  },
  {
    id: "prepared positions",
    displayName: "Prepared Positions",
    description:
      "During deployment, Entrench one non-character war machine and one unit of Quarrellers or Thunderers: partial cover and defending a low linear obstacle until they move.",
    phases: ["deployment"],
  },
  {
    id: "range finding optics",
    displayName: "Range Finding Optics",
    description:
      "Unless fleeing or in combat, once per turn a friendly Quarrellers, Thunderers or Dwarf war machine unit within Command range may re-roll To Hit 1s or one Artillery dice. Burlok and his unit ignore the long range penalty.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "borne aloft",
    displayName: "Borne Aloft",
    description:
      "The character and three Shieldbearers form one model with a split profile (Split Profile (Cavalry)); otherwise heavy infantry.",
    phases: [],
  },
  {
    id: "grudgelore",
    displayName: "Grudgelore",
    description:
      "Once the Grudgestone is set, Thorgrim and his unit replace Hatred (Orcs & Goblins) with Hatred (all enemies).",
    phases: ["choose-fight"],
  },
  // ─── From Battle Builder's rules (Dwarf lists) ───
  {
    id: "bugman's cart",
    displayName: "Bugman's Cart",
    phases: [{ subPhaseId: "command", yourTurnOnly: true }],
    description:
      "In your Command sub-phase, any Dwarf unit not fleeing or engaged within 6\" of a friendly Bugman's Cart (itself not fleeing or engaged) gains +1 Movement until the end of the turn. Not cumulative.",
  },
  {
    id: "expeditionary marksmen",
    displayName: "Expeditionary Marksmen",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    description: "No negative To Hit modifiers for moving and shooting.",
  },
  {
    id: "function over form",
    displayName: "Function Over Form",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "This war machine has -1 Toughness (minimum 1) and doesn't have the Move or Shoot special rule.",

    statMods: { T: -1 },
    statModsOn: ["Cannon", "Organ Gun", "Flame Cannon"],
    weaponRulesRemoved: ["Move or Shoot"],
    fight: "none",
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "miner's cart",
    displayName: "Miner's Cart",
    whenSlain: "then",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "Any Dwarf unit that is within 3\" of a friendly Miner's Cart that is not fleeing or engaged in combat may make a Stand & Shoot charge reaction and/or a shooting attack as if it were equipped with Blasting Charges. Additionally, when a Miner's Cart loses its last Wound to an enemy attack during the Combat phase, roll a D6. On a roll of 4+, the Miner's Cart explodes and every unit (friend or foe) within 3\" suffers D6 Strength 3 hits, each with an AP of -1 and with the Flaming Attacks special rule.",
  },
  {
    id: "oathstone",
    displayName: "Oathstone",
    phases: [
      "choose-fight",
      { subPhaseId: "declare-charges", opponentOnly: true },
      { subPhaseId: "shoot", opponentOnly: true },
    ],
    description:
      "Challenges issued by a character with an Oathstone cannot be refused. In addition, a character with an Oathstone and any unit they have joined automatically passes any Panic tests they are required to make, but cannot choose to Flee as a charge reaction.",
  },
  {
    id: "wards of grimnir",
    displayName: "Wards of Grimnir",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }],
    description:
      "- Any unit in a Slayer Host Army of Infamy that includes a standard bearer may purchase Wards of Grimnir for +1 point per model. A unit with Wards of Grimnir has a 6+ Ward save against any wounds suffered during the Shooting phase that were caused by a non-magical enemy attack.",
  },
  {
    id: "whirling doom",
    displayName: "Whirling Doom",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      "With a single salvo of spinning axes, a Goblin-hewer can cut through several ranks of troops. When shooting a Goblin-hewer, roll an Artillery dice before making any rolls To Hit. The number of shots fired is equal to the roll of the Artillery dice plus a D3 modifier: • Per rank (including the rear rank, even if it is incomplete), if the Goblin-hewer lies in the unit's front or rear arc. • Per file, if the Goblin-hewer lies in the unit's flank arc. However, if a misfire is rolled on the Artillery dice, no shots are fired and a critical fault has occurred. Roll immediately on the appropriate Misfire table to determine exactly what.",
  },
  {
    id: "worst among equals",
    displayName: "Worst Among Equals",
    description:
      "Slayer Host: Ungrim Ironfist, if taken, must be the General; otherwise a Daemon Slayer or Dragon Slayer is (despite Loner), and a Slayer General does not have Inspiring Presence.",
    phases: ["choose-fight", "rally"],
    // the General these are has no Inspiring Presence (Ungrim does)
    notInspiringFor: ["daemon-slayer", "dragon-slayer"],
    fight: "none",
  },
  {
    id: "the grudgestone",
    displayName: "The Grudgestone",
    fight: "left out",
    description:
      "During any Start of Turn sub-phase, Thorgrim may set the Grudgestone. Once set, Thorgrim and any unit he has joined are Unbreakable and automatically pass Panic tests, but cannot Flee as a charge reaction or move other than to Give Ground, follow up or reform.",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    // a Guardians of the Underway army's
    id: "collapse & burn",
    displayName: "Collapse & Burn",
    description:
      "Once a game, at the Start of your Turn: roll a D6 to blow up a Treasure Trove. On 3+ it's removed, and the unit (either side's) that held it takes D3 S3 AP -1 hits.",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
];

export default RULES;
