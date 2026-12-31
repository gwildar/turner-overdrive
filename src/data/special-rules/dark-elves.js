/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "dark runes",
    displayName: "Dark Runes",
    description:
      "5+ Ward save against any wound caused by a non-magical attack.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    ward: "5+ (vs non-magical)",
    fight: "none",
  },
  {
    id: "eternal hatred",
    displayName: "Eternal Hatred",
    description:
      "Against High Elves, Hatred applies in every round of combat, not just the first. Does not affect mount.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "murderous",
    displayName: "Murderous",
    description:
      "Fighting with a single hand weapon: re-roll any To Wound rolls of natural 1. Does not apply with two hand weapons or other weapon types. Does not affect mount.",
    phases: ["choose-fight"],
    fight: { on: "rider", with: "hand weapon", rerollWounds: "ones" },
  },
  {
    id: "abyssal howl",
    displayName: "Abyssal Howl",
    description:
      'Enemy units within 6" have -1 Leadership (min 2). Not cumulative.',
    phases: ["choose-fight"],
  },
  {
    id: "black lotus",
    displayName: "Black Lotus",
    description:
      "For each unsaved Wound inflicted by this character, the enemy character suffers -1 Leadership for the remainder of the game.",
    phases: ["choose-fight"],
  },
  {
    id: "blessings of khaine",
    boundSpells: [
      {
        name: "Blessings of Khaine",
        type: "enchantment",
        cv: "9+",
        range: "Command range",
        effect:
          "Until your next Start of Turn: the caster and friendly Death Hags, Witch Elves and Sisters of Slaughter in Command range gain Furious Charge, Cleaving Blow or a 5+ Ward (your choice).",
        lasts: "next-start",
      },
    ],
    magic: true,
    displayName: "Blessings of Khaine",
    description:
      "Bound spell (9+). Until next Start of Turn, caster and friendly Death Hags, Witch Elves, and Sisters of Slaughter within Command range gain one of: Fury of Khaine (Furious Charge), Strength of Khaine (Cleaving Blow), or Bloodshield of Khaine (5+ Ward save).",
    phases: ["conjuration"],
  },
  {
    id: "cry of war",
    displayName: "Cry of War",
    description:
      "Enemy units suffer -1 Leadership whilst within Command range of a non-fleeing Death Hag with this rule.",
    phases: ["choose-fight"],
  },
  {
    id: "cursed coven",
    spells: {
      count: 1,
      lores: ["dark-magic", "daemonology"],
      note: "Cursed Coven: choose 1 spell from the selected lore.",
    },
    displayName: "Cursed Coven",
    description:
      "The unit knows one spell from Dark Magic or Daemonology (chosen before deployment). Power Level is 2 (US 10+ with Master), 1 (US ≤9 with Master), or 0 (no Master).",
    phases: [],
  },
  {
    id: "dance of death",
    displayName: "Dance of Death",
    description:
      "If this unit makes a successful charge, the charge target suffers -1 to its Maximum Rank Bonus until the end of the Combat phase.",
    phases: ["choose-fight"],
  },
  {
    id: "dark venom",
    displayName: "Dark Venom",
    description:
      "Gains Killing Blow. On a natural 6 To Wound, infantry and cavalry cannot use armour or Regeneration saves (Ward saves allowed). An unsaved Killing Blow wound removes all remaining wounds.",
    phases: ["choose-fight"],
  },
  {
    id: "forbidden poisons",
    displayName: "Forbidden Poisons",
    description:
      "Khainite Assassin may select one poison: Black Lotus, Dark Venom, or Manbane.",
    phases: [],
  },
  {
    id: "gifts of khaine",
    displayName: "Gifts of Khaine",
    fight: "left out",
    description:
      "Death Hag selects one gift: Cry of War, Rune of Khaine (Extra Attacks +D3), or Witchbrew.",
    // The list choice, not a rule in play: the gift taken shows on its own
    phases: [],
  },
  {
    id: "goad beast",
    displayName: "Goad Beast",
    description:
      "During Command sub-phase, one friendly monster within Command range (including own mount) gains +D3 Attacks (max 10) until end of turn.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "hekarti's blessing",
    oncePerGame: true,
    magic: true,
    displayName: "Hekarti's Blessing",
    description: "Once per game, may re-roll a single failed Casting roll.",
    phases: [
      "conjuration",
      { subPhaseId: "remaining-moves", yourTurnOnly: true },
      { subPhaseId: "shoot", yourTurnOnly: true },
      "choose-fight",
    ],
    fight: "none",
  },
  {
    id: "manbane",
    displayName: "Manbane",
    description:
      "To Wound rolls of 4+ always succeed, regardless of the target's Toughness.",
    phases: ["choose-fight"],
  },
  {
    id: "rune of khaine",
    displayName: "Rune of Khaine",
    description:
      "Extra Attacks (+D3). Roll during the Choose & Fight Combat sub-phase.",
    phases: ["choose-fight"],
    extraAttacks: "+D3",
    fight: "none",
  },
  {
    id: "sea dragon cloak",
    displayName: "Sea Dragon Cloak",
    description:
      "+1 armour save against non-magical shooting attacks (max 2+).",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }],
  },
  {
    id: "witchbrew",
    displayName: "Witchbrew",
    description:
      "This character, their mount, and any unit they have joined cannot lose the Frenzy special rule.",
    phases: ["choose-fight"],
  },
];

export default RULES;
