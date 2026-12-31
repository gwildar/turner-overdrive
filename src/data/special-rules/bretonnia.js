/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "untutored arcanist",
    magic: true,
    displayName: "Untutored Arcanist",
    description:
      "When rolling on the Miscast table, roll an extra D6 and discard the highest result.",
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    fight: "none",
  },
  {
    id: "blessings of the lady",
    prayedBlessing: true,
    displayName: "Blessings of the Lady",
    description:
      "6+ Ward save (5+ vs S5+). Lost if the unit flees or a character refuses a challenge.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "finest warhorses",
    fleeRerollOnes: true,
    displayName: "Finest Warhorses",
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          "Re-roll any natural 1s on Charge, Flee, or Pursuit rolls (before discarding dice).",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "Re-roll any natural 1s on Flee or Pursuit rolls (before discarding dice).",
      },
    ],
    fight: "none",
  },
  {
    id: "crusader's zeal",
    displayName: "Crusader's Zeal",
    chargeMod: { range: 1, tag: "Zeal", color: "orange", order: 2 },
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          '+1" to maximum charge range and +1 to Charge roll result. Also gains Impetuous.',
      },
    ],
  },
  {
    id: "earn your spurs",
    displayName: "Earn Your Spurs",
    description:
      'Enemy standards captured worth 100 VPs. Within 6" of a Grail Vow model or Lord of Bretonnia, re-roll natural 1s To Hit.',
    phases: ["choose-fight"],
  },
  {
    id: "Peasant's Duty",
    displayName: "Peasant's Duty",
    description:
      'This character and their unit may Give Ground instead of Falling Back in Good Order, and take no Panic test when friendly Levies Break within 6". Unless this character is fleeing, friendly Levies within their Command range may re-roll failed Panic tests.',
    phases: ["choose-fight"],
  },
  {
    id: "the grail vow",
    magicalAttacks: true,
    combatVow: true,
    keepsBlessing: true,
    displayName: "The Grail Vow",
    joinRules: {
      joinsNot: ["peasantry"],
      joinedOnlyBy: ["the grail vow", "shield of the lady"],
      replaces: ["the knights vow", "the questing vow"],
    },
    description:
      "Immune to Psychology, Magical Attacks, Stubborn. Cannot refuse challenges.",
    phases: ["choose-fight"],
    ward: "6+ (5+ vs S5+)",
    fight: { fearless: true, magical: true, holds: "stubborn" },
  },
  {
    id: "the questing vow",
    combatVow: true,
    displayName: "The Questing Vow",
    joinRules: {
      joinsNot: ["peasantry"],
      joinedNotBy: ["the knights vow", "peasantry"],
      replaces: ["the knights vow"],
    },
    description:
      "Stubborn. Re-roll failed Fear, Panic and Terror tests. No Panic test when a friendly Peasantry unit is destroyed within 6\", or flees through this unit. Can't use a lance, magic or not.",
    phases: ["choose-fight"],
    fight: { holds: "stubborn", rerollFear: true },
  },
  {
    id: "exile's vow",
    displayName: "The Exile's Vow",
    aliases: ["the exile's vow", "the exile's vow (replaces the knight's vow)"],
    joinRules: { replaces: ["the knights vow"] },
    description:
      "Replaces The Knight's Vow. Stubborn and Veteran. No Panic test when a friendly Levies or Peasantry unit is destroyed within 6\", or flees through this unit.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    grantsRules: ["stubborn", "veteran"],
    fight: { holds: "stubborn", rerollFear: true },
  },
  {
    id: "peasantry",
    displayName: "Peasantry",
    joining: "character",
    ldFromRules: ["the knights vow", "the questing vow", "the grail vow"],
    description:
      "Within 6\" of a non-fleeing Knight's/Questing/Grail Vow model, may use that model's Ld. Standard cannot be taken as a trophy.",
    phases: ["command", "rally", "choose-fight"],
  },
  {
    id: "blessed knight",
    displayName: "Blessed Knight",
    phases: [],
    description:
      "The Green Knight has a 5+ Ward save against any wounds suffered.",
    ward: "5+",
  },
  {
    id: "guardian of the sacred sites",
    displayName: "Guardian of the Sacred Sites",
    whenSlain: "after",
    description:
      "Not deployed. Each Start of Turn he is off the battlefield, roll D6: 3+ awakens him (automatic from round 5).",
    phases: [
      {
        subPhaseId: "start-of-turn",
        description:
          "If the Green Knight is not on the battlefield, roll D6: 3+ awakens him (automatic from round 5).",
        yourTurnOnly: true,
      },
      {
        subPhaseId: "compulsory-moves",
        description:
          'If awakened this turn, place him completely within any natural terrain feature (woods, difficult or dangerous terrain), not within 1" of an enemy.',
        yourTurnOnly: true,
        unlessRecorded: "Guardian of the Sacred Sites",
      },
      {
        subPhaseId: "remaining-moves",
        description:
          'Instead of moving, if completely within natural terrain and not in combat, may be removed and placed completely within a different natural terrain feature (not within 1" of an enemy). Cannot move again this phase.',
        yourTurnOnly: true,
      },
    ],
  },
  {
    id: "aura of the fay",
    displayName: "Aura of the Fay",
    whenSlain: "after",
    description:
      "When slain he is removed but may be awakened again with Guardian of the Sacred Sites, at a cumulative -1 to the roll and -1 Wounds characteristic (min 1) each time. The enemy only scores Victory Points for him the first time.",
    phases: ["start-of-turn"],
    yourTurnOnly: true,
  },
  {
    id: "arcane backlash",
    magic: true,
    displayName: "Arcane Backlash",
    phases: [
      {
        subPhaseId: "conjuration",
        opponentOnly: true,
        description:
          "+1 to Dispel rolls. On any natural double (except double 1), the spell is unbound and the casting Wizard loses a Wound.",
      },
      {
        subPhaseId: "remaining-moves",
        opponentOnly: true,
        description:
          "+1 to Dispel rolls vs Conveyance spells. On any natural double (except double 1), the spell is unbound and the casting Wizard loses a Wound.",
      },
      {
        subPhaseId: "shoot",
        opponentOnly: true,
        description:
          "+1 to Dispel rolls vs Magic Missiles. On any natural double (except double 1), the spell is unbound and the casting Wizard loses a Wound.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "+1 to Dispel rolls vs Assailment spells. On any natural double (except double 1), the spell is unbound and the casting Wizard loses a Wound.",
      },
    ],
    fight: "none",
  },
  {
    id: "lance formation",
    displayName: "Lance Formation",
    formation: "lance",
    description:
      "A unit in Lance formation with Unit Strength 5+ claims +1 combat result.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "the knights vow",
    displayName: "The Knight's Vow",
    joinRules: { joinsNot: ["peasantry"], joinedNotBy: ["peasantry"] },
    aliases: ["the knight's vow"],
    description:
      'No Panic test when a friendly Peasantry unit is destroyed within 6", or flees through this unit. Cannot be joined by (or join) Peasantry characters/units.',
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    fight: "none",
  },
  {
    id: "aura of the lady",
    displayName: "Aura of the Lady",
    description: "Any unit this character has joined gains Magical Attacks.",
    phases: ["choose-fight"],
  },
  {
    id: "shield of the lady",
    displayName: "Shield of the Lady",
    description:
      "In a joined unit of US 10+ with a Chivalrous Vow, may retire to the rear at any time: cannot attack or be attacked, but still confers Leadership and rules and may cast as if in the fighting rank.",
    phases: ["choose-fight"],
  },
  {
    id: "grail reliquae",
    displayName: "Grail Reliquae",
    description:
      'Counts as six models (2 in each of the first three ranks), and as standard bearer and musician. Cannot lose Wounds while Battle Pilgrims remain. Within 12" of a non-fleeing friendly Grail Vow model, the unit is Immune to Psychology and Unbreakable.',
    phases: ["choose-fight"],
  },
  {
    id: "retinue of the saints",
    displayName: "Retinue of the Saints",
    description:
      "Army may include one Grail Reliquae per character or unit with the Grail Vow.",
    phases: [],
  },
  {
    id: "living saints",
    displayName: "Living Saints",
    description:
      "Every model in the unit can issue and accept challenges as if it were a character.",
    phases: ["choose-fight"],
  },
  {
    id: "the wyrm slayer",
    displayName: "The Wyrm Slayer",
    tracks: {
      label: "Killed a monster or monstrous model in combat: gains Terror",
      rules: "Terror",
      once: true,
    },
    description:
      "If he kills an enemy monstrous infantry, monstrous cavalry, monstrous creature or behemoth in combat, he gains Terror for the rest of the game.",
    phases: ["choose-fight"],
    fight: "none",
  },

  // ─── Questing Host (Army of Infamy) ─────────────────────────────────
  {
    id: "acts of gallantry",
    displayName: "Acts of Gallantry",
    description:
      'Questing Host: whilst a Grail Reliquae is within 12" of a model that has the Questing Vow and is not fleeing, its unit gains the Immune to Psychology and Unbreakable special rules.',
    phases: ["declare-charges", "choose-fight"],
  },
  {
    id: "blessed triptych",
    displayName: "Blessed Triptych",
    fight: { holds: "stubborn" },
    description: "Carried by the Grail Monk: his unit gains Stubborn.",
    grantsRules: ["stubborn"],
    phases: [],
  },
  {
    id: "campaign yeomen",
    displayName: "Campaign Yeomen",
    aliases: ["'campaign yeomen'"],
    statSets: { WS: 3 },
    grantsRules: ["veteran"],
    description:
      "Questing Host (0-1 unit of Men-at-Arms): Weapon Skill 3 and the Veteran special rule.",
    phases: [],
  },
  {
    id: "holy weapons",
    displayName: "Holy Weapons",
    description:
      "Questing Host: non-magical great weapons wielded by models with the Questing Vow have Armour Bane (2) instead of Armour Bane (1), and the Magical Attacks special rule.",
    phases: ["choose-fight"],
  },
  {
    id: "questing heroes",
    displayName: "Questing Heroes",
    description:
      "Questing Host: characters with a Chivalrous Vow may swear a Noble Pledge of Honour, and units with a Chivalrous Vow a Knightly Pledge of Honour. A unit that has lost the Blessing of the Lady regains it as soon as it completes its Pledge of Honour.",
    phases: [],
  },
  {
    id: "warriors of faith",
    wardNeedsBlessing: true,
    displayName: "Warriors of Faith",
    ward: "5+",
    description:
      "Questing Host: whilst they have the Blessing of the Lady, models with the Questing Vow have a 5+ Ward save against any wounds suffered, whatever the Strength of the attack.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "burning braziers",
    displayName: "Burning Braziers",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "The longbows of a unit equipped with burning braziers gain the Flaming Attacks special rule.",
  },
  {
    id: "defensive stakes",
    displayName: "Defensive Stakes",
    phases: ["deployment", "choose-fight"],
    description:
      "When a unit equipped with defensive stakes is deployed, the stakes are placed in base contact with its front arc and will remain there for the duration of the game, unless the unit moves - should the unit move for any reason (including reforming), the stakes are lost and are removed from play. All measurement to and from the unit is done from the unit itself - ignore the stakes. Enemy units can charge the front of a unit equipped with defensive stakes as normal but do not have to physically cross the stakes to do so. Instead, the front rank of a charging unit moves into base contact with the stakes, making a disordered charge and becoming Disrupted. A model whose troop type is cavalry or chariot must make a Dangerous Terrain test if it ends its charge move in base contact with the stakes.",
  },
  {
    id: "the crusader's vow",
    displayName: "The Crusader's Vow",
    aliases: ["the crusader's vow (replaces the knight's vow)"],
    joinRules: {
      joinsNot: ["peasantry"],
      joinedNotBy: ["peasantry"],
      replaces: ["the knights vow"],
    },
    grantsRules: ["veteran"],
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "The Crusader's Vow is a Chivalrous Vow. A model with this Chivalrous Vow has the Veteran special rule. In addition, a model with this Chivalrous Vow does not have to make a Panic test when a friendly unit with the Peasantry special rule is destroyed whilst within 6\" of it, or when it is fled through by a friendly unit with the Peasantry special rule. A unit with this Chivalrous Vow cannot be joined by a character with the Peasantry special rule. A character with this Chivalrous Vow cannot join a unit with the Peasantry special rule.",
    fight: { rerollFear: true },
  },
  {
    id: "reclaimed glory",
    displayName: "Reclaimed Glory",
    description:
      "Bretonnian Exiles: the army can't pray for the Blessings of the Lady. A unit with Blessings of the Lady gains its benefits when it makes an overrun, or contacts a fleeing enemy with a charge or pursuit; a character who kills an enemy character in a challenge gains them for itself and its unit. Once lost, they can't be regained this way.",
    phases: ["choose-fight"],
    fight: "none",
  },
];

export default RULES;
