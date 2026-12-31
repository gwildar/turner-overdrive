/** @type {import("../types").MagicItem[]} */
const ITEMS = [
  // ─── Dark Elves ──────────────────────────────────────────────────────
  {
    name: "Executioner's Axe",
    type: "weapon",
    points: 70,
    effect:
      "Killing Blow, Magical Attacks, Strike Last. When making a roll To Wound, a roll of 2+ is always a success, regardless of the target's Toughness.",
    rules: ["Killing Blow", "Magical Attacks", "Strike Last"],
    notes: ["Wounds on 2+ whatever the Toughness."],
    fight: { woundsOn: 2 },
    phases: ["combat"],
    s: "S",
    ap: "-2",
  },
  {
    name: "Sword of Ruin",
    type: "weapon",
    points: 65,
    effect:
      "Magical Attacks. No armour, Ward or Regeneration saves are permitted against wounds caused by the Sword of Ruin.",
    rules: ["Magical Attacks"],
    notes: ["No armour, Ward or Regeneration saves."],
    phases: ["combat"],
    s: "S",
    ap: "*",
  },
  {
    name: "Lifetaker",
    type: "weapon",
    points: 35,
    effect:
      'Range 24", S3, AP -1. Armour Bane (1), Magical Attacks, Multiple Shots (D3+1), Poisoned Attacks.',
    phases: ["shooting"],
    ranged: {
      range: '24"',
      s: "3",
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
    points: 30,
    effect:
      "Magical Attacks, Strike First. High Beastmasters only. Any enemy model that suffers one or more unsaved wounds suffers a -1 modifier to its Toughness (min 1) for the remainder of the game.",
    rules: ["Magical Attacks", "Strike First"],
    notes: ["A model it wounds has -1 Toughness (min 1) for the game."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Shield of Ghrond",
    type: "armour",
    points: 40,
    effect:
      "Shield. All attacks directed against the bearer suffer a -1 modifier to their Strength (min 1).",
    phases: ["combat", "shooting"],
  },
  {
    name: "Blood Armour",
    tracks: { label: "unsaved wounds caused", change: { as: -1 } },
    type: "armour",
    points: 30,
    effect:
      "Infantry or cavalry only. Armour value of 5+. For each unsaved wound the wearer inflicts, this armour value is improved by 1, to a maximum of 2+.",
    armourBase: 5,
    phases: ["combat"],
  },
  {
    name: "Pendant of Khaeleth",
    type: "talisman",
    points: 40,
    effect: "5+ Ward vs S4 or lower, 4+ Ward vs S5 or higher.",
    phases: ["combat", "shooting"],
    ward: "5+ (4+ vs S5+)",
    fight: "none",
  },
  {
    name: "Pearl of Infinite Bleakness",
    fight: "left out",
    type: "talisman",
    points: 15,
    effect:
      "The bearer and any unit they join gain the Immune to Psychology special rule.",
    phases: ["passive"],
  },
  {
    name: "Black Staff",
    type: "arcane-item",
    points: 55,
    effect:
      "When the bearer casts a spell, roll an extra D6 on the Casting roll and discard the lowest. If a double 1 is rolled on any two dice, the spell is miscast.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Tome of Furion",
    type: "arcane-item",
    points: 15,
    effect:
      "The bearer knows one more spell (chosen in the usual way) than is normal for their Level of Wizardry.",
    phases: ["passive"],
  },
  {
    name: "Focus Familiar",
    singleUse: true,
    type: "arcane-item",
    points: 10,
    effect:
      'Single use. When casting a spell, place a marker within 12". The range and effects of the spell are measured from this marker rather than the caster.',
    phases: ["strategy"],
    subPhases: ["conjuration"],
    yourTurnOnly: true,
  },
  {
    name: "Black Dragon Egg",
    singleUse: true,
    type: "enchanted-item",
    points: 35,
    effect:
      "Single use. During the Command sub-phase, the bearer may consume it. Until end of turn, the model has T6 (cannot be further improved) and gains noxious breath (-1 WS, no armour saves permitted).",
    phases: ["strategy", "combat"],
    subPhases: ["command"],
  },
  {
    name: "Hydra's Tooth",
    type: "enchanted-item",
    points: 30,
    effect:
      'Missile weapon. Range 9", S user, AP -3. Magical Attacks, Move & Shoot, Quick Shot. Can target a specific model within the target unit.',
    phases: ["shooting"],
  },
  {
    name: "The Guiding Eye",
    singleUse: true,
    type: "enchanted-item",
    points: 25,
    effect:
      "Single use. The bearer and any unit they have joined may re-roll any failed rolls To Hit made during the Shooting phase.",
    phases: ["shooting"],
  },
  {
    name: "Banner of Nagarythe",
    // shown with the holder's special rules
    gainsRules: ["stubborn"],
    type: "banner",
    points: 65,
    effect:
      "The unit gains the Stubborn special rule. When calculating combat result, the unit may claim an additional +1 combat result point.",
    phases: ["combat"],
    combatResBonus: 1,
  },
  {
    name: "Standard of Slaughter",
    type: "banner",
    points: 40,
    effect:
      "When the unit carrying this standard charges into combat, it gains an additional +D3 bonus to its combat result during that turn.",
    phases: ["combat"],
    combatResNote: "+D3 on a turn it charged",
  },
  {
    name: "Banner of Har Ganeth",
    type: "banner",
    points: 25,
    effect:
      "The unit improves the Armour Piercing characteristic of its combat weapons by 1.",
    phases: ["combat"],
    apMod: -1,
    fight: "none",
  },
  {
    name: "Cold-Blooded Banner",
    singleUse: true,
    type: "banner",
    points: 20,
    effect:
      "Single use. When the unit makes any Leadership test, including Break tests, it may roll an additional D6 and discard the highest result.",
    phases: ["combat"],
  },
  {
    name: "Hunter's Scorn",
    type: "weapon",
    points: 20,
    effect:
      "If an enemy model with 2+ Wounds suffers unsaved wounds from this weapon, it and its unit have -1 Initiative (min 1) for the rest of the game. The effect is lost if the wielder fails to wound its target.",
    rules: [],
    notes: [
      "A model with 2+ Wounds it wounds, and its unit, have -1 Initiative for the game.",
      "The penalty ends when the wielder fails to wound.",
    ],
    phases: ["shooting"],
    s: "5",
    ap: "-1",
  },
  {
    name: "Ring of Doom",
    tracks: {
      label: "4+s rolled",
      change: { t: -1 },
      casting: true,
    },
    type: "enchanted-item",
    points: 25,
    effect:
      'The bearer can cast Doombolt (Dark Magic) as a Bound spell, with a Power Level of 2. Doombolt: Magic Missile, Casting Value 8+, Range 24". Each time it is successfully cast, your opponent rolls a D6: on a 4+ the bearer loses 1 Toughness (min 1).',
    // cast from the Magic panel, under its bearer
    boundSpell: {
      spell: "Doombolt",
      powerLevel: 2,
      note: "Each time it's cast, your opponent rolls a D6: on a 4+ the bearer loses 1 Toughness (min 1).",
    },
    phases: ["passive"],
    yourTurnOnly: true,
  },
];

export default ITEMS;
