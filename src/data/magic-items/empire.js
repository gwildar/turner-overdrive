/** @type {import("../types").MagicItem[]} */
const ITEMS = [
  // ─── Empire ──────────────────────────────────────────────────────────
  {
    name: "Runefang",
    type: "weapon",
    points: 100,
    effect:
      "S, AP -2. Magical Attacks, Strike First. When rolling To Wound, a roll of 2+ is always a success regardless of the target's Toughness.",
    rules: ["Magical Attacks", "Strike First"],
    notes: ["Wounds on 2+ whatever the Toughness."],
    fight: { woundsOn: 2 },
    phases: ["combat"],
    s: "S",
    ap: "-2",
  },
  {
    name: "Mace of Helsturm",
    type: "weapon",
    points: 65,
    effect:
      "Two profiles, chosen each combat round. Single-Handed: S, Magical Attacks. Double-Handed: S10, AP -5, Magical Attacks, Multiple Wounds (D6), Requires Two Hands. When double-handed, the wielder makes only one attack.",
    rules: [],
    notes: ["Choose a profile each round of combat."],
    fight: "none",
    phases: ["combat"],
    profiles: [
      {
        name: "Single-handed",
        s: "S",
        ap: "\u2014",
        rules: ["Magical Attacks"],
      },
      {
        name: "Double-handed",
        s: "10",
        ap: "-5",
        rules: [
          "Magical Attacks",
          "Multiple Wounds (D6)",
          "Requires Two Hands",
        ],
        notes: ["The wielder makes one attack."],
      },
    ],
  },
  {
    name: "Hammer of Righteousness",
    type: "weapon",
    points: 50,
    effect:
      "S+2, AP -2. Magical Attacks, Requires Two Hands, Strike Last. Each hit forces a Leadership test; if failed, the hit wounds automatically with no armour save (Regeneration and Ward saves allowed). If passed, roll To Wound as normal.",
    rules: ["Magical Attacks", "Requires Two Hands", "Strike Last"],
    notes: [
      "Each hit: the target tests Leadership; if it fails, the hit wounds with no armour save.",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "Sword of Justice",
    type: "weapon",
    points: 50,
    effect:
      "S, AP -1. Armour Bane (1), Magical Attacks, Multiple Wounds (2). May re-roll any failed To Wound rolls.",
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Wounds (2)"],
    notes: ["Re-roll failed To Wound rolls."],
    fight: { rerollWounds: "failed" },
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "Pearl Daggers",
    type: "weapon",
    points: 35,
    effect:
      "S, AP -1. Extra Attacks (+D3), Magical Attacks, Requires Two Hands. May re-roll failed To Hit rolls.",
    rules: ["Extra Attacks (+D3)", "Magical Attacks", "Requires Two Hands"],
    notes: ["Re-roll failed To Hit rolls."],
    fight: { rerollHits: "failed" },
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "Blade of Silvered Steel",
    type: "weapon",
    points: 30,
    effect:
      "S+1, AP -1. Armour Bane (1), Magical Attacks, Hatred (Undead). Undead cannot make Armour or Regeneration saves against wounds. Knightly Order only.",
    rules: ["Armour Bane (1)", "Hatred (Undead)", "Magical Attacks"],
    notes: ["Undead get no armour or Regeneration saves against it."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Dragon Bow",
    range: '36"',
    type: "weapon",
    points: 25,
    effect:
      'Range 36", S6, AP -2. Magical Attacks, Multiple Wounds (2). Commanders of the Empire only.',
    rules: ["Magical Attacks", "Multiple Wounds (2)"],
    phases: ["shooting"],
    s: "6",
    ap: "-2",
  },
  {
    name: "Von Trickschotte's Wondrous Arquebus",
    range: '36"',
    type: "weapon",
    points: 25,
    effect:
      'Range 36", S5, AP -2. Armour Bane (1), Magical Attacks, Multiple Wounds (D3). No -1 To Hit at Long Range. City-state of Nuln only.',
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Wounds (D3)"],
    notes: ["No long range penalty."],
    phases: ["shooting"],
    s: "5",
    ap: "-2",
  },
  {
    name: "Beast Reaver",
    type: "weapon",
    points: 0,
    effect:
      "Armour Bane (1), Killing Blow, Magical Attacks. May re-roll failed To Wound rolls against Beastmen Brayherds.",
    rules: ["Armour Bane (1)", "Killing Blow", "Magical Attacks"],
    notes: ["Re-roll failed To Wound rolls against Beastmen."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Judgement",
    type: "weapon",
    points: 0,
    effect: "Magical Attacks, Multiple Wounds (2), Requires Two Hands.",
    rules: ["Magical Attacks", "Multiple Wounds (2)", "Requires Two Hands"],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "Armour of Fortune",
    type: "armour",
    points: 45,
    effect:
      "Heavy armour. 6+ Ward save. Immune to Killing Blow; if struck, may attempt armour and Regeneration saves normally, losing only a single Wound if unsaved.",
    phases: ["combat", "shooting"],
    armourBase: 5,
    ward: "6+",
  },
  {
    name: "Shield of the Gorgon",
    type: "armour",
    points: 40,
    effect:
      "Shield. Enemy models in base contact suffer -1 Attacks (min 1). Knightly Order only.",
    phases: ["combat"],
  },
  {
    name: "Armour of Tarnus",
    type: "armour",
    points: 35,
    effect:
      "Light armour that may be worn by an Imperial Wizard without penalty. 5+ Ward save.",
    phases: ["combat", "shooting"],
    armourBase: 6,
    ward: "5+",
  },
  {
    name: "Twice-Blessed Armour",
    type: "armour",
    points: 25,
    effect:
      "Full plate armour (4+). The wearer may cast Hammerhand (Lore of Battle Magic) as a Bound Spell with Power Level 2.",
    // its armour shows in the save; Hammerhand under the wearer on the
    // combat cards
    boundSpell: { spell: "Hammerhand", powerLevel: 2 },
    phases: ["passive"],
    armourBase: 4,
  },
  {
    name: "The Griffon Helm",
    type: "armour",
    points: 0,
    effect:
      "5+ Ward save. Immune to Killing Blow; may attempt armour and Regeneration saves normally, losing only a single Wound if unsaved.",
    phases: ["combat", "shooting"],
    ward: "5+",
  },
  {
    name: "The White Cloak",
    type: "talisman",
    points: 30,
    effect:
      "5+ Ward save. 3+ Ward save against wounds caused by Flaming Attacks.",
    phases: ["combat", "shooting"],
    ward: "5+",
  },
  {
    name: "Jade Amulet",
    type: "talisman",
    points: 25,
    effect:
      "Immune to Killing Blow; may attempt armour and Regeneration saves normally, losing only a single Wound if unsaved.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Witch Hunter's Ward",
    oncePerGame: true,
    type: "talisman",
    points: 20,
    effect:
      "Magic Resistance (-2). Once per game, may re-roll a single failed Armour Save.",
    phases: ["combat", "shooting"],
    mr: -2,
  },
  {
    name: "Slayer's Hourglass",
    type: "talisman",
    points: 10,
    effect: "Enemy monsters in base contact suffer -1 WS.",
    phases: ["combat"],
  },
  {
    name: "Twin-Tailed Wand",
    type: "arcane-item",
    points: 40,
    effect:
      "Once per turn, the bearer may attempt to cast one of their spells a second time. If the bearer miscasts, they suffer D3 wounds (no armour or Regeneration saves; Ward saves allowed) instead of rolling on the Miscast table.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
    yourTurnOnly: true,
  },
  {
    name: "Tome of Midnight",
    spells: { extra: 1 },
    type: "arcane-item",
    points: 30,
    effect:
      "+1 to casting rolls for Daemonology, Dark Magic, or Necromancy. Knows one additional spell. Can only cast spells per turn equal to Level of Wizardry. Subject to the Loner special rule.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Crystal Ball",
    type: "arcane-item",
    points: 20,
    effect:
      "Once per turn, may make an opponent re-roll a single To Hit or To Wound roll against a friendly character within the bearer's Command range.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Squintsoffen's Marvellous Magnifier",
    type: "enchanted-item",
    points: 35,
    effect:
      "The bearer and their unit do not suffer -1 To Hit at Long Range. City-state of Nuln only.",
    phases: ["shooting"],
  },
  {
    name: "Ring of Fortune",
    singleUse: true,
    type: "enchanted-item",
    points: 20,
    effect:
      "Single use. May re-roll any failed To Wound rolls during the Combat phase.",
    phases: ["combat"],
  },
  {
    name: "Ring of Taal",
    singleUse: true,
    type: "enchanted-item",
    points: 20,
    effect:
      "Single use. May cast Oaken Shield (Lore of Battle Magic) as a Bound Spell with Power Level 3. Grants 5+ Ward save until next Start of Turn.",
    // cast from the Magic panel, under its bearer
    boundSpell: { spell: "Oaken Shield", powerLevel: 3, note: "Single use." },
    phases: ["passive"],
    ward: "5+",
  },
  {
    name: "Order of the White Wolf",
    type: "virtue",
    points: 15,
    effect:
      "Must equip great weapons or halberds (may replace with wolf hammers for free). Gains Furious Charge. Characters and Inner Circle Knights have a 5+ Ward save against Flaming Attacks. Does not apply to mounts.",
    phases: ["combat", "shooting"],
    ward: "5+",
  },
  {
    name: "Order of the Fiery Heart",
    type: "virtue",
    points: 15,
    effect:
      "Can only be joined by members of the same order, Lectors, or Priests of Sigmar. Gains Hatred (enemy Wizards, Orcs & Goblins) and +1 Initiative in the first round of combat. Characters and Inner Circle Knights may re-roll natural 1s To Hit or To Wound. Does not apply to mounts.",
    phases: ["combat"],
  },
  {
    name: "Order of the Knights of Morr",
    grantsRules: ["Magical Attacks"],
    type: "virtue",
    points: 15,
    effect:
      "Gains Hatred (Undead) and a 6+ Ward save against non-magical attacks. Characters and Inner Circle Knights gain Fear and Magical Attacks. Does not apply to mounts.",
    phases: ["combat", "shooting"],
    ward: "6+",
  },
  {
    name: "Order of the Blazing Sun",
    type: "virtue",
    points: 10,
    effect:
      "Gains Evasive and Flaming Attacks. Characters and Inner Circle Knights gain +1 combat result bonus when charging. Does not apply to mounts.",
    phases: ["combat", "shooting"],
    combatResNote:
      "+1 on a turn it charged (characters and Inner Circle Knights)",
  },
  {
    name: "Order of the Knights Panther",
    type: "virtue",
    points: 10,
    effect:
      "Must be armed with lances. May re-roll a single natural 1 on Charge rolls. Gains Hatred (Warriors of Chaos, Beastmen Brayherds & Daemonic models). Characters and Inner Circle Knights gain Magic Resistance (-1). Does not apply to mounts.",
    phases: ["movement", "combat"],
    subPhases: ["declare-charges", "choose-fight"],
    yourTurnPhases: ["movement"],
    mr: -1,
  },
  {
    name: "Banner of the Knights Panther",
    // shown with the holder's special rules
    gainsRules: ["unbreakable"],
    type: "banner",
    points: 80,
    effect:
      "Order of the Knights Panther BSB only. The unit gains Unbreakable.",
    phases: ["combat"],
  },
  {
    name: "Imperial Banner",
    type: "banner",
    points: 60,
    effect:
      "All friendly units within Command range roll 3D6 for Fear, Panic, or Terror tests and discard the highest.",
    phases: ["passive"],
  },
  {
    name: "Griffon Standard",
    type: "banner",
    points: 50,
    effect:
      "The unit gains +2 Rank Bonus per extra rank behind the first, rather than +1.",
    phases: ["combat"],
  },
  {
    name: "Tapestry of Sigmar's Triumph",
    type: "banner",
    points: 40,
    effect:
      "The unit may re-roll any To Wound rolls of natural 1 during the first round of combat.",
    phases: ["combat"],
  },
  {
    name: "Icon of Morr",
    type: "banner",
    points: 25,
    effect: "The unit gains Fear. If it already has Fear, it gains Terror.",
    phases: ["combat"],
  },
  {
    name: "The Banner of the Free State of Nuln",
    type: "banner",
    points: 20,
    effect: "The unit gains Stubborn. City-state of Nuln only.",
    phases: ["combat"],
  },
  {
    name: "The Gleaming Pennant",
    singleUse: true,
    type: "banner",
    points: 15,
    effect:
      "Single use. The unit may re-roll one failed Leadership test (not Break tests).",
    phases: ["passive"],
  },
  {
    name: "Banner of Duty",
    type: "banner",
    points: 10,
    effect: "The unit may re-roll any failed Rally test.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Laurels of Victory",
    type: "enchanted-item",
    points: 40,
    effect:
      "Each unsaved wound caused by the bearer (not their mount) counts as 2 combat result points instead of 1.",
    phases: ["combat"],
    combatResNote: "each unsaved wound its bearer causes counts as 2",
  },
  {
    name: "The Silver Horn",
    type: "enchanted-item",
    points: 15,
    effect:
      "Swiftstride characters only. The bearer and any unit they have joined may re-roll a D6 when using Swiftstride.",
    phases: ["movement"],
    subPhases: ["declare-charges", "remaining-moves"],
    yourTurnOnly: true,
  },
  {
    name: "Shroud of Iron",
    type: "enchanted-item",
    points: 10,
    effect:
      "The bearer and any unit they have joined have a 6+ Ward save against wounds caused by non-magical templates.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Book of Ashur",
    type: "arcane-item",
    points: 85,
    effect:
      "Increases the bearer's Dispel range by 3\". The bearer gains a +1 modifier to Casting or Dispel rolls, unless rolling natural doubles.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Wizard's Familiar",
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 35,
    effect: "The bearer gains a +1 modifier to Dispel rolls. 0-1 per Wizard.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Wizard's Staff",
    type: "arcane-item",
    points: 20,
    effect:
      "The bearer gains a +1 modifier to Casting rolls when casting Assailment spells or Magic Missiles. 0-1 per Wizard.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },
  {
    name: "The Might of Miragliano",
    type: "enchanted-item",
    // an Infamous Origin (Renegade Crowns)
    statMods: { Ld: 1 },
    grantsRules: ["stubborn", "tilean stoicism"],
    points: 25,
    effect:
      "A model with the Might of Miragliano Infamous Origin: - Has a +1 modifier to their Leadership characteristic.; - Gains the Stubborn and Tilean Stoicism special rules..",
    phases: ["passive"],
  },
  {
    name: "The Noble Outlaw",
    type: "enchanted-item",
    // an Infamous Origin (Renegade Crowns)
    statMods: { BS: 1, Ld: 1 },
    grantsRules: ["hold the line!"],
    points: 20,
    effect:
      'A model with the Noble Outlaw Infamous Origin: - Has a +1 modifier to their Ballistic Skill and Leadership characteristics.; - Gains the "Hold the Line" special rule.; - May purchase magic items from the Empire of Man magic item lists in Forces of Fantasy and Arcane Journal - Empire of Man.; - May take one of the following: - Handgun (+6 points); - Repeater handgun (+8 points); - Repeater pistol (+8 points); - Shortbow (+2 points); - Longbow (+4 points).; - May take one of the following special rules: - Ambushers (+10 points); - Scouts (+10 points)..',
    phases: ["passive"],
  },
  {
    name: "The Renegade Knight",
    type: "enchanted-item",
    // an Infamous Origin (Renegade Crowns)
    statMods: { WS: 1, S: 1 },
    grantsRules: ["noble disdain", "veteran"],
    points: 25,
    effect:
      "A model with the Renegade Knight Infamous Origin: - Has a +1 modifier to their Weapon Skill and Strength characteristics.; - May purchase magic items from the Kingdom of Bretonnia magic item lists in Forces of Fantasy and Arcane Journal - Kingdom of Bretonnia.; - Gains the Noble Disdain and Veteran special rules..",
    phases: ["passive"],
  },
  {
    name: "The Wandering Diestro",
    type: "enchanted-item",
    // an Infamous Origin (Renegade Crowns)
    statMods: { WS: 2 },
    grantsRules: ["feint & dodge"],
    points: 20,
    effect:
      "A model with the Wandering Diestro Infamous Origin: - Has a +2 modifier to their Weapon Skill characteristic.; - Gains the Feint & Dodge special rule.; - May not take any weapons with the Strike Last special rule.; - May take an additional hand weapon (+3 points).",
    phases: ["passive"],
  },
];

export default ITEMS;
