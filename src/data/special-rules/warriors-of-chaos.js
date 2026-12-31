/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "warriors duel",
    displayName: "Warriors' Duel",
    phases: [],
    description:
      "Before the first-turn roll-off, either player may propose a Warriors' Duel. Each side nominates one champion (infantry or cavalry, exactly 1 Wound). Champions fight in a challenge until one falls — the winner's army takes the first turn. If both fall simultaneously, revert to a standard roll-off. If the opponent declines, Wolves of the Sea automatically takes the first turn.",
  },
  {
    id: "caged fury",
    displayName: "Caged Fury",
    description:
      "Take a Leadership test. If failed, roll immediately on the Hellcannon Misfire table.",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    id: "sacrifice",
    magic: true,
    displayName: "Sacrifice",
    description:
      "Only while joined to a unit: before a Casting roll, remove one model of the unit as a casualty and add its Wounds characteristic to the result (doesn't negate a double 1).",
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    yourTurnOnly: true,
    fight: "none",
  },
  {
    id: "thralls of chaos",
    displayName: "Thralls of Chaos",
    joinRules: { joinsOnly: ["dark pawns"] },
    description:
      "Cannot be your General and can only join a unit with the Dark Pawns rule.",
    phases: [],
  },
  {
    id: "dark pawns",
    displayName: "Dark Pawns",
    description:
      "Friendly units don't take Panic tests when this unit is destroyed or Breaks within 6\", or when it flees through them.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    fight: "none",
  },
  {
    id: "unseen threat",
    displayName: "Unseen Threat",
    description:
      'In reserve: +1 or -1 to the roll for arriving as reinforcements. Arrives more than 4" (not 8") from enemy units.',
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    id: "rampant mutation",
    displayName: "Rampant Mutation",
    description:
      "When this unit's combat is chosen, roll D6 for its mutation, lasting this Combat phase.",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "When this unit's combat is chosen, roll D6 for its mutation, lasting this Combat phase.",
        table: {
          dice: "D6",
          rows: [
            { roll: "1-2", result: "Venomous Fangs: Poisoned Attacks" },
            { roll: "3-4", result: "Razor Talons: all attacks AP -2" },
            { roll: "5-6", result: "Decapitating Claws: Killing Blow" },
          ],
        },
      },
    ],
  },
  {
    id: "relentless warriors",
    displayName: "Relentless Warriors",
    description: "6+ Ward save against wounds from non-magical enemy attacks.",
    phases: [],
    ward: "6+ (non-magical)",
  },
  {
    id: "warped form",
    displayName: "Warped Form",
    description:
      "When this unit's combat is chosen, pick a Transfiguration lasting until your next Start of Turn.",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "When this unit's combat is chosen, pick a Transfiguration lasting until your next Start of Turn.",
        table: {
          resultLabel: "Transfiguration",
          rows: [
            {
              result: "Enlarged Claws",
              effect: "Weapons' AP improved by 1 and Armour Bane (2)",
            },
            {
              result: "Barbed Protrusions",
              effect: "Extra Attacks (+1)",
            },
            {
              result: "Toughened Flesh",
              effect: "+1 Toughness and armour value improved by 2",
            },
          ],
        },
      },
    ],
  },
  {
    id: "explosive demise",
    displayName: "Explosive Demise",
    whenSlain: "then",
    description:
      'When this model loses its last Wound, before it is removed from play, every unit (friend or foe) within 6" suffers D6 Strength 5 hits, each with AP -2.',
    phases: ["choose-fight"],
  },
  {
    id: "warpfire aura",
    displayName: "Warpfire Aura",
    description:
      'Other models (friend and foe) cannot make Ward saves while within 3" of this model.',
    phases: ["choose-fight", "shoot"],
  },
  {
    id: "fire and chaos",
    displayName: "Fire and Chaos",
    aliases: ["fire & chaos"],
    description:
      "5+ Ward save against wounds caused by attacks with the Magical Attacks or Flaming Attacks special rule.",
    phases: ["choose-fight"],
    ward: "5+ (Magical or Flaming Attacks)",
  },
  {
    id: "handler",
    displayName: "Handler",
    description:
      "Deploys with its Chaos Warhounds unit and can't leave it. Unless fleeing, friendly Chaos Warhound units within its Command range may use its Leadership.",
    phases: [],
  },
  {
    id: "breath of change",
    oncePerGame: true,
    displayName: "Breath of Change",
    description:
      "Once per game, instead of Dark Fire or Fumes of Contagion: flame template from the front arc; every model hit (friend or foe) takes a Toughness test — failed = removed as a casualty.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "spirit of galrauch",
    displayName: "Spirit of Galrauch",
    fight: "left out",
    description:
      "Take a Leadership test. If failed, until next turn: Wizard Level 1 (one spell per turn), Random Movement (2D6), and in combat D3 of his attacks hit himself (those wounds count for the enemy's combat result).",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    id: "two-headed dragon",
    displayName: "Two-headed Dragon",
    description:
      "May use Dark Fire of Chaos or Fumes of Contagion in its Shooting phase, not both.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "cult of the carrion crow",
    displayName: "Cult of the Carrion Crow",
    statMods: { T: 1 },
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description: "Models in this Chaotic Cult have +1 Toughness.",
    fight: "none",
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "chainmaker",
    displayName: "Chainmaker",
    phases: ["choose-fight", "scoring"],
    description:
      "Any enemy standard captured by Frydaal or any unit she has joined is worth 100 Victory Points as a trophy of war.",
    fight: "none",
  },
  {
    id: "commander & captain",
    displayName: "Commander & Captain",
    phases: ["command", "rally", "choose-fight"],
    description:
      "Unless she is fleeing, friendly units of Chaos Marauders, Marauder Horsemen, Marauder Tribe Huscarls and Marauder Tribe Berserkers gain a +1 modifier to their Leadership characteristic whilst within Frydaal's Command range (to a maximum of 10).",
  },
  {
    id: "cult of the bloodied hound",
    displayName: "Cult of the Bloodied Hound",
    phases: ["choose-fight"],
    description:
      "Models belonging to this Chaotic Cult gain a +1 modifier to their Weapon Skill characteristic.",
    statMods: { WS: 1 },
  },
  {
    id: "cult of the fell raptor",
    displayName: "Cult of the Fell Raptor",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "Models belonging to this Chaotic Cult gain a 6+ Ward save against any wounds suffered that were caused by a non-magical enemy attack.",
  },
  {
    id: "cult of the slithering serpent",
    displayName: "Cult of the Slithering Serpent",
    phases: ["choose-fight"],
    description:
      "Models belonging to this Chaotic Cult gain the Poisoned Attacks special rule.",
    fight: { with: "mundane weapon", poisoned: true },
  },
  {
    id: "peerless raider",
    displayName: "Peerless Raider",
    phases: [{ subPhaseId: "start-of-turn", fromRound: 2 }],
    description:
      "0-1 unit of Chaos Marauders or Marauder Horsemen in the same muster list as Frydaal may have the Ambushers special rule for free. In addition, if Frydaal is your General, you may apply a +1 or -1 modifier to the result when rolling to determine if she or any unit of Chaos Marauders, Marauder Horsemen, Marauder Tribe Huscarls or Marauder Tribe Berserkers with the Ambushers special rule that is currently held in reserve arrives this turn as reinforcements or is delayed.",
  },
  {
    id: "sea-born raiders",
    displayName: "Sea-Born Raiders",
    phases: [{ subPhaseId: "start-of-turn", fromRound: 2 }],
    description:
      "Units of Chaos Marauders and Marauder Horsemen within a Wolves of the Sea army may have the Ambushers special rule for +1 point per model. Aspiring Champions whose troop type is 'infantry' or 'cavalry' within a Wolves of the Sea army may have the Ambushers special rule for +10 points per model.",
  },
  {
    id: "steeds of darkness",
    displayName: "Steeds of Darkness",
    description:
      "Heralds of Darkness: when this unit makes a Charge, Flee or Pursuit roll, it may re-roll any dice that roll a natural 1, before discarding any dice it must discard.",
    phases: ["declare-charges", "compulsory-moves", "choose-fight"],
    fight: "none",
  },
  {
    id: "favour of the gods",
    displayName: "Favour of the Gods",
    description:
      "Wolves of the Sea: a character who kills their opponent in a challenge must immediately roll on the Gaze of the Gods table. A unit that claims an enemy standard as a trophy of war may immediately roll on it too (for the unit).",
    phases: ["choose-fight"],
    gazeWhen: { character: "Challenge won?", unit: "Standard taken?" },
    fight: "none",
  },
  {
    id: "hellcannon misfire table",
    displayName: "Hellcannon Misfire Table",
    description:
      'D6: 1 Free at Last! Every unit within 3D6" suffers D6 Strength 5 hits, AP -1; then the Hellcannon is removed. 2-4 Chomp! Remove one Chaos Dwarf Handler. 5-6 Blooood! It moves 3D6" as a Random Movement compulsory move.',
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "praising the gods",
    oncePerGame: true,
    displayName: "Praising the Gods",
    description:
      "Once per game, in the Command sub-phase of its turn, a Chaotic Cult unit may take a Leadership test: if passed, its Cult models gain their Cult's benefit until its next Start of Turn sub-phase.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "spawn of khorne",
    displayName: "Spawn of Khorne",
    grantsRules: ["killing blow"],
    description: "Spawn of Khorne have Killing Blow.",
    phases: ["choose-fight"],
    fight: {
      onSix: {
        noArmour: ["RI", "HI", "MI", "LC", "HC", "MCa", "WB"],
        slays: true,
      },
    },
  },
  {
    id: "spawn of nurgle",
    displayName: "Spawn of Nurgle",
    grantsRules: ["poisoned attacks"],
    description: "Spawn of Nurgle have Poisoned Attacks.",
    phases: ["choose-fight"],
    fight: { poisoned: true },
  },
  {
    id: "spawn of slaanesh",
    displayName: "Spawn of Slaanesh",
    grantsRules: ["strike first"],
    description: "Spawn of Slaanesh have Strike First.",
    phases: ["choose-fight"],
  },
  {
    id: "spawn of tzeentch",
    displayName: "Spawn of Tzeentch",
    grantsRules: ["flaming attacks", "magical attacks"],
    description: "Spawn of Tzeentch have Flaming Attacks and Magical Attacks.",
    phases: ["choose-fight"],
  },
  {
    // a Ruinous Cults army's Chaos Marauders and Marauder Horsemen
    id: "the eyes of chaos",
    displayName: "The Eyes of Chaos",
    description:
      "While an Exalted Sorcerer has joined the unit, its champion has Gaze of the Gods.",
    phases: ["choose-fight"],
  },
];

export default RULES;
