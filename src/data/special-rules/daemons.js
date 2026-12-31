/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "daemonic",
    displayName: "Daemonic",
    joining: "both",
    description:
      "5+ Ward save against wounds caused by non-magical attacks. Also grants: Daemonic Instability, Fear, Immune to Psychology, Magical Attacks, Unbreakable, Warp-spawned. Characters cannot join units without this rule.",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    ward: "5+ (non-magical)",
    fight: {
      fear: true,
      fearless: true,
      instability: true,
      holds: "unbreakable",
      magical: true,
    },
  },
  {
    id: "daemonic instability",
    displayName: "Daemonic Instability",
    description:
      "If combat is lost, take a Leadership test with +1 modifier per combat result point lost. If failed, lose Wounds equal to the amount failed by. Double 6 = unit is immediately removed from play.",
    phases: ["choose-fight"],
    fight: { instability: true },
  },
  {
    id: "daemonic locus",
    displayName: "Daemonic Locus",
    description:
      'Friendly units with the same Daemonic Alignment within 12" reduce Daemonic Instability wounds by 1. Natural double 6 on Daemonic Instability test while within 12" does not destroy the unit.',
    phases: ["choose-fight"],
  },
  {
    id: "daemon of khorne",
    displayName: "Daemon of Khorne",
    joinRules: { group: "alignment" },
    aliases: ["daemons of khorne"],
    description:
      "Hatred (Daemons of Slaanesh). During a turn in which it charged, gains +1 Strength (not its mount).",
    phases: ["choose-fight"],
    fight: { when: "charging", on: "rider", s: 1 },
  },
  {
    id: "daemon of nurgle",
    displayName: "Daemon of Nurgle",
    joinRules: { group: "alignment" },
    aliases: ["daemons of nurgle"],
    description:
      "Hatred (Daemons of Tzeentch). Enemy models directing attacks against this model must re-roll To Hit rolls of a natural 6.",
    phases: ["choose-fight"],
  },
  {
    id: "daemon of slaanesh",
    displayName: "Daemon of Slaanesh",
    joinRules: { group: "alignment" },
    aliases: ["daemons of slaanesh"],
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          'Hatred (Daemons of Khorne). +1" maximum charge range and +1 to Charge/Pursuit roll result.+1" maximum charge range and +1 to Charge/Pursuit roll result.',
      },
      {
        subPhaseId: "choose-fight",
        description: "+1 to Pursuit roll result.",
      },
    ],
  },
  {
    id: "daemon of tzeentch",
    displayName: "Daemon of Tzeentch",
    fight: "left out",
    joinRules: { group: "alignment" },
    aliases: ["daemons of tzeentch"],
    description:
      "Hatred (Daemons of Nurgle). If a Wizard with this rule, gains +1 to Casting rolls.",
    phases: ["conjuration"],
  },
  {
    id: "infernal favour",
    displayName: "Infernal Favour",
    description:
      "Reduce the wounds suffered from Daemonic Instability by the number in brackets. Not cumulative: a unit uses the highest Infernal Favour value among its models.",
    phases: ["choose-fight"],
    fight: { steadies: "param" },
  },
  {
    id: "scintillating sorcery",
    grantsSpell: true,
    magic: true,
    displayName: "Scintillating Sorcery",
    description:
      "Knows one spell of its Daemonic Alignment (chosen before deployment), cast as a Bound spell with Power Level equal to the unit's current Rank Bonus.",
    phases: ["conjuration", "shoot"],
    yourTurnOnly: true,
  },
  {
    id: "attention seeker",
    displayName: "Attention Seeker",
    description:
      "Every model in the unit can issue and accept challenges as if it were a character.",
    phases: ["choose-fight"],
  },
  {
    id: "slime trail",
    displayName: "Slime Trail",
    description:
      "Enemy units cannot claim bonus combat result for being engaged in this unit's flank or rear.",
    phases: ["choose-fight"],
  },
  {
    id: "soporific musk",
    displayName: "Soporific Musk",
    description:
      "Enemy models engaged with this model cannot use Strike First; enemies without Strike First are subject to Strike Last.",
    phases: ["choose-fight"],
  },
  {
    id: "brazen wheels",
    displayName: "Brazen Wheels",
    description: "Stomp Attacks have AP -3 (not against Behemoths).",
    phases: ["choose-fight"],
  },
  {
    id: "daemonic charge",
    displayName: "Daemonic Charge",
    description: "Impact Hits caused by this model have AP -2.",
    phases: ["choose-fight"],
    fight: { on: "impact", ap: 2 },
  },
  {
    id: "slashing attack",
    displayName: "Slashing Attack",
    description:
      "May fly over a single unengaged enemy unit during Remaining Moves. That unit suffers D3 S4 AP- hits per model that flew over it.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "gorefeast",
    displayName: "Gorefeast",
    description:
      "For each Wound an enemy loses to this model's Impact Hits, roll D6: on a 6 it recovers a Wound.",
    phases: ["choose-fight"],
  },
  {
    id: "totem of endless bloodletting",
    displayName: "Totem of Endless Bloodletting",
    description:
      "Friendly Daemons of Khorne within its Command range that charged this turn re-roll To Hit rolls of a natural 1 in combat.",
    phases: ["choose-fight"],
    yourTurnOnly: true,
  },
  {
    id: "plague proboscis",
    displayName: "Plague Proboscis",
    description: "+1 Initiative for the Rot Flies (not their riders).",
    phases: ["choose-fight"],
    statMods: { I: 1 },
    statModsOn: ["Rot Fly"],
  },
];

export default RULES;
