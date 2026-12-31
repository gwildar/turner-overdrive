/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "waaagh!",
    oncePerGame: true,
    displayName: "Waaagh!",
    aliases: ["waaagh"],
    description:
      "Once per game during the Command sub-phase: take a Leadership test. If passed, this character, their mount, and any joined Orc unit may re-roll To Hit rolls of 1, and gains +1 to combat result, until next Start of Turn.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "da boyz",
    displayName: "Da Boyz",
    description:
      "Army building: one Black Orc War Boss or Big Boss for each Black Orc Mob, and vice versa.",
    phases: [],
  },
  {
    id: "quell impetuosity",
    displayName: "Quell Impetuosity",
    description:
      'A friendly Impetuous unit within 6" may re-roll a failed Leadership test when testing whether it must declare a charge.',
    phases: ["declare-charges"],
    yourTurnOnly: true,
  },
  {
    id: "tusker charge",
    displayName: "Tusker Charge",
    description:
      "In a turn it charged, a War Boar's tusks are S+1, AP -1. Not the rider, chariot or crew.",
    phases: ["choose-fight"],
    fight: { when: "charging", on: "mount", s: 1, ap: 1 },
  },
  {
    id: "mob rule",
    magic: true,
    displayName: "Mob Rule",
    description:
      "While joined to a unit of Orcs or Black Orcs with US 10+, +1 to Casting rolls.",
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    yourTurnOnly: true,
    fight: "none",
  },
  {
    id: "squigs go wild",
    displayName: "Squigs Go Wild",
    description:
      'If the Squig Herd Breaks and flees with 5+ Cave Squigs, every unit (friend or foe) within 2D6" suffers D3 S5 AP -1 hits (+1 to the D3 per extra five Squigs). Then the herd is removed as destroyed.',
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "ker-splat",
    displayName: "Ker-splat",
    description: "Treats all difficult terrain as dangerous terrain.",
    phases: ["compulsory-moves", "remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "spiked ball & chains",
    displayName: "Spiked Ball & Chains",
    aliases: ["spiked ball and chains"],
    description: "Impact Hits caused by this model have AP -3.",
    phases: ["choose-fight"],
    fight: { on: "impact", ap: 3 },
  },
  {
    id: "bonegrinder giant attacks",
    displayName: "Bonegrinder Giant Attacks",
    phases: [
      {
        subPhaseId: "choose-fight",
        description: "Instead of normal attacks, roll a D6:",
        table: {
          dice: "D6",
          rows: [
            {
              roll: "1",
              result: "'Eadbutt",
              effect: "D6+1 wounds, no armour or regeneration saves.",
            },
            {
              roll: "2",
              result: "Belly Flop",
              effect: '5" blast, Strength, AP -2.',
            },
            {
              roll: "3-4",
              result: "Mighty Swing",
              effect: "2D6 attacks, S+2, AP -3.",
            },
            {
              roll: "5",
              result: "Grind its Bones",
              effect:
                "Each base-contact infantry model tests Strength or is removed as a casualty; repeat on 4+.",
            },
            {
              roll: "6",
              result: "Crush Underfoot",
              effect: "All base-contact models suffer D6 hits at S+3, AP -3.",
            },
          ],
        },
      },
    ],
  },
  {
    id: "choppas",
    displayName: "Choppas",
    description:
      "In a turn it charged, this model may re-roll To Wound rolls of a natural 1, and its weapons' AP is 1 better. Non-magical weapons only (none of it with a magic weapon). Not its mount.",
    phases: ["choose-fight"],
    fight: {
      when: "charging",
      on: "rider",
      with: "mundane weapon",
      ap: 1,
      rerollWounds: "ones",
    },
  },
  {
    id: "da troll calla",
    displayName: "Da Troll Calla",
    lendsLdTo: "troll",
    description:
      "Unless he is fleeing, friendly Troll Mobs within Ogdruz's Command range may use his Leadership characteristic instead of their own.",
    phases: ["command", "rally", "choose-fight"],
  },
  {
    id: "ignore goblin panic",
    displayName: "Ignore Goblin Panic",
    phases: [],
    description:
      'No Panic test when a friendly Goblin unit is destroyed or Breaks within 6", or flees through this unit. A Goblin unit is all Goblins of any kind (crews too), with no Orc character in it.',
  },
  {
    id: "indiscriminate hunger",
    displayName: "Indiscriminate Hunger",
    yourTurnOnly: true,
    description:
      "Command sub-phase, if engaged: nominate an enemy unit she's fighting. It takes an Initiative test: if failed, it loses a Wound and she recovers one.",
    phases: ["command"],
  },
  {
    id: "motherly love",
    displayName: "Motherly Love",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "Instead of normal attacks, nominate an enemy unit she's fighting and roll a D6:",
        table: {
          dice: "D6",
          rows: [
            {
              roll: "1-2",
              result: "Smother",
              effect:
                '5" blast centred on the target unit: each model under it (friend or foe, not her) is hit with her Strength, AP -2.',
            },
            {
              roll: "3-4",
              result: "Mother",
              effect:
                "One model in the target's fighting rank suffers D3+1 wounds, no armour or Regeneration saves.",
            },
            {
              roll: "5-6",
              result: "Mither",
              effect:
                "The target unit suffers D6+1 hits with her Strength, no armour saves, and -1 Leadership until the end of the turn.",
            },
          ],
        },
      },
    ],
  },
  {
    id: "protect da boss",
    displayName: "Protect Da Boss",
    description:
      "While within 3\" of a friendly Troll Mob, this model can't be the target of enemy shooting or spells unless it is the closest target.",
    phases: ["conjuration", "shoot"],
    opponentOnly: true,
  },
  {
    id: "slimy shanks",
    displayName: "Slimy Shanks",
    phases: ["choose-fight"],
    description: "Enemy models attacking this model in combat have -1 To Hit.",
  },
  {
    id: "enhanced regeneration",
    displayName: "Enhanced Regeneration",
    description:
      "Models with Regeneration (X+) may re-roll failed Regeneration saves against Wounds caused by non-magical attacks.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "ignore panic",
    displayName: "Ignore Panic",
    description:
      'No Panic test when a friendly unit without Ignore Panic is destroyed or Breaks and flees within 6", or when fled through by a friendly unit without Ignore Panic.',
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    fight: "none",
  },
  {
    id: "fear of elves",
    displayName: "Fear of Elves",
    fight: "left out",
    description:
      "Elves of any type cause Fear in models with this special rule.",
    phases: [],
  },
  {
    id: "release the fanatics!",
    displayName: "Release the Fanatics!",
    aliases: ["release the fanatics"],
    description:
      'Unless fleeing or in Marching Column, a concealing unit may release Fanatics: place each within 3". They move 2D6" in your chosen direction this Compulsory Moves, randomly after that, through units; a natural double or terrain contact removes them. Can\'t be charged; can be shot as a lone character.',
    phases: [
      {
        subPhaseId: "start-of-turn",
        description:
          'Concealing units (not fleeing or in Marching Column) may release Fanatics: place each within 3" of the unit.',
        yourTurnOnly: true,
      },
      {
        subPhaseId: "compulsory-moves",
        description:
          'Fanatics move 2D6" (your chosen direction the turn released, random after), through any units. A natural double, or touching difficult/dangerous/impassable terrain or a linear obstacle, removes them. Two Fanatics colliding are both removed.',
      },
    ],
  },
  {
    id: "skulking menace",
    displayName: "Skulking Menace",
    description:
      "Nasty Skulkers hide in a Goblin Mob and must be revealed at the start of its first round of combat (placed as joined characters); removed if the unit is destroyed or flees first.",
    phases: ["choose-fight"],
  },
  {
    id: "syphoned strength",
    magic: true,
    displayName: "Syphoned Strength",
    description:
      'Within 3" of a friendly, non-fleeing Troll Mob of US 6+, +1 to Casting rolls.',
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    yourTurnOnly: true,
    fight: "none",
  },
  {
    id: "bully",
    displayName: "Bully",
    description:
      "Deploys with its war machine and can't leave it. Unless fleeing, friendly war machines within its Command range may use its Leadership.",
    phases: [],
  },
  {
    id: "doom diver",
    displayName: "Doom Diver",
    description:
      "Fires by Bombardment. After the Scatter step, you may roll D3 and move the 3\" template that many inches in any direction. Fired indirectly: on a Hit! the template scatters the Artillery dice minus D3 (min 0) in the small arrow's direction.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "'it & run",
    displayName: "'It & Run",
    phases: ["choose-fight"],
    description:
      "Should they win a round of combat, Kiknik and any Goblin Wolf Rider Mob he has joined may choose to Fall Back in Good Order rather than making a follow up or pursuit move.",
    fight: "none",
  },
  {
    id: "all sneaky like",
    displayName: "All Sneaky Like",
    phases: [{ subPhaseId: "start-of-turn", fromRound: 2 }],
    description:
      "0-1 Goblin Wolf Rider Mobs in the same muster list as Kiknik may have the Ambushers special rule for free. In addition, you may apply a +1 or -1 modifier to the result when rolling to determine if a Goblin Wolf Rider Mob with the Ambushers special rule that is currently held in reserve arrives this turn as reinforcements or is delayed.",
  },
  {
    id: "netters",
    displayName: "Netters",
    phases: ["choose-fight"],
    description:
      "When this unit's combat is chosen during Step 1.1 of any Choose & Fight Combat subphase, it may attempt to 'entangle' one enemy unit it is engaged with. Roll a D6. On a roll of 1, the unit has entangled itself. On a roll of 2+, the enemy unit is entangled. Until the end of the Combat phase, an entangled unit suffers a -1 modifier to its Strength characteristic (to a minimum of 1). Note that this modifier is not cumulative.",
  },
  {
    id: "warpaint",
    displayName: "Warpaint",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "Warpaint gives its wearer a 6+ Ward save against any wounds suffered. However, a model with this special rule can never wear armour of any sort (though they may carry a shield).",
  },
  {
    id: "oi! dis way!",
    displayName: "Oi! Dis Way!",
    // Orc and Goblin Shamans, and Troll Hags
    ldFromUnits: [
      "troll-hag",
      "orc-weirdboy",
      "orc-weirdnob",
      "goblin-oddgit",
      "goblin-oddnob",
      "night-goblin-oddgit",
      "night-goblin-oddnob",
    ],
    description:
      "Troll Horde: while within the Command range of a friendly Orc Shaman, Goblin Shaman or Troll Hag that is not fleeing, this Troll Mob may use that character's Leadership instead of its own.",
    phases: ["rally", "choose-fight"],
  },
  {
    id: "hit 'em fast and hit 'em 'ard!",
    displayName: "Hit 'em Fast and Hit 'em 'Ard!",
    description:
      "Nomadic Waaagh!: Impact Hits (1), made with the War Boar's Strength and AP -1.",
    phases: ["choose-fight"],
  },
  {
    id: "big stabbas",
    displayName: "Big Stabbas",
    grantsRules: ["impact hits (d3)"],
    description:
      "The unit has Impact Hits (D3), for the unit as a whole, not each model.",
    phases: ["choose-fight"],
  },
  {
    // a Black Orc Brawlerz army's Orc Mobs and Orc Boar Boy Mobs
    id: "oi! watch dis!",
    displayName: "Oi! Watch Dis!",
    aliases: ["oi watch dis"],
    description:
      "Once a game, in its Command sub-phase: until the end of the turn the unit has +1 To Wound, and enemies fighting it have +1 To Hit.",
    phases: ["command"],
    yourTurnOnly: true,
  },
];

export default RULES;
