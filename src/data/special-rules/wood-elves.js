/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "the arrow of kurnous",
    displayName: "The Arrow of Kurnous",
    passive: true,
    phases: [
      {
        subPhaseId: "deployment",
        description:
          'Once deployment is complete (before the first-turn roll-off): if the enemy General is within 36" of any model with this rule, the enemy General suffers a single S3 hit (no armour or Regeneration saves; Ward saves allowed). The opponent gains +1 to their first-turn roll-off if the arrow is fired.',
      },
    ],
  },
  {
    id: "daughters of eternity",
    displayName: "Daughters of Eternity",
    passive: true,
    description: "4+ Ward save.",
    phases: [],
    ward: "4+",
  },
  {
    id: "tree spirit",
    displayName: "Tree Spirit",
    joining: "both",
    description:
      "Characters with this rule can only join units with it, and those units can only be joined by (or use the Leadership of) such characters — but may use the Leadership of a non-fleeing friendly Tree Spirit character within Command range.",
    passive: true,
    phases: [],
  },
  {
    id: "tree whack",
    displayName: "Tree Whack",
    description:
      "Once per turn, use one Attack for a Tree Whack: nominate a model in an engaged enemy unit; it takes an Initiative test. Fail = D3 hits at this model's Strength, no armour save (Ward/Regeneration allowed).",
    phases: ["choose-fight"],
  },
  {
    id: "talismanic tattoos",
    displayName: "Talismanic Tattoos",
    description: "6+ Ward save against any wounds suffered.",
    passive: true,
    phases: [],
    ward: "6+",
  },
  {
    id: "parry",
    displayName: "Parry",
    aliases: ["parry (wood elves)"],
    description:
      "When fighting with a hand weapon and shield, or Asrai spear and shield, improves its armour value by 1.",
    phases: ["choose-fight"],
  },
  {
    id: "courage beyond compare",
    displayName: "Courage Beyond Compare",
    description:
      "A Guardians of Talsyn unit this character joins gains Immune to Psychology (lost if it leaves).",
    passive: true,
    phases: [],
  },
  {
    id: "troubadour of loec",
    displayName: "Troubadour of Loec",
    description:
      "While joined to Wardancers, this Shadowdancer has the Dances of Loec rule.",
    passive: true,
    phases: [],
  },
  {
    id: "dances of loec",
    displayName: "Dances of Loec",
    description:
      "When this unit's combat is chosen, pick one Dance for the whole unit, lasting this Combat phase.",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "When this unit's combat is chosen, pick one Dance for the whole unit, lasting this Combat phase.",
        table: {
          resultLabel: "Dance",
          rows: [
            { result: "Whirling Death", effect: "Weapons' AP improved by 2" },
            { result: "Storm of Blades", effect: "Extra Attacks (+1)" },
            { result: "The Shadows Coil", effect: "4+ Ward save" },
            { result: "Woven Mist", effect: "Enemies attacking it: -1 To Hit" },
          ],
        },
      },
    ],
  },
  {
    id: "guardians of the wildwood",
    displayName: "Guardians of the Wildwood",
    description:
      "In base contact with an enemy causing Fear or Terror: +1 Attacks (max 10) and Multiple Wounds (2).",
    phases: ["choose-fight"],
  },
  {
    id: "deepwood coven",
    grantsSpell: true,
    // its one spell comes from one of these, cast as a Bound spell
    spells: { count: 1, lores: ["battle-magic", "elementalism"] },
    magic: true,
    displayName: "Deepwood Coven",
    description:
      "Knows one random Battle Magic or Elementalism spell (or that lore's signature spell), cast as a Bound spell: Power Level 0, 1 with a Handmaiden of the Thorn, 2 with Handmaiden and standard bearer.",
    phases: ["conjuration", "shoot"],
    yourTurnOnly: true,
  },
  {
    id: "hawk-eyed archer",
    displayName: "Hawk-eyed Archer",
    description:
      "May target any enemy character in line of sight regardless of the Lone character rules, and may target a specific model (e.g. champion or character) within its target unit.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "run with the pack",
    displayName: "Run with the Pack",
    description:
      "While a Beast Keeper remains, the unit isn't Undisciplined and its war beasts don't fear Flaming Attacks. The unit may use the Movement of most of its models.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "boldest of the bold",
    displayName: "Boldest of the Bold",
    description: "Araloth ignores all negative modifiers to his Leadership.",
    passive: true,
    phases: [],
  },
  {
    id: "favour of the goddess",
    displayName: "Favour of the Goddess",
    description: "5+ Ward save against any wounds suffered.",
    passive: true,
    phases: [],
    ward: "5+",
  },
  {
    id: "skaryn the eye thief",
    displayName: "Skaryn the Eye Thief",
    description:
      'Roll D6: on 3+, one enemy model within 18" suffers a S4 AP -1 hit; if it takes an unsaved wound, -D3 WS and I (min 1) for the rest of the game.',
    phases: ["command"],
    yourTurnOnly: true,
  },

  // ─── Spirits of the Forest (River of Bones: Army of Infamy) ─────────
  {
    id: "blessings of the elder wood",
    displayName: "Blessings of the Elder Wood",
    description:
      "Spirits of the Forest: a character with the Tree Spirit special rule may take a single Blessing (Oak, Ash, Willow or Yew), each once per army. See the character's magic items.",
    passive: true,
    phases: [],
  },
  {
    id: "deepwood ambush",
    displayName: "Deepwood Ambush",
    description:
      'Spirits of the Forest: Dryads and Tree Kin (+1 pt per model), and Branchwraiths, Treemen, Treemen Ancients, Gargantuan Treemen and Gargantuan Treemen Ancients (+10 pts per model), may have Ambushers. An Ambushing unit arriving from Reserves may be placed completely within a wood, not within 6" of an enemy unit, instead of at a battlefield edge.',
    phases: [
      {
        subPhaseId: "compulsory-moves",
        fromRound: 2,
        description:
          'An Ambushing Spirit of the Forest arriving from Reserves may be placed completely within a wood, not within 6" of an enemy unit, instead of at a battlefield edge.',
      },
    ],
    yourTurnOnly: true,
  },

  // ─── Kinbands of Athel Loren (River of Bones) ───────────────────────
  // Glade Guard, Eternal Guard, Deepwood Scouts, Wildwood Rangers or Glade
  // Riders in a Grand Army or an Army of Infamy may belong to one Kindred.
  {
    id: "kinbands of cavaroc",
    displayName: "Kinbands of Cavaroc",
    aliases: ["the kinbands of cavaroc"],
    description: "Vanguard, and +1 Movement for the unit and its mounts.",
    grantsRules: ["Vanguard"],
    statMods: { M: 1 },
    statModsOnMounts: true,
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "kinbands of argwylon",
    displayName: "Kinbands of Argwylon",
    aliases: ["the kinbands of argwylon"],
    description: "The unit gains the Magic Resistance (-1) special rule.",
    grantsRules: ["Magic Resistance (-1)"],
    passive: true,
    phases: [],
  },
  {
    id: "kinbands of atylwyth",
    displayName: "Kinbands of Atylwyth",
    aliases: ["the kinbands of atylwyth"],
    description:
      "The unit may re-roll To Hit rolls of a natural 1. (An army with any of these units may include no more than one Tree Spirit unit per 1,000 points.)",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }, "choose-fight"],
  },
  {
    id: "kinbands of modryn",
    displayName: "Kinbands of Modryn",
    aliases: ["the kinbands of modryn"],
    description:
      "During the Shooting phase, the unit may re-roll To Wound rolls of a natural 1.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "kinbands of cythral",
    displayName: "Kinbands of Cythral",
    aliases: ["the kinbands of cythral"],
    description:
      "Automatically passes Dangerous Terrain tests, and has a 5+ Ward save against wounds caused by a unit whose troop type is 'monster'.",
    phases: [
      "remaining-moves",
      { subPhaseId: "shoot", opponentOnly: true },
      "choose-fight",
    ],
  },
  {
    id: "kinbands of torgovann",
    displayName: "Kinbands of Torgovann",
    aliases: ["the kinbands of torgovann"],
    description:
      "One non-magical combat weapon (noted on the muster list) has its Armour Piercing improved by 1.",
    phases: ["choose-fight"],
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "hagbane tips",
    displayName: "Hagbane Tips",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "Even a scratch from an arrow dipped in Hagbane sap can prove fatal. An Asrai longbow with Hagbane Tips has the Poisoned Attacks special rule.",
  },
  {
    id: "moonfire shot",
    displayName: "Moonfire Shot",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "Glowing eerily with pale light, the touch of these arrows brings searing agony. An Asrai longbow with Moonfire Shot has the Flaming Attacks and Magical Attacks special rules.",
  },
  {
    id: "swiftshiver shards",
    displayName: "Swiftshiver Shards",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "These arrows seem to fly from the bow of their own accord. An Asrai longbow with Swiftshiver Shards has the Multiple Shots (2) special rule.",
  },
  {
    id: "trueflight arrows",
    displayName: "Trueflight Arrows",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
    description:
      "These enchanted arrows seek out their targets with unerring accuracy. An Asrai longbow with Trueflight Arrows has the Ignores Cover and Quick Shot special rules.",
  },
  {
    id: "spectral hounds",
    displayName: "Spectral Hounds",
    // nothing to it once the last Hound is gone
    phases: [
      { subPhaseId: "choose-fight", whileCompanions: true },
      { subPhaseId: "shoot", opponentOnly: true, whileCompanions: true },
    ],
    description:
      "Hounds of Orion can only be wounded by magical attacks. In addition, whilst one or more Hounds of Orion remains, Orion himself cannot be targeted by enemy shooting.",
  },
  {
    id: "protectors of the ancient wood",
    displayName: "Protectors of the Ancient Wood",
    description:
      "Host of Talsyn: while it controls a special feature, this unit may re-roll rolls To Hit and To Wound of a natural 1 in the Combat phase.",
    phases: ["choose-fight"],
  },
  {
    id: "worthy of kurnous",
    displayName: "Worthy of Kurnous",
    description:
      "Orion's Wild Hunt: re-roll rolls To Hit of a natural 1, in the Shooting and Combat phases, against the enemy character or monster nominated before the first turn. +100 VP if it is slain, has fled the battlefield or is fleeing when the game ends.",
    phases: [{ subPhaseId: "shoot", shootersOnly: true }, "choose-fight"],
  },
  {
    id: "woodland ambush",
    displayName: "Woodland Ambush",
    description:
      'Once terrain is placed, the Wood Elf player may place one additional wood, 3" to 9" across, anywhere outside the opponent\'s deployment zone and not within 12" of the centre of the battlefield.',
    phases: ["deployment"],
  },
];

export default RULES;
