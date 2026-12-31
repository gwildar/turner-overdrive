/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "primal fury",
    displayName: "Primal Fury",
    description:
      "When combat is chosen (step 1.1 of Choose & Fight), the unit must make a Leadership test. If passed, it may re-roll To Hit rolls of a natural 1 until the end of this Combat phase.",
    phases: ["choose-fight"],
  },
  {
    id: "blood rage",
    displayName: "Blood Rage",
    description:
      "If the Primal Fury Leadership test is passed with a natural double, the unit also becomes Frenzied. This applies even if Frenzy was lost earlier in the game.",
    phases: ["choose-fight"],
  },
  {
    id: "bestial charge",
    displayName: "Bestial Charge",
    description:
      'During a turn in which it made a charge move of 3" or more, gains +1 Strength.',
    phases: ["choose-fight"],
    fight: { when: "charging 3", s: 1 },
  },
  {
    id: "blood greed",
    displayName: "Blood Greed",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "Whilst Frenzied, +2 Attacks (instead of the usual +1). Rolls a single D6 for its Pursuit roll (instead of 2D6).",
      },
    ],
  },
  {
    id: "foe render",
    displayName: "Foe Render",
    description:
      "Whilst subject to Primal Fury, a single non-magical hand weapon has AP -2. Not with two hand weapons or other weapons; not the mount.",
    phases: ["choose-fight"],
  },
  {
    id: "brayhorn",
    displayName: "Brayhorn",
    description:
      "General only. From round 2, if on the battlefield, test Leadership: if passed, re-roll for each unit of Ambushers still in reserve that didn't arrive this Start of Turn.",
    phases: ["command"],
    yourTurnOnly: true,
    fromRound: 2,
  },
  {
    id: "bull-gors",
    displayName: "Bull-gors",
    description: "Impact Hits caused by this model have AP -1.",
    phases: ["choose-fight"],
    fight: { on: "impact", ap: 1 },
  },
  {
    id: "slaughterers call",
    displayName: "Slaughterer's Call",
    aliases: ["slaughterer's call"],
    description:
      "Whilst this model is Frenzied, any unit it has joined is also Frenzied.",
    phases: ["choose-fight"],
  },
  {
    id: "drunken",
    displayName: "Drunken",
    description:
      "Roll D6 for each unit not Frenzied, not in combat and not fleeing. Lasts until its next Start of Turn.",
    phases: [
      {
        subPhaseId: "start-of-turn",
        description:
          "Roll D6 for each unit not Frenzied, not in combat and not fleeing. Lasts until its next Start of Turn.",
        yourTurnOnly: true,
        table: {
          dice: "D6",
          rows: [
            { roll: "1", result: "Unsteady: Random Movement, Movement D6+2" },
            { roll: "2-5", result: "Sobering Up: no effect" },
            {
              roll: "6",
              result: "Belligerent Drunks: Frenzy (even if lost earlier)",
            },
          ],
        },
      },
    ],
  },
  {
    id: "the quickening storm",
    displayName: "The Quickening Storm",
    description:
      "5+ Ward save vs Magic Missiles and Magical Vortexes. Hit by Storm Call → Quickened: +1 Initiative and +1 Attacks until your next Start of Turn.",
    phases: ["choose-fight"],
    ward: "5+ (Magic Missiles & Vortexes)",
  },
  {
    id: "maddening aura",
    displayName: "Maddening Aura",
    description:
      'Every enemy unit within 8" (including fleeing or engaged units) takes a Leadership test. Fail = D3 S3 hits, no armour or Regeneration saves.',
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "spurting bile blood",
    displayName: "Spurting Bile Blood",
    description:
      "For each Wound this model loses in combat, the attacking enemy unit suffers a S4 AP -1 hit.",
    phases: ["choose-fight"],
  },
  {
    id: "ghostsight",
    displayName: "Ghostsight",
    description:
      "Re-roll failed To Hit rolls against enemy Wizards, models/units with magic items, or models/units with a Ward or Regeneration save.",
    phases: ["choose-fight"],
  },
  {
    id: "soul-eater",
    magic: "aura",
    displayName: "Soul-eater",
    description:
      'An enemy Wizard casting within 12" of a Cygor first tests Leadership. If failed, a failed casting attempt is a miscast.',
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    opponentOnly: true,
  },
  {
    id: "swallow whole",
    displayName: "Swallow Whole",
    description:
      "If engaged with regular or heavy infantry: nominate one such unit; it takes an Initiative test. Fail = one model removed as a casualty and the Ghorgon recovers a Wound.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "endless malice",
    displayName: "Endless Malice",
    description:
      'If it wins a round of combat and restrains and reforms (passing the Leadership test), enemy units within 6" take a Panic test as if a nearby friend was destroyed.',
    phases: ["choose-fight"],
  },
  {
    id: "storm call",
    boundSpells: [
      {
        name: "Storm Call",
        type: "magic-missile",
        cv: "7+",
        range: "Self",
        powerLevel: 1,
        effect:
          'Every unit within 6" (friend or foe, this one too): D3 S4 AP-1 hits. Can be cast in combat.',
      },
    ],
    magic: true,
    displayName: "Storm Call",
    description:
      'Bound spell (Power Level 1), Magic Missile, casting value 7+, range Self, may be cast in combat: every unit within 6" (friend or foe, including this one) suffers D3 S4 AP -1 hits.',
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "mixed unit",
    displayName: "Mixed Unit",
    description:
      "Gors and Ungors have different WS and T. Enemy shooting hits are split as evenly as possible between them before rolling To Wound; in combat, enemies attack models in the fighting rank.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "father of beasts",
    displayName: "Father of Beasts",
    description:
      "Friendly Centigor Herds within Ghorros's Command range may re-roll the D6 on the Drunken table.",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    // Ghorros Warhoof's: it lets a Centigor Herd take the upgrade below,
    // and changes nothing of his own. Old World Builder names the
    // Centigors' option after it: a Centigor Herd with it has the upgrade
    id: "the sons of ghorros",
    displayName: "The Sons of Ghorros",
    grantsRulesTo: [{ units: ["centigor-herd"], rules: ["Sons of Ghorros"] }],
    description:
      "Army building: 0-1 Centigor Herd may be Sons of Ghorros (+2 pts per model): +1 WS and Ld (max 10) and Armour Bane (1).",
    phases: [],
  },
  {
    // the Centigor Herd's upgrade
    id: "sons of ghorros",
    displayName: "Sons of Ghorros",
    fight: "left out",
    statMods: { WS: 1, Ld: 1 },
    grantsRules: ["Armour Bane (1)"],
    description: "+1 WS and Ld (max 10), and Armour Bane (1).",
    phases: [],
  },
  {
    id: "herdstones",
    displayName: "Herdstones",
    description:
      'Special feature (impassable, up to 6" across), placed after terrain outside the opponent\'s deployment zone and more than 6" from the centre. Controlled by the closest non-fleeing unit of US 5+ within 6".',
    // its effects, for a list that names the Herdstone's rules as one
    grantsRules: [
      "A Tingle in the Air",
      "Bestial Fury (Herdstone)",
      "Dark Sorcery",
      "Fearsome Edifice",
      "Victory Points",
    ],
    phases: ["deployment"],
  },
  {
    id: "blessings of chaos",
    displayName: "Blessings of Chaos",
    aliases: ["blessing of chaos"],
    description:
      "When this unit's combat is chosen, roll D6 for its blessing, lasting this Combat phase.",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "When this unit's combat is chosen, roll D6 for its blessing, lasting this Combat phase.",
        table: {
          dice: "D6",
          rows: [
            { roll: "1-2", result: "Stinging Barbs: Poisoned Attacks" },
            { roll: "3-4", result: "Scything Talons: all attacks AP -2" },
            { roll: "5-6", result: "Chitinous Hide: +1 Toughness" },
          ],
        },
      },
    ],
  },
  // ─── From Battle Builder's rules (Beastmen lists) ───
  {
    id: "braystaff",
    displayName: "Braystaff",
    phases: ["choose-fight"],
    description:
      "When its combat is chosen, use it offensively (a great weapon) or defensively (a hand weapon, and the wielder's Armour Value is 5+).",
  },
  {
    id: "cursed by the gods",
    displayName: "Cursed by the Gods",
    fight: "left out",
    phases: [],
    description:
      "Gigantic Spawn of Khorne: Impact Hits (D3), Killing Blow. Of Nurgle: Poisoned Attacks, Regeneration (5+). Of Slaanesh: Counter Charge, Strikes First. Of Tzeentch: Flaming Attacks, Magical Attacks, Magic Resistance (-2).",
  },
  {
    id: "gigantic spawn of khorne",
    displayName: "Gigantic Spawn of Khorne",
    phases: ["choose-fight"],
    description: "Impact Hits (D3) and Killing Blow.",
    grantsRules: ["Impact Hits (D3)", "Killing Blow"],
  },
  {
    id: "gigantic spawn of nurgle",
    displayName: "Gigantic Spawn of Nurgle",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description: "Poisoned Attacks and Regeneration (5+).",
    grantsRules: ["Poisoned Attacks", "Regeneration (5+)"],
    fight: { poisoned: true },
  },
  {
    id: "gigantic spawn of slaanesh",
    displayName: "Gigantic Spawn of Slaanesh",
    phases: ["choose-fight"],
    description: "Counter Charge and Strikes First.",
    grantsRules: ["Counter Charge", "Strike First"],
  },
  {
    id: "gigantic spawn of tzeentch",
    displayName: "Gigantic Spawn of Tzeentch",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description: "Flaming Attacks, Magical Attacks and Magic Resistance (-2).",
    grantsRules: [
      "Flaming Attacks",
      "Magical Attacks",
      "Magic Resistance (-2)",
    ],
  },
  // the Herdstone
  {
    id: "a tingle in the air",
    displayName: "A Tingle in the Air",
    magic: "aura",
    phases: [{ subPhaseId: "conjuration", opponentOnly: true }],
    description:
      "The unit that controls the Herdstone gains Magic Resistance (-1).",
  },
  {
    // not the Vampire Counts' Bestial Fury
    id: "bestial fury (herdstone)",
    displayName: "Bestial Fury",
    phases: ["choose-fight"],
    description:
      'If a Beastmen Brayherds unit controls the Herdstone: friendly Beastmen Brayherds units within 12" re-roll To Wound rolls of 1 in combat.',
  },
  {
    id: "dark sorcery",
    displayName: "Dark Sorcery",
    magic: "aura",
    phases: ["conjuration", { subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      'If a Beastmen Brayherds unit controls the Herdstone: friendly Beastmen Brayherds Wizards within 12" get +1 to Casting rolls; enemy Wizards within 12" get -1.',
  },
  {
    id: "fearsome edifice",
    displayName: "Fearsome Edifice",
    phases: ["declare-charges", "choose-fight"],
    description:
      'Enemy units within 12" of a controlled Herdstone suffer -1 Leadership on Fear, Panic and Terror tests.',
  },
  {
    id: "victory points",
    displayName: "Victory Points",
    aliases: ["herdstone victory points"],
    phases: ["scoring"],
    description:
      "Whoever controls the Herdstone at the end of the battle scores 200 bonus Victory Points.",
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "leering spirit",
    displayName: "Leering Spirit",
    phases: ["deployment"],
    description:
      "When Kralmaw is deployed, place a Leering Spirit marker anywhere on the battlefield that is not within 8\" of an enemy unit. Once placed, a Leering Spirit marker does not move but has a 360° line of sight. The marker cannot be charged, targeted or attacked in any way. However, if Kralmaw is removed from play as a casualty, the Leering Spirit marker is also removed from play. During the Shooting phase of each of Kralmaw's turns, the Leering Spirit marker may cast the Devolve spell from the Lore of Beasts as a Bound Spell with a Power Level of 3. Note that the Leering Spirit marker is ignored for the purposes of movement, combat and line of sight, as if it was not there. Should the presence of it interfere with the position of units, simply make note of its position and move it aside, replacing it when convenient to do so.",
  },
  {
    id: "champions of slaughter",
    displayName: "Champions of Slaughter",
    description:
      "Minotaur Blood Herd: if this General becomes Frenzied through Blood Rage, friendly units within their Command range also become Frenzied.",
    phases: ["choose-fight"],
  },
  {
    id: "dark coven",
    displayName: "Dark Coven",
    magic: true,
    description:
      "Wild Herd: when this Bray-Shaman makes a Casting or Dispel roll, it may add +1 if one or more friendly Wizards (not fleeing, not under Stupidity) are within its Command range. On a natural double 1, roll on the Miscast table and apply the result to this Bray-Shaman and to every friendly Wizard within its Command range.",
    phases: ["conjuration", "shoot", "remaining-moves", "choose-fight"],
    fight: "none",
  },
  {
    id: "future sight",
    displayName: "Future Sight",
    ward: "4+",
    description: "Kralmaw has a 4+ Ward save against any wounds suffered.",
    phases: ["shoot", "choose-fight"],
  },
  {
    // the Skaven's is another rule of the same name
    id: "leader of the pack (beastmen)",
    displayName: "Leader of the Pack",
    aliases: ["Leader of the Pack {beastmen}"],
    description:
      "Part of a Primal Warhounds unit, at its rear: the Warhounds always take the front rank(s), moving past these models if they must (when the unit turns).",
    phases: ["choose-fight"],
  },
];

export default RULES;
