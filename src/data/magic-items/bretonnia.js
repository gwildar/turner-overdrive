/** @type {import("../types").MagicItem[]} */
const ITEMS = [
  // ─── Kingdom of Bretonnia ────────────────────────────────────────────
  {
    name: "Crusader's Lance",
    type: "weapon",
    points: 60,
    effect:
      "Armour Bane (2), Furious Charge, Hatred (all enemies), Magical Attacks. Can only be used during a turn in which the wielder charged; otherwise must use hand weapon. Errantry Crusade only; cavalry or monster only.",
    rules: [
      "Armour Bane (2)",
      "Furious Charge",
      "Hatred (all enemies)",
      "Magical Attacks",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
    chargeOnly: true,
  },
  {
    name: "Frontier Axe",
    type: "weapon",
    points: 30,
    effect:
      "S+2, AP -3. Magical Attacks, Multiple Wounds (2), Requires Two Hands. Bretonnian Exiles only.",
    rules: ["Magical Attacks", "Multiple Wounds (2)", "Requires Two Hands"],
    phases: ["combat"],
    s: "S+2",
    ap: "-3",
  },
  {
    name: "Sword of the Stout Hearted",
    type: "weapon",
    points: 25,
    effect:
      "Armour Bane (1), Immune to Psychology, Magical Attacks, Requires Two Hands.",
    rules: [
      "Armour Bane (1)",
      "Immune to Psychology",
      "Magical Attacks",
      "Requires Two Hands",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-1",
  },
  {
    name: "Foebreaker",
    type: "weapon",
    points: 20,
    effect:
      "Magical Attacks. When a target suffers unsaved wounds, it must pass a Toughness test or suffer -1 to WS and Attacks (min 1) until end of next Combat phase.",
    rules: ["Magical Attacks"],
    notes: [
      "A target it wounds tests Toughness or has -1 WS and -1 Attacks until after the next combat.",
    ],
    phases: ["combat"],
    s: "S+1",
  },
  {
    name: "The Dolorous Blade",
    type: "weapon",
    points: 0,
    effect:
      "Two profiles, chosen at start of each combat round. Rapid Strikes: S user, AP -1, Extra Attacks (+D6), Magical Attacks. Deadly Blows: S+2, AP -1, Armour Bane (1), Magical Attacks, Multiple Wounds (2).",
    rules: [],
    notes: ["Choose a profile at the start of each round."],
    fight: "none",
    phases: ["combat"],
    profiles: [
      {
        name: "Rapid Strikes",
        s: "S",
        ap: "-1",
        attacks: "+D6",
        rules: ["Magical Attacks"],
      },
      {
        name: "Deadly Blows",
        s: "S+2",
        ap: "-1",
        rules: ["Magical Attacks", "Armour Bane (1)", "Multiple Wounds (2)"],
      },
    ],
  },
  {
    name: "Sorrow's End",
    type: "weapon",
    points: 0,
    effect: "Magical Attacks, Monster Slayer, Multiple Wounds (2).",
    rules: ["Magical Attacks", "Monster Slayer", "Multiple Wounds (2)"],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Anointed Armour",
    type: "armour",
    points: 45,
    effect:
      "Heavy armour (5+). While the wearer maintains the Blessing of the Lady, they are immune to Killing Blow and Multiple Wounds (X). Grail Vow, infantry or cavalry only.",
    phases: ["combat", "shooting"],
    armourBase: 5,
  },
  {
    name: "Ironspike Shield",
    type: "armour",
    points: 20,
    effect:
      "Shield. Whenever an opponent rolls a natural 1 To Hit or To Wound against the wielder in combat, they suffer a S3, AP -1 hit. Bretonnian Exiles only.",
    phases: ["combat"],
  },
  {
    name: "Dragonhide Cloak",
    type: "talisman",
    points: 0,
    effect:
      "AP of any non-magical weapon attacking the bearer is reduced by 2. Immune to Killing Blow and Multiple Wounds (X). 3+ Ward save against Flaming Attacks.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Grail Pendant",
    whenSlain: "then",
    singleUse: true,
    type: "talisman",
    points: 40,
    effect:
      "Single use. When the wearer loses their final Wound, roll a D6; on a 2+, that Wound is not lost. Grail Vow only.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Lucky Heirloom",
    type: "talisman",
    points: 25,
    effect:
      "Once per round, the bearer can re-roll a single failed To Hit, To Wound, Armour Save, or Ward Save roll. Bretonnian Exiles only.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Heart of the Wilds",
    type: "arcane-item",
    points: 40,
    effect:
      "The bearer gains +1 to casting rolls while within natural terrain features (woods, difficult terrain, dangerous terrain).",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Diadem of Power",
    type: "arcane-item",
    points: 35,
    effect:
      "When the bearer attempts to cast a Magical Vortex, Magic Missile, or Assailment spell, they gain +1 to their Casting roll. Errantry Crusade only.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Flamestrike Wand",
    singleUse: true,
    type: "arcane-item",
    points: 15,
    effect:
      "Single use. The bearer may cast Fireball from Battle Magic as a bound spell with Power Level 3. Bretonnian Exiles only.",
    // cast from the Magic panel, under its bearer
    boundSpell: { spell: "Fireball", powerLevel: 3, note: "Single use." },
    phases: ["passive"],
  },
  {
    name: "The Staff of the Elements",
    spells: { signatures: 2 },
    type: "arcane-item",
    points: 0,
    effect:
      "Lady Elisse may discard two randomly generated spells instead of one, then select two signature spells from Lore of Elementalism and/or Lore of the Lady.",
    phases: ["passive"],
  },
  {
    name: "The Seal of Parravon",
    type: "enchanted-item",
    points: 35,
    effect:
      "When the bearer makes a roll To Hit, a roll of 3+ is always a success, regardless of the target's WS.",
    phases: ["combat"],
  },
  {
    name: "Crusader's Clarion",
    type: "enchanted-item",
    points: 25,
    effect:
      "When the bearer charges, their mount and all mounts in their unit gain +1 Strength for that turn. Must be mounted on a Bretonnian Warhorse. Errantry Crusade only.",
    phases: ["combat"],
  },
  {
    name: "Wyrmbreath Vial",
    singleUse: true,
    type: "enchanted-item",
    points: 20,
    effect:
      "Single use. Breath weapon with S4, AP -1. Flaming Attacks, Magical Attacks. Bretonnian Exiles only.",
    phases: ["shooting"],
  },
  {
    name: "Chalice of Brionne",
    type: "enchanted-item",
    points: 0,
    effect:
      "Within the bearer's Command range, enemy characters attempting to use special rules or magic items requiring a Leadership test suffer -2 to Ld (min 2).",
    phases: ["strategy", "combat"],
    opponentOnly: true,
  },
  {
    name: "Banner of the Lady's Grace",
    fight: "left out",
    type: "banner",
    points: 75,
    effect:
      "The unit ignores all negative modifiers to its Leadership characteristic.",
    phases: ["passive"],
  },
  {
    name: "Crusader's Tapestry",
    // shown with the holder's special rules
    gainsRules: ["frenzy"],
    type: "banner",
    points: 40,
    effect: "The unit gains the Frenzy special rule. Errantry Crusade only.",
    phases: ["combat"],
  },
  {
    name: "Banner of Honourable Warfare",
    type: "banner",
    points: 25,
    effect:
      "The unit must re-roll any failed To Hit rolls during the first round of combat when engaged with an enemy equipped with missile weapons.",
    phases: ["combat"],
  },
  {
    name: "Banner of the Zealous Knight",
    // shown with the holder's special rules
    gainsRules: ["vanguard"],
    type: "banner",
    points: 25,
    effect: "The unit gains the Vanguard special rule. Bretonnian Exiles only.",
    phases: ["passive"],
  },
  {
    name: "Sword of the Quest",
    type: "weapon",
    points: 70,
    effect: "Choose a profile at the start of each round of combat.",
    rules: [],
    notes: ["Choose a profile at the start of each round."],
    fight: "none",
    phases: ["combat"],
    profiles: [
      {
        name: "Single-handed",
        s: "S+1",
        ap: "-1",
        rules: ["Magical Attacks", "Strike First"],
      },
      {
        name: "Double-handed",
        s: "S+2",
        ap: "-2",
        rules: [
          "Magical Attacks",
          "Multiple Wounds (2)",
          "Requires Two Hands",
          "Strike Last",
        ],
      },
    ],
  },
  {
    name: "Sword of Heroes",
    type: "weapon",
    points: 60,
    effect:
      "Magical Attacks, Monster Slayer. Always Wounds on a 5+, regardless of target Toughness.",
    rules: ["Magical Attacks", "Monster Slayer"],
    notes: ["Wounds on 5+ whatever the Toughness."],
    fight: { woundsOn: 5 },
    phases: ["combat"],
    s: "S",
  },
  {
    name: "Heartwood Lance",
    type: "weapon",
    points: 50,
    effect:
      "Magical Attacks. Cavalry or monster only. Only usable during the turn a charge occurs; otherwise must use hand weapon.",
    rules: ["Magical Attacks"],
    phases: ["combat"],
    s: "S+3",
    ap: "-3",
    chargeOnly: true,
  },
  {
    name: "Morning Star of Fracasse",
    type: "weapon",
    points: 40,
    effect:
      "Magical Attacks. If an enemy model suffers one or more unsaved wounds, any magic weapon it carries is destroyed.",
    rules: ["Magical Attacks"],
    notes: ["An enemy model it wounds loses its magic weapon."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Gilded Cuirass",
    type: "armour",
    points: 60,
    effect: "Heavy armour (5+). The wearer gains Regeneration (5+).",
    phases: ["combat", "shooting"],
    armourBase: 5,
    regen: "5+",
    fight: "none",
  },
  {
    name: "Gromril Great Helm",
    type: "armour",
    points: 40,
    effect:
      "+1 to armour value (max 2+). The wearer may re-roll natural 1s on armour save rolls.",
    phases: ["combat", "shooting"],
    armourMod: -1,
  },
  {
    name: "Mantle of the Damsel Elena",
    type: "talisman",
    points: 25,
    effect:
      "Immune to Poisoned Attacks. Any attacks with Poisoned Attacks targeting the bearer must roll To Wound normally instead.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Sirienne's Locket",
    type: "talisman",
    points: 25,
    effect: "Immune to Multiple Wounds. Infantry or cavalry only.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Valorous Standard",
    type: "banner",
    points: 60,
    effect: "When taking Break tests, roll 3D6 and discard the highest result.",
    phases: ["combat"],
  },
  {
    name: "Conqueror's Tapestry",
    type: "banner",
    points: 40,
    effect:
      "Enemy standards captured by the unit are worth 100 Victory Points each.",
    phases: ["passive"],
  },
  {
    name: "Errantry Banner",
    type: "banner",
    points: 30,
    effect:
      "The unit gains +1 Strength on a turn in which it charged. The unit also gains Impetuous.",
    phases: ["combat"],
    grantsRules: ["Impetuous"],
    label: "+1S on charge",
    fight: { when: "charging", s: 1 },
  },
  {
    name: "Banner of Châlons",
    type: "banner",
    points: 20,
    effect:
      "Enemy units may not choose Stand & Shoot as a charge reaction against this unit.",
    label: "No Stand & Shoot against it",
    phases: ["movement"],
    subPhases: ["declare-charges"],
    yourTurnOnly: true,
  },
  {
    name: "Falcon-horn of Fredemund",
    singleUse: true,
    type: "enchanted-item",
    points: 40,
    effect:
      "Single use. In the Command sub-phase, if the bearer isn't in combat, they may take a Leadership test on their own unmodified Leadership. If it's passed, enemy units can't use Fly (X) until your next Start of Turn.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Antlers of the Great Hunt",
    // shown with the holder's special rules
    gainsRules: ["move through cover"],
    type: "enchanted-item",
    points: 25,
    effect:
      "The bearer's unit gains Move Through Cover. Must be mounted on a Bretonnian Warhorse.",
    phases: ["movement"],
    subPhases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    name: "Gauntlet of the Duel",
    type: "enchanted-item",
    points: 5,
    effect: "Challenges issued by the bearer cannot be refused.",
    phases: ["combat"],
  },
  {
    name: "Silver Mirror",
    singleUse: true,
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 35,
    effect:
      "Single use. When making a Wizardly dispel attempt, roll an extra D6 and discard the lowest. If any two dice are a 1, the bearer is outclassed in the art and the attempt fails. If the spell is dispelled, its caster suffers a S4 AP -2 hit.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Sacrament of the Lady",
    singleUse: true,
    type: "arcane-item",
    points: 30,
    effect: "Single use. Add +2 to a single Casting roll.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Prayer Icon of Quenelles",
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 25,
    effect:
      '+3" to Dispel range. +1 to Dispel rolls when attempting to dispel Hex spells.',
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },

  // Knightly Virtues
  {
    name: "Virtue of Knightly Temper",
    type: "virtue",
    points: 70,
    effect:
      "During a turn in which it charged, gains Extra Attacks (+D3) and Hatred (all enemies).",
    phases: ["combat"],
    subPhases: ["choose-fight"],
    attacks: "+D3",
  },
  {
    name: "Virtue of Heroism",
    // shown with the holder's special rules
    gainsRules: ["killing blow", "monster slayer"],
    type: "virtue",
    points: 60,
    effect:
      "Unless using a magic weapon, gains Killing Blow and Monster Slayer.",
    phases: ["combat"],
    subPhases: ["choose-fight"],
  },
  {
    name: "Virtue of Stoicism",
    type: "virtue",
    points: 55,
    effect: "Model and its unit may re-roll the 2D6 when making a Break test.",
    phases: ["combat"],
    subPhases: ["choose-fight"],
  },
  {
    name: "Virtue of the Penitent",
    type: "virtue",
    points: 50,
    effect:
      "Duke, Baron or Paladin only. Gains Unbreakable but cannot join friendly units.",
    phases: ["combat"],
  },
  {
    name: "Virtue of the Ideal",
    type: "virtue",
    points: 45,
    effect:
      "Duke, Baron or Paladin only. +1 WS, +1 I, +1 A, +1 Ld. Cannot be General or join units.",
    statMods: { WS: 1, I: 1, A: 1, Ld: 1 },
    phases: ["combat"],
    fight: "none",
  },
  {
    name: "Virtue of the Impetuous Knight",
    type: "virtue",
    points: 40,
    effect:
      'Gains Impetuous. Increases maximum charge range by 3" and may apply +D3 modifier to Charge roll.',
    phases: ["movement"],
    subPhases: ["declare-charges"],
    yourTurnOnly: true,
    grantsRules: ["Impetuous"],
    chargeMod: { range: 3, tag: "Virtue", color: "orange", order: 5 },
  },
  {
    name: "Virtue of Audacity",
    type: "virtue",
    points: 35,
    effect:
      "May re-roll any failed rolls To Hit against an enemy model with a higher WS.",
    phases: ["combat"],
  },
  {
    name: "Virtue of Purity",
    type: "virtue",
    points: 30,
    effect:
      "Always benefits from Blessings of the Lady. Always has a 5+ Ward save.",
    phases: ["combat", "shooting"],
    ward: "5+",
  },
  {
    name: "Virtue of Duty",
    type: "virtue",
    points: 25,
    effect:
      "Duke, Baron or Paladin only. +1 combat result bonus while the General is alive.",
    phases: ["combat"],
    combatResNote: "+1 while the General is alive",
    subPhases: ["choose-fight"],
  },
  {
    name: "Virtue of the Joust",
    type: "virtue",
    points: 20,
    effect: "May re-roll any failed rolls To Wound when using a lance.",
    phases: ["combat"],
  },
  {
    name: "Virtue of Confidence",
    type: "virtue",
    points: 15,
    effect:
      "Must always issue and accept challenges. May re-roll failed To Hit rolls during challenges.",
    phases: ["combat"],
  },
  {
    name: "Virtue of Noble Disdain",
    type: "virtue",
    points: 10,
    effect:
      "May re-roll any failed rolls To Hit during the first round of combat vs enemies with missile weapons.",
    phases: ["combat"],
  },
  {
    name: "Virtue of Discipline",
    marchesFreely: true,
    type: "virtue",
    points: 5,
    effect:
      'Model and its unit can march within 8" of an enemy without a Leadership test.',
    phases: ["movement"],
    subPhases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    name: "Virtue of Empathy",
    type: "virtue",
    joinRules: { mayJoin: ["peasantry"] },
    points: 5,
    effect:
      "Duke, Baron or Paladin only. Can join units with the Peasantry special rule.",
    phases: ["passive"],
  },

  // ─── Pledges of Honour (Questing Host) ──────────────────────────────
  // Sworn by characters (noble) or units (knightly) with a Chivalrous Vow;
  // Battle Builder lists them like items. Most score at the end of the game
  // (see the Pledges of Honour panel on the Scoring step).
  {
    name: "Pledge of Conquest",
    type: "pledge",
    points: 0,
    effect:
      "Noble pledge (character). Should the character be within your opponent's deployment zone at the end of the battle, you win a bonus of 50 Victory Points.",
    phases: ["scoring"],
  },
  {
    name: "Pledge of the Duel",
    type: "pledge",
    points: 0,
    effect:
      "Noble pledge (character), 0-1 per army. If the character slays the enemy General during a challenge, you win a bonus of 100 Victory Points.",
    phases: ["combat", "scoring"],
  },
  {
    name: "Pledge of the Hunter",
    // shown with the holder's special rules
    gainsRules: ["monster slayer"],
    type: "pledge",
    points: 0,
    effect:
      "Noble pledge (character), 0-1 per army. The character gains the Monster Slayer special rule, but can't purchase a magic weapon. Should they fail to slay any enemy models whose troop type is 'monster' during the battle, your opponent wins a bonus of 150 Victory Points.",
    phases: ["combat", "scoring"],
  },
  {
    name: "Pledge of the Mage-slayer",
    type: "pledge",
    points: 0,
    effect:
      "Noble pledge (character). If the character slays an enemy Wizard in combat, you win a bonus of 50 Victory Points.",
    phases: ["combat", "scoring"],
    fight: "none",
  },
  {
    name: "Pledge of Victory",
    // shown with the holder's special rules
    gainsRules: ["killing blow"],
    type: "pledge",
    points: 0,
    effect:
      "Noble pledge (character), 0-1 per army. The character gains the Killing Blow special rule. Should they fail to slay the enemy Battle Standard Bearer during the battle, your opponent wins a bonus of 100 Victory Points.",
    phases: ["combat", "scoring"],
  },
  {
    name: "Pledge of Wrath",
    tracks: {
      label:
        'Destroyed or ran down an enemy unit: +1 Attack, +3" Command range',
      change: { a: 1 },
      commandRange: 3,
      once: true,
    },
    type: "pledge",
    points: 0,
    effect:
      'Noble pledge (character). Should the character destroy an enemy unit in combat, or run one down in a pursuit, they gain +1 Attacks and +3" Command range for the rest of the game.',
    phases: ["combat"],
  },
  {
    name: "Pledge of the Beast-slayer",
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit), 0-1 per army. If the unit destroys an enemy unit in combat whose troop type is 'monstrous infantry', 'monstrous cavalry', 'monstrous creature' or 'behemoth' during the battle, you win a bonus of 50 Victory Points.",
    phases: ["combat", "scoring"],
  },
  {
    name: "Pledge of Liberation",
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit). Should the unit be entirely within your opponent's deployment zone at the end of the battle, you win a bonus of 50 Victory Points.",
    phases: ["scoring"],
  },
  {
    name: "Pledge of Honourable Warfare",
    // shown with the holder's special rules
    gainsRules: ["furious charge"],
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit), 0-1 per army. The unit gains the Furious Charge special rule. Should it fail to win a round of combat against an enemy unit equipped with missile weapons during the battle, your opponent wins a bonus of 100 Victory Points.",
    phases: ["combat", "scoring"],
  },
  {
    name: "Pledge of Protection",
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit), 0-1 per army. If the unit is controlling an objective (a treasure trove, baggage train, special feature, battlefield quarter, etc.) at the end of the battle, you win a bonus of 50 Victory Points.",
    phases: ["scoring"],
  },
  {
    name: "Pledge of Swift Rebuttal",
    // shown with the holder's special rules
    gainsRules: ["counter charge"],
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit), Questing Knights only. The unit gains the Counter Charge special rule, but your opponent wins a bonus of 50 Victory Points for each failed charge the unit makes during the battle.",
    phases: ["movement", "scoring"],
    subPhases: ["declare-charges", "scoring"],
  },
  {
    name: "Pledge of Annihilation",
    tracks: {
      label: "Destroyed or ran down an enemy unit: gains Hatred (all enemies)",
      rules: "Hatred (all enemies)",
      once: true,
    },
    type: "pledge",
    points: 0,
    effect:
      "Knightly pledge (unit), 0-1 per army. +1 Weapon Skill. Should the unit destroy an enemy unit in combat, or run one down in a pursuit, it gains Hatred (all enemies) for the rest of the game. If it is able to declare a charge in its Declare Charges & Charge Reactions sub-phase, it must do so.",
    statMods: { WS: 1 },
    phases: ["movement", "combat"],
    subPhases: ["declare-charges", "choose-fight"],
    yourTurnPhases: ["movement"],
  },
];

export default ITEMS;
