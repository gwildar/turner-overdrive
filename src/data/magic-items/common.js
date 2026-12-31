/** @type {import("../types").MagicItem[]} */
const ITEMS = [
  // ─── Magic Weapons ──────────────────────────────────────────────────
  {
    name: "Ogre Blade",
    type: "weapon",
    points: 75,
    effect: "Armour Bane (1), Magical Attacks, Multiple Wounds (D3).",
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Wounds (D3)"],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "Cackling Blade",
    type: "weapon",
    points: 65,
    effect:
      "Extra Attacks (+D6), Magical Attacks. Natural 6 on Extra Attacks roll: wielder loses a Wound.",
    rules: ["Extra Attacks (+D6)", "Magical Attacks"],
    notes: ["On a 6 for its extra Attacks, the wielder loses a Wound."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
    attacks: "+D6",
  },
  {
    name: "Sword of Battle",
    type: "weapon",
    points: 60,
    effect: "Armour Bane (1), Extra Attacks (+1), Magical Attacks.",
    rules: ["Armour Bane (1)", "Extra Attacks (+1)", "Magical Attacks"],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
    attacks: "+1",
  },
  {
    name: "Duellist's Blades",
    type: "weapon",
    points: 55,
    effect: "Extra Attacks (+2), Magical Attacks, Requires Two Hands.",
    rules: ["Extra Attacks (+2)", "Magical Attacks", "Requires Two Hands"],
    phases: ["combat"],
    s: "S",
    ap: "-1",
    attacks: "+2",
  },
  {
    name: "Dragon Slaying Sword",
    type: "weapon",
    points: 50,
    effect: "Magical Attacks, Monster Slayer.",
    rules: ["Magical Attacks", "Monster Slayer"],
    phases: ["combat"],
    s: "S",
    ap: "—",
  },
  {
    name: "Meteor Hammer",
    type: "weapon",
    points: 50,
    effect:
      "Magical Attacks, Requires Two Hands. To Wound: 3+ always succeeds.",
    rules: ["Magical Attacks", "Requires Two Hands"],
    notes: ["Wounds on 3+ whatever the Toughness."],
    fight: { woundsOn: 3 },
    phases: ["combat"],
    s: "S",
    ap: "-3",
  },
  {
    name: "Flail of Wrecks",
    tracks: { label: "natural 1s to wound", change: { i: -1 } },
    type: "weapon",
    points: 45,
    effect:
      "Armour Bane (1), Magical Attacks, Multiple Wounds (2). Its Strength bonus and Armour Bane count only against enemies the wielder charged this turn. Each natural 1 the wielder rolls To Wound in the Combat phase: -1 Initiative (min 1) for the rest of the game.",
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Wounds (2)"],
    notes: [
      "S and Armour Bane only vs enemies charged this turn.",
      "Each natural 1 To Wound: -1 Initiative for the game.",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "Headsman's Axe",
    type: "weapon",
    points: 45,
    effect: "Killing Blow, Magical Attacks, Requires Two Hands.",
    rules: ["Killing Blow", "Magical Attacks", "Requires Two Hands"],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Spelleater Axe",
    type: "weapon",
    points: 35,
    effect: "Magical Attacks, Magic Resistance (-2).",
    rules: ["Magical Attacks", "Magic Resistance (-2)"],
    // fights in combat; its Magic Resistance matters against enemy spells
    phases: ["combat", "strategy", "shooting"],
    subPhases: ["choose-fight"],
    s: "S",
    ap: "-1",
    mr: -2,
  },
  {
    name: "Giant Blade",
    type: "weapon",
    points: 30,
    effect: "Armour Bane (2), Magical Attacks, Multiple Wounds (2).",
    rules: ["Armour Bane (2)", "Magical Attacks", "Multiple Wounds (2)"],
    phases: ["combat"],
    s: "S+1",
    ap: "—",
  },
  {
    name: "Hell-forged Axe",
    type: "weapon",
    points: 30,
    effect: "Armour Bane (3), Flaming Attacks, Magical Attacks.",
    rules: ["Armour Bane (3)", "Flaming Attacks", "Magical Attacks"],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Sword of Sorrow",
    range: '30"',
    type: "weapon",
    points: 30,
    effect:
      'Range 30", S5, AP -1. Armour Bane (2), Magical Attacks, Multiple Wounds (2). Missile weapon only. No Ward or Regeneration saves.',
    rules: ["Armour Bane (2)", "Magical Attacks", "Multiple Wounds (2)"],
    notes: ["No Ward or Regeneration saves."],
    phases: ["shooting"],
    yourTurnOnly: true,
    s: "5",
    ap: "-1",
  },
  {
    name: "Sword of Swiftness",
    type: "weapon",
    points: 25,
    effect: "Magical Attacks, Strike First.",
    rules: ["Magical Attacks", "Strike First"],
    phases: ["combat"],
    s: "S",
    ap: "—",
  },
  {
    name: "Berserker Blade",
    grantsRules: ["Impetuous"],
    type: "weapon",
    points: 20,
    effect: "Extra Attacks (+1), Impetuous, Magical Attacks.",
    rules: ["Extra Attacks (+1)", "Impetuous", "Magical Attacks"],
    phases: ["combat", "movement"],
    subPhases: ["declare-charges", "choose-fight"],
    yourTurnPhases: ["movement"],
    s: "S+1",
    ap: "—",
    attacks: "+1",
  },
  {
    name: "Sword of Might",
    type: "weapon",
    points: 20,
    effect: "Magical Attacks.",
    rules: ["Magical Attacks"],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Biting Blade",
    type: "weapon",
    points: 15,
    effect: "Armour Bane (1), Magical Attacks.",
    rules: ["Armour Bane (1)", "Magical Attacks"],
    phases: ["combat"],
    s: "S",
    ap: "-2",
  },
  {
    name: "Sword of Striking",
    type: "weapon",
    points: 15,
    effect: "Magical Attacks. +1 To Hit in combat.",
    rules: ["Magical Attacks"],
    notes: ["+1 To Hit."],
    phases: ["combat"],
    s: "S",
    ap: "—",
  },
  {
    name: "Burning Blade",
    type: "weapon",
    points: 5,
    effect: "Flaming Attacks, Magical Attacks.",
    rules: ["Flaming Attacks", "Magical Attacks"],
    phases: ["combat"],
    s: "S",
    ap: "—",
  },

  // ─── Magic Armour ───────────────────────────────────────────────────
  {
    name: "Armour of Destiny",
    type: "armour",
    points: 70,
    effect:
      "Heavy armour. The wearer has a 4+ Ward save against any wounds suffered.",
    phases: ["combat", "shooting"],
    armourBase: 5,
    ward: "4+",
    fight: "none",
  },
  {
    name: "Bedazzling Helm",
    type: "armour",
    points: 60,
    effect:
      "Infantry or cavalry only. May be worn with other armour. Improves armour value by 1 (max 2+). Any enemy model directing attacks against the wearer during the Combat phase suffers -1 To Hit.",
    phases: ["combat"],
    armourMod: -1,
  },
  {
    name: "Armour of Silvered Steel",
    armourFixed: true,
    type: "armour",
    points: 40,
    effect:
      "Gives the wearer an armour value of 3+ which cannot be improved in any way.",
    phases: ["combat", "shooting"],
    armourBase: 3,
  },
  {
    name: "Glittering Scales",
    type: "armour",
    points: 35,
    effect:
      "Light armour. Once per turn, you may make your opponent re-roll a single roll To Hit made against the wearer.",
    phases: ["combat", "shooting"],
    armourBase: 6,
  },
  {
    name: "Shield of the Warrior True",
    type: "armour",
    points: 30,
    effect:
      "Shield. The bearer has a 5+ Ward save against any wounds suffered during the Shooting phase.",
    phases: ["shooting"],
  },
  {
    name: "Levitating Shield",
    type: "armour",
    points: 25,
    effect:
      "Infantry only. Shield. The bearer may use it alongside a weapon with the Requires Two Hands special rule during combat.",
    phases: ["combat"],
  },
  {
    name: "Spellshield",
    type: "armour",
    points: 25,
    effect:
      "Shield. The bearer has a 5+ Ward save against any wounds suffered that were caused by a Magic Missile, a Magical Vortex, or an Assailment spell.",
    phases: ["shooting", "combat"],
    opponentOnly: true,
  },
  {
    name: "Armour of Meteoric Iron",
    armourFixed: true,
    type: "armour",
    points: 20,
    effect:
      "Gives the wearer an armour value of 5+ which cannot be improved or reduced in any way.",
    phases: ["combat"],
    armourBase: 5,
    fight: "none",
  },
  {
    name: "Trailblazer's Hauberk",
    // shown with the holder's special rules
    gainsRules: ["move through cover", "scouts"],
    type: "armour",
    points: 20,
    effect:
      "Infantry only. Heavy armour. The wearer gains Move Through Cover and Scouts special rules.",
    phases: ["movement"],
    subPhases: ["remaining-moves"],
    yourTurnOnly: true,
    armourBase: 5,
  },
  {
    name: "Enchanted Shield",
    type: "armour",
    points: 10,
    effect:
      "Shield. The bearer has a 6+ Ward save against any wounds suffered that were caused by a non-magical enemy attack.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Charmed Shield",
    singleUse: true,
    type: "armour",
    points: 5,
    effect:
      "Shield. Single use. Gives the bearer a 5+ Ward save against a single wound. After use, becomes an ordinary non-magical shield.",
    phases: ["combat", "shooting"],
    // shown with the item, not as the bearer's ward: it saves one wound
    singleUseWard: "5+",
  },

  // ─── Talismans ──────────────────────────────────────────────────────
  {
    name: "Dawnstone",
    type: "talisman",
    points: 35,
    effect: "The bearer may re-roll any Armour Save roll of a natural 1.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Icon of Fortitude",
    type: "talisman",
    points: 35,
    effect:
      "Infantry or cavalry only. The bearer is immune to the Multiple Wounds (X) special rule. If wounded by such an attack, they suffer a single wound.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Ironhide Talisman",
    type: "talisman",
    points: 30,
    effect:
      "Infantry only. Any enemy model that makes a successful roll To Hit against the bearer during the Shooting phase or Combat phase must re-roll any rolls To Wound of a natural 6. Does not work against attacks that hit automatically.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Talisman of Protection",
    type: "talisman",
    points: 30,
    effect: "Gives the bearer a 5+ Ward save against any wounds suffered.",
    phases: ["combat", "shooting"],
    ward: "5+",
    fight: "none",
  },
  {
    name: "Paymaster's Coin",
    singleUse: true,
    type: "talisman",
    points: 25,
    effect:
      "Single use. The bearer can re-roll any failed rolls To Hit made during the Combat phase.",
    phases: ["combat"],
  },
  {
    name: "Obsidian Lodestone",
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "talisman",
    mr: -1,
    points: 20,
    effect:
      "May purchase up to three. One gives Magic Resistance (-1), two gives (-2), three gives (-3).",
    // each one carried adds -1
    mrStacks: true,
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Luckstone",
    singleUse: true,
    type: "talisman",
    points: 15,
    effect:
      "Single use. The bearer can re-roll a single failed Armour Save roll.",
    phases: ["combat", "shooting"],
  },

  // ─── Arcane Items ───────────────────────────────────────────────────
  {
    name: "Feedback Scroll",
    singleUse: true,
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 60,
    effect:
      "Single use. May be used instead of a Wizardly dispel attempt. The spell is cast as normal. Once resolved, roll 2D6; for each 4+, the casting Wizard loses a single Wound.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Scroll of Transmogrification",
    singleUse: true,
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 50,
    effect:
      "Single use. May be used instead of a Wizardly dispel attempt. The spell is cast as normal. The casting player must then roll equal to or lower than the Wizard's Level on a D6. If failed, the Wizard turns into a frog (all characteristics except Wounds become 1, cannot cast/dispel/use equipment). Roll D6 each Start of Turn sub-phase; on 4+ the Wizard returns to normal.",
    phases: ["strategy"],
    subPhases: ["conjuration", "start-of-turn"],
  },
  {
    name: "Wand of Jet",
    type: "arcane-item",
    points: 45,
    effect:
      "The bearer may apply a +1 modifier to any Casting or Dispel roll. If any natural double is rolled, the Wand is destroyed. Does not negate a natural double 1.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },
  {
    name: "Staff of Quietude",
    type: "arcane-item",
    points: 35,
    effect:
      "During the Command sub-phase, the bearer can attempt a Leadership test. If passed, all Remains in Play spells currently in play are dispelled, including friendly ones.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Lore Familiar",
    spells: { free: true, badge: "Lore Familiar" },
    type: "arcane-item",
    points: 30,
    effect:
      "The owner does not randomly generate spells. Instead, they may choose which spells they know from their chosen lore (including the signature spell).",
    phases: ["passive"],
  },
  {
    name: "Scroll of Disruption",
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 30,
    effect:
      "Once per turn, the bearer may re-roll a Dispel roll. All dice are re-rolled, including any bonus or discard dice.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },
  {
    name: "Tome of Spellcraft",
    type: "arcane-item",
    points: 30,
    effect:
      "Once per turn, the bearer may re-roll a Casting roll. All dice are re-rolled, including any bonus or discard dice.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
    yourTurnOnly: true,
  },
  {
    name: "Dispel Scroll",
    singleUse: true,
    // against enemy spells: your opponent's turn
    opponentOnly: true,
    type: "arcane-item",
    points: 20,
    effect:
      "Single use. May be used when attempting a Wizardly dispel. Roll an extra D6 on the Dispel roll and discard the lowest. If double 1 is rolled on any two dice, the Wizard is outclassed.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },
  {
    name: "Power Scroll",
    singleUse: true,
    type: "arcane-item",
    points: 20,
    effect:
      "Single use. May be used when attempting to cast a spell. Roll an extra D6 on the Casting roll and discard the lowest. If double 1 is rolled on any two dice, the spell is miscast.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
    yourTurnOnly: true,
  },
  {
    name: "Arcane Familiar",
    spells: { loreCount: 2, badge: "Arcane Familiar" },
    type: "arcane-item",
    points: 15,
    effect:
      "The owner knows spells from two Lores of Magic rather than one. Roll for each Lore separately. May discard one randomly generated spell and replace it with the signature spell of the same Lore.",
    phases: ["passive"],
  },
  {
    name: "Earthing Rod",
    singleUse: true,
    type: "arcane-item",
    points: 5,
    effect:
      "Single use. If the Wizard miscasts, they may re-roll the result on the Miscast table.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },

  // ─── Enchanted Items ────────────────────────────────────────────────
  {
    name: "Wizarding Hat",
    spells: { hat: true, badge: "Wizarding Hat" },
    type: "enchanted-item",
    points: 45,
    effect:
      "The wearer is a Level 1 Wizard and knows one randomly generated spell from a Lore of Magic of your choosing. The wearer also becomes subject to the Stupidity special rule.",
    gainsRules: ["stupidity"],
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration"],
  },
  {
    name: "Arch-Lightning Rod",
    moves: true,
    singleUse: true,
    type: "enchanted-item",
    points: 40,
    effect:
      "Single use. During the Command sub-phase, if not engaged in combat, the bearer may attempt a Leadership test (unmodified). If passed, until your next Start of Turn sub-phase enemy units cannot use the Fly (X) special rule.",
    phases: ["strategy"],
    subPhases: ["command"],
    yourTurnOnly: true,
  },
  {
    name: "Flying Carpet",
    type: "enchanted-item",
    points: 40,
    effect:
      "Regular infantry or heavy infantry only. The bearer gains Fly (8) and Swiftstride. However, the bearer cannot join a unit.",
    phases: ["movement"],
    subPhases: ["declare-charges", "remaining-moves"],
    yourTurnOnly: true,
  },
  {
    name: "Healing Potion",
    singleUse: true,
    type: "enchanted-item",
    points: 35,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. The model immediately recovers D3 lost Wounds.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Ruby Ring of Ruin",
    type: "enchanted-item",
    points: 35,
    effect:
      'The wielder can cast the Fireball spell from the Lore of Battle Magic as a Bound spell, with a Power Level of 1. Fireball, Casting Value: 8+, Range 24"',
    // cast from the Magic panel, under its bearer
    boundSpell: { spell: "Fireball", powerLevel: 1 },
    phases: ["passive"],
    yourTurnOnly: true,
  },
  {
    name: "Potion of Fervour",
    singleUse: true,
    type: "enchanted-item",
    points: 30,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. Until the end of that turn, the model has a +D3 modifier to its Attacks characteristic (max 10).",
    phases: ["strategy", "combat"],
    subPhases: ["command"],
  },
  {
    name: "Potion of Strength",
    singleUse: true,
    type: "enchanted-item",
    points: 25,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. Until the end of that turn, the model has a +D3 modifier to its Strength characteristic (max 10).",
    phases: ["strategy", "combat"],
    subPhases: ["command"],
  },
  {
    name: "Becalming Orb",
    singleUse: true,
    type: "enchanted-item",
    points: 20,
    effect:
      "Single use. The bearer may cast a Bound spell (Power Level 1): Hex, Casting Value 8+, Range: Self. Until your next Start of Turn sub-phase, enemy Wizards within 15\" when attempting to cast must increase that spell's casting value by 2.",
    // cast from the Magic panel, under its bearer
    boundSpell: {
      name: "Becalming Orb",
      type: "hex",
      cv: "8+",
      range: "Self",
      powerLevel: 1,
      effect:
        "Until your next Start of Turn: enemy Wizards within 15\" add +2 to their spells' casting values.",
      note: "Single use.",
    },
    phases: ["passive"],
  },
  {
    name: "Potion of Toughness",
    singleUse: true,
    type: "enchanted-item",
    points: 20,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. Until the end of that turn, the model has a +D3 modifier to its Toughness characteristic (max 10).",
    phases: ["strategy", "combat", "shooting"],
    subPhases: ["command"],
  },
  {
    name: "Potion of Speed",
    singleUse: true,
    type: "enchanted-item",
    points: 10,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. Until the end of that turn, the model has a +D3 modifier to its Initiative characteristic (max 10).",
    phases: ["strategy", "combat"],
    subPhases: ["command"],
  },
  {
    name: "Potion of Foolhardiness",
    singleUse: true,
    type: "enchanted-item",
    points: 5,
    effect:
      "Single use. During the Command sub-phase, the bearer can consume it. Until the end of that turn, the model gains the Immune To Psychology special rule.",
    phases: ["strategy"],
    subPhases: ["command"],
  },

  // ─── Magic Standards (Banners) ──────────────────────────────────────
  {
    name: "Banner of Iron Resolve",
    // shown with the holder's special rules
    gainsRules: ["stubborn"],
    type: "banner",
    points: 50,
    effect: "The unit gains the Stubborn special rule.",
    phases: ["combat"],
  },
  {
    name: "Banner of the Steadfast",
    type: "banner",
    points: 50,
    effect:
      "Infantry only. If the unit belongs to the losing side of a Combat, it can Fall Back in Good Order even if the winning side has more than twice its Unit Strength.",
    phases: ["combat"],
  },
  {
    name: "Totem of Wrath",
    type: "banner",
    points: 50,
    effect:
      "During a turn in which the unit charged, models improve the Armour Piercing characteristic of their weapons by 1, and may re-roll any rolls To Wound of a natural 1.",
    phases: ["combat"],
    label: "+1AP, re-roll 1s to wound (on charge)",
    fight: { when: "charging", ap: 1, rerollWounds: "ones" },
  },
  {
    name: "Razor Standard",
    type: "banner",
    points: 40,
    effect: "The unit gains the Armour Bane (2) special rule.",
    phases: ["combat"],
    subPhases: ["choose-fight"],
    armourBane: 2,
  },
  {
    name: "Banner of Swirling Wind",
    type: "banner",
    points: 30,
    effect:
      "Any enemy model that shoots at the unit suffers an additional -1 To Hit modifier.",
    phases: ["shooting"],
    opponentOnly: true,
  },
  {
    name: "Rampaging Banner",
    type: "banner",
    points: 30,
    effect: "When the unit declares a charge, it may re-roll its Charge roll.",
    phases: ["movement"],
    subPhases: ["declare-charges"],
    yourTurnOnly: true,
    chargeMod: { range: 0, tag: "Rampage", color: "orange", order: 10 },
  },
  {
    name: "The Blazing Banner",
    type: "banner",
    points: 25,
    effect: "The unit gains the Flaming Attacks special rule.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Monster Hunter's Tapestry",
    type: "banner",
    points: 25,
    effect: "Enemy units may not make Stomp Attacks against the unit.",
    phases: ["combat"],
  },
  {
    name: "War Banner",
    type: "banner",
    points: 25,
    effect:
      "When calculating combat result, the unit may claim an additional +1 combat result point.",
    phases: ["combat"],
    combatResBonus: 1,
    fight: "none",
  },

  // ─── Tomb Kings of Khemri Magic Weapons ─────────────────────────────
  {
    name: "Destroyer of Eternities",
    type: "weapon",
    points: 75,
    effect:
      "Killing Blow, Magical Attacks, Requires Two Hands, Strike Last. Instead of its normal attacks, the wielder may make a Scything attack: the enemy unit it's fighting suffers D6 automatic hits with this weapon's profile.",
    rules: [
      "Killing Blow",
      "Magical Attacks",
      "Requires Two Hands",
      "Strike Last",
    ],
    notes: [
      "Scything attack: D6 automatic hits in place of its normal attacks.",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "The Conqueror's Blade",
    type: "weapon",
    points: 55,
    effect:
      "Killing Blow, Magical Attacks, Requires Two Hands, Strike Last. In a challenge, its Killing Blow is on a natural 5 or 6 To Wound. If it slays the enemy General in a challenge, you score 100 extra Victory Points.",
    notes: [
      "In a challenge: Killing Blow on a natural 5+ To Wound.",
      "Slay the enemy General in a challenge: +100 VP.",
    ],
    rules: [
      "Killing Blow",
      "Magical Attacks",
      "Requires Two Hands",
      "Strike Last",
    ],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },
  {
    name: "Crook & Flail of Radiance",
    type: "weapon",
    points: 50,
    effect:
      "Extra Attacks (+D3), Magical Attacks, Requires Two Hands, Strike First.",
    rules: [
      "Extra Attacks (+D3)",
      "Magical Attacks",
      "Requires Two Hands",
      "Strike First",
    ],
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "Blade of Antarhak",
    type: "weapon",
    points: 45,
    effect:
      "Magical Attacks. Each unsaved wound caused by the wielder restores 1 Wound to the wielder (up to their starting Wounds characteristic).",
    rules: ["Magical Attacks"],
    notes: ["Each unsaved wound it causes heals the wielder 1 Wound."],
    phases: ["combat"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Flail of Skulls",
    type: "weapon",
    points: 35,
    effect:
      "Flail. Multiple Wounds (2), Requires Two Hands. Counts as a flail (+2 Strength on the charge only).",
    rules: ["Multiple Wounds (2)", "Requires Two Hands"],
    notes: ["Counts as a flail (+2 Strength on the charge)."],
    phases: ["combat"],
    s: "S+3",
    ap: "-1",
  },
  {
    name: "Phakth's Blades of Justice",
    type: "weapon",
    points: 35,
    effect:
      "Infantry only. Magical Attacks. The wielder has +1 Attack for each rank of the enemy unit it's fighting.",
    rules: ["Magical Attacks"],
    notes: ["+1 Attack for each rank of the enemy unit."],
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "Staff of Aeons",
    type: "weapon",
    points: 30,
    effect:
      "Liche Priest in a Mortuary Cult only. Magical Attacks. A model it hits in combat has its armour value worsened by 1 for the rest of the game.",
    rules: ["Magical Attacks"],
    notes: ["A model it hits has its armour value worsened by 1 for the game."],
    phases: ["combat"],
    s: "S+2",
    ap: "-1",
  },
  {
    name: "Serpent Staff",
    type: "weapon",
    points: 20,
    effect: "Magical Attacks, Poisoned Attacks, Requires Two Hands.",
    rules: ["Magical Attacks", "Poisoned Attacks", "Requires Two Hands"],
    phases: ["combat"],
    s: "S+2",
    ap: "-2",
  },

  // ─── Tomb Kings of Khemri Magic Armour ──────────────────────────────
  {
    name: "Armour of the Ages",
    type: "armour",
    points: 50,
    effect:
      "Infantry, cavalry or chariot only. Light armour (6+). Enemy models must re-roll successful To Wound rolls against the wearer.",
    phases: ["combat", "shooting"],
    armourBase: 6,
  },
  {
    name: "Royal Mantle",
    type: "armour",
    points: 40,
    effect:
      "Nehekharan Royal Host only. May be worn with other armour. Improves the wearer's armour value by 1 (max 2+). Their My Will Be Done affects every friendly Nehekharan Undead unit within 6\", not only the unit they've joined.",
    phases: ["combat", "shooting", "strategy"],
    armourMod: -1,
  },
  {
    name: "Warding Splint",
    type: "armour",
    points: 35,
    effect:
      "Heavy armour. The wearer has a 5+ Ward save against any wounds suffered.",
    phases: ["combat", "shooting"],
    armourBase: 5,
    ward: "5+",
  },
  {
    name: "Shield of Ptra",
    type: "armour",
    points: 25,
    effect:
      "Shield. In the Combat phase, enemy models attacking the bearer have -1 Weapon Skill.",
    phases: ["combat"],
  },

  // ─── Tomb Kings of Khemri Talismans ─────────────────────────────────
  {
    name: "Amulet of the Serpent",
    type: "talisman",
    points: 30,
    effect:
      "The bearer and any unit they join gain the Poisoned Attacks special rule.",
    phases: ["combat"],
    grantsRules: ["poisoned attacks"],
  },
  {
    name: "Crown of Kings",
    type: "talisman",
    points: 30,
    effect:
      "Extremely Common. In your Command sub-phase, if the bearer isn't in combat, they may take a Leadership test. If it's passed, one friendly unit of Skeleton Warriors, Archers, Horsemen or Horse Archers in their Command range recovers D3+1 Wounds.",
    phases: ["strategy"],
    subPhases: ["command"],
    yourTurnOnly: true,
  },
  {
    name: "Collar of Shapesh",
    whenSlain: "then",
    singleUse: true,
    type: "talisman",
    points: 25,
    effect:
      "Single use. When the wearer loses their last Wound, roll a D6. On a 4+ it isn't lost: remove one friendly model in their Command range as a casualty instead.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Relic of the Desert Sun",
    type: "talisman",
    points: 25,
    effect:
      "The bearer is immune to the Dry as Dust special rule and the Flammable special rule.",
    phases: ["combat", "shooting"],
  },

  // ─── Tomb Kings of Khemri Enchanted Items ───────────────────────────
  {
    name: "Cloak of the Dunes",
    type: "enchanted-item",
    points: 50,
    effect:
      "Infantry only. The wearer gains Fly (9). Each enemy unit they move over in the Remaining Moves sub-phase suffers D6 S2 AP -1 hits.",
    phases: ["movement", "combat"],
    subPhases: ["declare-charges", "remaining-moves", "choose-fight"],
    yourTurnPhases: ["movement"],
  },
  {
    name: "Staff of Awakening",
    type: "enchanted-item",
    points: 50,
    effect:
      "High Priest only. When the bearer uses the Arise! special rule on infantry or cavalry, it restores an extra D3 Wounds.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Orb of Ptra",
    type: "enchanted-item",
    points: 40,
    effect: "All enemy units shooting at the bearer's unit suffer -1 To Hit.",
    phases: ["shooting"],
  },
  {
    name: "Icon of Rulership",
    type: "enchanted-item",
    points: 35,
    effect:
      "Extremely Common. Chariot models only. The model's Unit Strength is 6, not 3. Its Impact Hits have AP -2 and Magical Attacks.",
    phases: ["combat"],
  },
  {
    name: "Death Mask of Kharnutt",
    type: "enchanted-item",
    points: 20,
    effect: "The bearer causes Terror.",
    phases: ["combat"],
  },

  // ─── Tomb Kings of Khemri Arcane Items ──────────────────────────────
  {
    name: "Phâzerakt's Kanopi",
    singleUse: true,
    type: "arcane-item",
    points: 40,
    effect:
      "Single use. In the Command sub-phase, if the bearer isn't in combat, they may take a Leadership test on their own unmodified Leadership. If it's passed, place 2D6+3 Summoned Skeleton Warriors wholly within 12\" of the bearer and more than 1\" from enemies. They have hand weapons and shields, Horde, Nehekharan Undead, Regeneration (6+) and Skirmishers. They give no Victory Points.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Enkhil's Kanopi",
    singleUse: true,
    type: "arcane-item",
    points: 30,
    effect:
      "Single use. In the Command sub-phase, if the bearer isn't in combat, they may take a Leadership test on their own unmodified Leadership. If it's passed, every Remains in Play spell ends, your own included.",
    phases: ["strategy"],
    subPhases: ["command"],
    yourTurnOnly: true,
  },
  {
    name: "Hieratic Jar",
    singleUse: true,
    type: "arcane-item",
    points: 25,
    effect:
      "Extremely Common. Single use. In the Command sub-phase, if the bearer isn't in combat, they may use the Arise! special rule twice instead of once.",
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Curse-Weaver Wand",
    type: "arcane-item",
    points: 20,
    effect: "The bearer has +1 to Casting rolls for Hex spells.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },
  {
    name: "Scarab Brooch",
    type: "arcane-item",
    points: 20,
    effect:
      'The range of the From Beneath the Sands special rule for the bearer\'s unit is increased to 18" instead of 12".',
    phases: ["strategy"],
    subPhases: ["command"],
  },
  {
    name: "Tablets of Tahoth",
    oncePerGame: true,
    type: "arcane-item",
    points: 20,
    effect:
      "Extremely Common. A Wizard may take up to three, with one use each. Before a Casting roll, use any number of them: +1 to the result for each. A natural double 1 still counts.",
    phases: ["strategy"],
    subPhases: ["conjuration"],
  },

  // ─── Relics of Ancient Barrows (River of Bones) ─────────────────────
  // Common magic items: any army may take them.
  {
    name: "The Axe of Abandon",
    type: "weapon",
    points: 40,
    effect:
      "Extra Attacks (D3), Magical Attacks. If a 3 is rolled for the Extra Attacks, the wielder has -1 To Hit until the end of this Combat phase.",
    rules: ["Extra Attacks (+D3)", "Magical Attacks"],
    notes: ["If its extra Attacks roll is a 3, -1 To Hit this Combat phase."],
    phases: ["combat"],
    s: "S+1",
    ap: "-2",
    attacks: "+D3",
  },
  {
    name: "The Briar-bow",
    type: "weapon",
    points: 25,
    effect:
      "Range 30\". Magical Attacks. If the roll To Hit succeeds, it causes as many hits as an Artillery dice roll. On a Misfire, the wielder is hit once instead and the bow shatters (it can't be used again).",
    rules: ["Magical Attacks"],
    notes: [
      "A hit causes as many hits as an Artillery dice roll.",
      "On a Misfire, the wielder takes a hit and the bow breaks.",
    ],
    phases: ["shooting"],
    yourTurnOnly: true,
    s: "3",
    ap: "-1",
  },
  {
    name: "The Flaming Sword",
    type: "weapon",
    points: 25,
    effect:
      "Flaming Attacks, Magical Attacks. Against models with the Flammable special rule it always wounds on a 4+. The wielder can't join a unit with the Regeneration (X+) special rule.",
    rules: ["Flaming Attacks", "Magical Attacks"],
    notes: [
      "Wounds Flammable models on 4+.",
      "The wielder can't join a unit with Regeneration.",
    ],
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "Helmcutter",
    type: "weapon",
    points: 20,
    effect:
      "Magical Attacks. No armour save is allowed against an attack with this weapon if the wielder rolls a natural 6 To Wound.",
    rules: ["Magical Attacks"],
    notes: ["A natural 6 To Wound allows no armour save."],
    phases: ["combat"],
    s: "S",
    ap: "-1",
  },
  {
    name: "The Armour of Dust",
    armourFixed: true,
    tracks: { label: "natural 1s to save", change: { t: -1 } },
    type: "armour",
    points: 45,
    effect:
      "Full plate armour; its armour value can't be improved or modified. Each natural 1 the wearer rolls on an Armour Save: -1 Toughness (min 1) for the rest of the battle.",
    phases: ["combat", "shooting"],
    armourBase: 4,
  },
  {
    name: "The Armour of Fate",
    type: "armour",
    points: 35,
    effect:
      "Infantry or cavalry only. Heavy armour. The wearer may re-roll failed Armour Saves; a natural 1 on the re-roll means a single S5 hit, no armour save.",
    phases: ["combat", "shooting"],
    armourBase: 5,
  },
  {
    name: "The Bronze Shield",
    type: "armour",
    points: 30,
    effect:
      "Shield. The first time the bearer loses Wounds to an Assailment, Magic Missile or Magical Vortex, that spell's caster suffers D3 S4 hits, AP -2 (then the effect is lost).",
    phases: ["shooting", "combat"],
  },
  {
    name: "The Armour of Jet",
    type: "armour",
    points: 20,
    effect:
      "Extremely Common. Heavy armour a Wizard may wear without penalty. If a Wizard wearing it miscasts or is outclassed in the art, -1 to their roll on the Miscast table.",
    phases: ["combat", "shooting"],
    armourBase: 5,
  },
  {
    name: "The Pariah Stone",
    type: "talisman",
    points: 35,
    effect:
      "A model (friend or foe) wishing to target the bearer with a spell or Bound spell must first pass a Leadership test (its own Ld); if failed, it must choose another target.",
    phases: ["strategy", "movement", "shooting", "combat"],
    subPhases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
  },
  {
    name: "The Obsidian Pendant",
    type: "talisman",
    points: 20,
    effect:
      "4+ Ward save against wounds caused by a Magic Missile. If the bearer fails this Ward save, the pendant crumbles and can't be used again.",
    phases: ["shooting"],
    opponentOnly: true,
  },
  {
    name: "The Mouldering Banner",
    type: "banner",
    points: 25,
    effect:
      'Enemy units shooting at the unit carrying it suffer an additional -1 To Hit. Friendly units within 6" of it also suffer an additional -1 To Hit with their shooting.',
    phases: ["shooting"],
    label: '-1 to be shot; -1 to shoot within 6"',
  },
  {
    name: "The Banner of the Resolute Dead",
    type: "banner",
    points: 15,
    effect:
      "For a Leadership test or Break test, the unit may roll an extra D6 and discard the highest. The unit has -1 Movement.",
    statMods: { M: -1 },
    phases: ["strategy", "movement", "combat"],
    subPhases: ["rally", "declare-charges", "remaining-moves", "choose-fight"],
    label: "Ld/Break: roll 3D6, drop highest; -1 M",
  },
  {
    name: "Robes of Phakth",
    type: "enchanted-item",
    points: 50,
    effect:
      "Infantry only. The wearer gains the Ethereal, Fly (8) and Loner special rules.",
    phases: ["movement", "combat"],
    subPhases: ["declare-charges", "remaining-moves", "choose-fight"],
    yourTurnPhases: ["movement"],
  },
  {
    name: "Barrow-dirt",
    type: "enchanted-item",
    points: 20,
    effect:
      "0-1 per model. Single use. Breath weapon: S3, AP -3, Breath Weapon, Magical Attacks, Multiple Wounds (2). Afterwards the bearer takes an Initiative test: if failed, they risk being hit as if partially under the flame template.",
    phases: ["shooting", "combat"],
    singleUse: true,
  },
  {
    name: "The Crown of Fury",
    grantsRules: ["Impetuous"],
    // shown with the holder's special rules
    gainsRules: ["furious charge", "impetuous"],
    type: "enchanted-item",
    points: 20,
    effect:
      "The wearer (not their mount) gains the Furious Charge and Impetuous special rules.",
    phases: ["movement", "combat"],
    subPhases: ["declare-charges", "choose-fight"],
    yourTurnPhases: ["movement"],
  },
  {
    name: "The Tome of Oppression",
    type: "arcane-item",
    points: 40,
    effect:
      "Infantry or cavalry only. Once per turn, when an enemy Wizard casts a spell, use it instead of a Wizardly dispel: both roll D6 + Toughness. Bearer higher: spell dispelled, the enemy Wizard takes a S4 AP -1 hit. Enemy higher: spell cast, the bearer takes a S4 AP -1 hit. Draw: dispelled, no hits.",
    phases: ["strategy", "movement", "shooting", "combat"],
    subPhases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    opponentOnly: true,
  },
  {
    name: "Crude Canopics",
    type: "arcane-item",
    points: 30,
    effect:
      "Extremely Common. On a Wizardly dispel, any natural double except double 1 is an unbinding. A natural double 1: outclassed in the art as usual, and roll twice on the Miscast table, applying both.",
    phases: ["strategy", "movement", "shooting", "combat"],
    subPhases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    opponentOnly: true,
  },
  {
    name: "Morithein's Magnifier",
    type: "arcane-item",
    points: 25,
    effect:
      "Once per turn, before declaring a spell's target: +3\" to its range, but +1 to its Casting Value.",
    phases: ["strategy", "movement", "shooting", "combat"],
    subPhases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    yourTurnOnly: true,
  },

  // ─── Battle March magic items ───
  {
    name: "Skirmisher's Blade",
    type: "weapon",
    points: 25,
    effect:
      "Extra Attacks (+1), Magical Attacks. The wielder may re-roll failed rolls To Wound while engaged with an enemy unit's flank or rear.",
    phases: ["combat"],
    rules: ["Extra Attacks (+1)", "Magical Attacks"],
    notes: ["Re-roll failed To Wound against a flank or rear."],
    s: "S",
    ap: "-1",
    attacks: "+1",
  },
  {
    name: "Thornspitter Stave",
    type: "weapon",
    points: 20,
    effect:
      'At range: 24", S4, no AP, Armour Bane (1), Magical Attacks, Ponderous. In combat: S+1, no AP, Armour Bane (1), Magical Attacks.',
    phases: ["combat", "shooting"],
    rules: ["Armour Bane (1)", "Magical Attacks"],
    s: "S+1",
    ap: "—",
    ranged: {
      range: '24"',
      s: "4",
      ap: "—",
      rules: ["Armour Bane (1)", "Magical Attacks", "Ponderous"],
    },
  },
  {
    name: "Trailblazer's Hatchet",
    oncePerGame: true,
    type: "weapon",
    points: 15,
    effect:
      "Infantry only. Flaming Attacks, Magical Attacks. Once per game, in your Start of Turn sub-phase: the wielder and their unit gain Move Through Cover until the end of the turn.",
    phases: ["combat", "strategy"],
    subPhases: ["start-of-turn", "choose-fight"],
    yourTurnPhases: ["strategy"],
    rules: ["Flaming Attacks", "Magical Attacks"],
    s: "S+1",
    ap: "-1",
  },
  {
    name: "Diestro's Blade",
    type: "weapon",
    points: 10,
    effect: "Magical Attacks. The wielder has +1 Initiative.",
    phases: ["combat"],
    rules: ["Magical Attacks"],
    statMods: { I: 1 },
    s: "S",
    ap: "-1",
  },
  {
    name: "Sword of Reaving",
    type: "weapon",
    points: 50,
    effect:
      "Extra Attacks (+D3), Magical Attacks. If the wielder attacks and causes no wounds, they suffer D3 S4 AP -1 hits.",
    phases: ["combat"],
    rules: ["Extra Attacks (+D3)", "Magical Attacks"],
    notes: ["No wounds caused: the wielder suffers D3 S4 AP -1 hits."],
    s: "S+1",
    ap: "-1",
    attacks: "+D3",
  },
  {
    name: "Grim Verdict",
    type: "weapon",
    points: 40,
    effect:
      "Each round of combat its wielder loses costs them a wound, with no armour save. They may still take a Ward or Regeneration save.",
    phases: ["combat"],
    rules: [
      "Magical Attacks",
      "Requires Two Hands",
      "Strike Last",
      "Armour Bane (2)",
      "Furious Charge",
      "Impetuous",
    ],
    notes: [
      "Losing a round of combat: a wound on the wielder, no armour save.",
    ],
    s: "S+3",
    ap: "-1",
  },
  {
    name: "Helm of Courage",
    oncePerGame: true,
    type: "armour",
    points: 25,
    effect:
      "May be worn with other armour. The wearer's armour value is 1 better. Once per game, the wearer and their unit may re-roll a Break test.",
    phases: ["combat", "shooting"],
    armourMod: -1,
  },
  {
    name: "Padded Hauberk",
    type: "armour",
    points: 20,
    effect:
      "Heavy armour. The armour value is 1 better (to 2+) against attacks with no AP.",
    phases: ["combat", "shooting"],
    armourBase: 5,
  },
  {
    name: "Iron-rimmed Shield",
    type: "armour",
    points: 15,
    effect:
      "Shield. The bearer (not their mount) has +1 Attack, which they must make with an ordinary hand weapon.",
    phases: ["combat", "shooting"],
  },
  {
    name: "Shadowed Mantle",
    type: "armour",
    points: 10,
    effect:
      'Infantry only. Light armour. Enemy shooting and spells can\'t target the wearer while a friendly unit is within 6" (not the usual 3"), even if the wearer is the closest target.',
    phases: ["combat", "shooting"],
    armourBase: 6,
  },
  {
    name: "Armour of Dark Faith",
    type: "armour",
    points: 40,
    effect:
      "Infantry or cavalry only. Light armour. The wearer may re-roll failed armour saves until they lose a Wound; after that, it's only light armour for the rest of the game.",
    phases: ["combat", "shooting"],
    armourBase: 6,
  },
  {
    name: "Scale of False Promise",
    type: "armour",
    points: 35,
    effect:
      "Infantry or cavalry only. Heavy armour. The wearer has +1 Toughness, +1 Wounds and Stupidity. If they already have Stupidity, add 1 to the dice roll of each Stupidity test.",
    phases: ["combat", "shooting"],
    armourBase: 5,
    statMods: { T: 1, W: 1 },
    gainsRules: ["stupidity"],
    fight: "none",
  },
  {
    name: "Mantle of Drifting Shadow",
    type: "armour",
    points: 20,
    effect:
      "Infantry only. Light armour. Shooting and spells can't target the wearer from more than 6\" away. The wearer has +1 Movement and Loner.",
    phases: ["combat", "shooting"],
    armourBase: 6,
    statMods: { M: 1 },
    gainsRules: ["loner"],
  },
  {
    name: "Talisman of Authority",
    type: "talisman",
    points: 30,
    effect:
      "Single use. In the Combat phase, enemy models must pass a Leadership test (on their own Leadership) to direct attacks at the bearer. If they fail, they can't attack this turn.",
    phases: ["combat"],
    singleUse: true,
  },
  {
    name: "The Warding Talisman",
    type: "talisman",
    points: 15,
    effect: "6+ Ward save.",
    phases: ["combat", "shooting"],
    ward: "6+",
  },
  {
    name: "Amulet of Spell Attraction",
    type: "talisman",
    points: 25,
    effect:
      "Once per turn, when a Magic Missile or Hex targets a friendly unit in the bearer's Command range, the bearer may take a Leadership test. If it's passed, they may become the spell's target instead, even out of range or if they couldn't normally be chosen.",
    phases: ["strategy", "shooting"],
    subPhases: ["conjuration", "shoot"],
    opponentOnly: true,
  },
  {
    name: "Periapt of Soul Exchange",
    type: "talisman",
    points: 20,
    effect:
      "Single use. In your Command sub-phase: remove D3 friendly models in the bearer's Command range as casualties, and the bearer recovers that many lost Wounds.",
    phases: ["strategy"],
    subPhases: ["command"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Banner of Renown",
    type: "banner",
    points: 15,
    effect: "Single use. The unit may claim +1 combat result.",
    phases: ["combat"],
    combatResNote: "+1, once per game",
    singleUse: true,
  },
  {
    name: "The Banner of the Bold",
    type: "banner",
    points: 10,
    effect: "The unit gains the Veteran special rule.",
    phases: ["passive"],
    gainsRules: ["veteran"],
  },
  {
    name: "The Banner of the Dark Heart",
    fight: "left out",
    type: "banner",
    points: 50,
    effect:
      "The unit rolls an extra D6 for Fear, Panic and Terror tests and discards the highest. It can't use the General's Inspiring Presence.",
    phases: ["passive"],
  },
  {
    name: "Standard of the Fell Warrior",
    type: "banner",
    points: 15,
    effect:
      "Single use. In the Remaining Moves sub-phase, the unit may redress its ranks for free just before it moves. It then moves as normal, but can't turn or make a quick turn.",
    phases: ["movement"],
    subPhases: ["remaining-moves"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "The Ranger's Glass",
    type: "enchanted-item",
    points: 20,
    effect:
      "If your General has it, add 1 to your roll to choose who takes the first turn. If both Generals have one, roll off: only the winner may use it.",
    phases: ["passive"],
  },
  {
    name: "The All-Seeing Eye of Numas",
    type: "enchanted-item",
    points: 15,
    effect:
      "The bearer ignores the modifiers for partial and full cover, and ignores woods when working out line of sight to shoot.",
    phases: ["shooting"],
    yourTurnOnly: true,
  },
  {
    name: "Wilderness Map",
    type: "enchanted-item",
    points: 10,
    effect:
      "When the bearer or their unit causes a roll on the Wilderness Terrain table, you may re-roll the D6.",
    phases: ["passive"],
  },
  {
    name: "Enchanted Almanack",
    type: "enchanted-item",
    points: 5,
    effect: "You may re-roll your D6 on the Chaos of War table.",
    phases: ["passive"],
  },
  {
    name: "Daemon-Blooded Steed",
    mountMods: { m: 1, s: 1, a: 1 },
    type: "enchanted-item",
    points: 15,
    effect:
      "Cavalry only. The bearer's mount has +1 Movement, Strength and Attacks (to 10), and Impetuous.",
    phases: ["movement", "combat"],
    gainsRules: ["impetuous"],
  },
  {
    name: "Elixir of Power",
    tracks: {
      label: "drunk: +1 S, A and I until your next turn",
      change: { s: 1, a: 1, i: 1 },
      once: true,
    },
    type: "enchanted-item",
    points: 15,
    effect:
      "Single use. In your Command sub-phase: the bearer has +1 Strength, Attacks and Initiative (to 10) until your next Start of Turn sub-phase, then loses a Wound that Regeneration can't recover.",
    phases: ["strategy"],
    subPhases: ["command"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Scroll of Fiery Convocation",
    boundSpell: {
      spell: "Fireball",
      note: "Single use, instead of a spell the bearer knows.",
    },
    type: "arcane-item",
    points: 15,
    effect:
      "Single use. The bearer may cast Fireball (Battle Magic) from it, instead of a spell they know.",
    phases: ["shooting"],
    subPhases: ["shoot"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Scroll of Deathly Whispers",
    boundSpell: {
      spell: "Deathly Cabal",
      note: "Single use, instead of a spell the bearer knows.",
    },
    type: "arcane-item",
    points: 10,
    effect:
      "Single use. The bearer may cast Deathly Cabal (Necromancy) from it, instead of a spell they know.",
    phases: ["strategy", "movement", "shooting"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Scroll of Obfuscation",
    boundSpell: {
      spell: "Confounding Convocation",
      note: "Single use, instead of a spell the bearer knows.",
    },
    type: "arcane-item",
    points: 5,
    effect:
      "Single use. The bearer may cast Confounding Convocation (Illusion) from it, instead of a spell they know.",
    phases: ["strategy", "movement", "shooting"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Scroll of Invocation",
    type: "arcane-item",
    points: 30,
    effect:
      "0-1 per Wizard. Single use. Instead of a Casting roll, the spell is cast as if the Wizard had rolled exactly its casting value. It can be dispelled as normal.",
    phases: ["strategy", "movement", "shooting"],
    yourTurnOnly: true,
    singleUse: true,
  },
  {
    name: "Wyrdstone Shard",
    type: "arcane-item",
    points: 10,
    effect:
      "Single use. Just before a Casting or Dispel roll, the bearer may add 1 to it.",
    phases: ["strategy", "movement", "shooting"],
    singleUse: true,
  },
  {
    name: "Rod of Might",
    type: "arcane-item",
    points: 50,
    effect:
      "The bearer may add 1 to any of their casting results, but miscasts on a natural double 1 or double 2.",
    phases: ["strategy", "movement", "shooting"],
    yourTurnOnly: true,
  },
  {
    name: "Infernal Familiar",
    type: "arcane-item",
    points: 25,
    effect:
      "The bearer also knows Doombolt or Winds of Chaos (choose one). If they miscast it, they can't cast it again this game, as well as the Miscast table's result.",
    phases: ["strategy", "shooting"],
    yourTurnOnly: true,
  },
];

export default ITEMS;
