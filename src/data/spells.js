// Spell types: assailment, conveyance, enchantment, hex, magic-missile, magical-vortex

import { SUPPLEMENT_SPELLS } from "./supplements/index.js";

/** @type {Record<string, import("../types").Lore>} */
export const LORES = {
  "battle-magic": {
    name: "Battle Magic",
    spells: [
      {
        num: "S",
        name: "Hammerhand",
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
      {
        num: 1,
        name: "Fireball",
        type: "magic-missile",
        cv: "8+",
        range: '24"',
      },
      {
        num: 2,
        name: "Curse of Arrow Attraction",
        type: "hex",
        cv: "7+",
        range: '21"',
      },
      {
        num: 3,
        name: "Pillar of Fire",
        type: "magical-vortex",
        cv: "9+",
        range: '12"',
      },
      {
        num: 4,
        name: "Arcane Urgency",
        type: "conveyance",
        cv: "9+",
        range: '15"',
      },
      {
        num: 5,
        name: "Oaken Shield",
        type: "enchantment",
        cv: "7+",
        range: "Self",
      },
      {
        num: 6,
        name: "Curse of Cowardly Flight",
        type: "hex",
        cv: "8+",
        range: '15"',
      },
    ],
  },
  daemonology: {
    name: "Daemonology",
    spells: [
      {
        num: "S",
        name: "The Summoning",
        type: "magic-missile",
        cv: "9+",
        range: '18"',
      },
      {
        num: 1,
        name: "Steed of Shadows",
        type: "conveyance",
        cv: "8+",
        range: '15"',
      },
      {
        num: 2,
        name: "Gathering Darkness",
        type: "hex",
        cv: "9+",
        range: '12"',
      },
      {
        num: 3,
        name: "Daemonic Familiars",
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 4,
        name: "Daemonic Vessel",
        type: "enchantment",
        cv: "9+",
        range: "Self",
      },
      {
        num: 5,
        name: "Vortex of Chaos",
        type: "magical-vortex",
        cv: "8+",
        range: '15"',
      },
      {
        num: 6,
        name: "Daemonic Vigour",
        type: "enchantment",
        cv: "9+",
        range: '15"',
      },
    ],
  },
  "dark-magic": {
    name: "Dark Magic",
    spells: [
      {
        num: "S",
        name: "Doombolt",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "magic-missile",
        cv: "8+",
        range: '24"',
      },
      { num: 1, name: "Word of Pain", type: "hex", cv: "10+", range: '18"' },
      {
        num: 2,
        name: "Stream of Corruption",
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 3,
        name: "Infernal Gateway",
        type: "conveyance",
        cv: "9+",
        range: '12"',
      },
      {
        num: 4,
        name: "Phantasmagoria",
        type: "magical-vortex",
        cv: "9+",
        range: '12"',
      },
      {
        num: 5,
        name: "Battle Lust",
        type: "enchantment",
        cv: "9+",
        range: '12"',
      },
      {
        num: 6,
        name: "Soul Eater",
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
    ],
  },
  elementalism: {
    name: "Elementalism",
    spells: [
      { num: "S", name: "Storm Call", type: "hex", cv: "7+", range: '12"' },
      {
        num: 1,
        name: "Flaming Sword",
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
      { num: 2, name: "Plague of Rust", type: "hex", cv: "9+", range: '21"' },
      {
        num: 3,
        name: "Summon Elemental Spirit",
        type: "magical-vortex",
        cv: "9+",
        range: '15"',
      },
      {
        num: 4,
        name: "Earthen Ramparts",
        type: "enchantment",
        cv: "9+",
        range: '15"',
      },
      {
        num: 5,
        name: "Wind Blast",
        type: "magic-missile",
        cv: "8+",
        range: '15"',
      },
      {
        num: 6,
        name: "Travel Mystical Pathway",
        type: "conveyance",
        cv: "10+",
        range: '9"',
      },
    ],
  },
  "high-magic": {
    name: "High Magic",
    spells: [
      { num: "S", name: "Drain Magic", type: "hex", cv: "9+", range: "Self" },
      {
        num: 1,
        name: "Walk Between Worlds",
        type: "conveyance",
        cv: "10+",
        range: "Self",
      },
      {
        num: 2,
        name: "Fiery Convocation",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 5,
        type: "magic-missile",
        cv: "10+",
        range: '18"',
      },
      {
        num: 3,
        name: "Tempest",
        type: "magical-vortex",
        cv: "9+",
        range: '12"',
      },
      {
        num: 4,
        name: "Corporeal Unmaking",
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 5,
        name: "Fury of Khaine",
        type: "enchantment",
        cv: "9+",
        range: '12"',
      },
      {
        num: 6,
        name: "Shield of Saphery",
        type: "enchantment",
        cv: "8+",
        range: '18"',
      },
    ],
  },
  illusion: {
    name: "Illusion",
    spells: [
      {
        num: "S",
        name: "Glittering Robe",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
      {
        num: 1,
        name: "Mind Razor",
        type: "magic-missile",
        cv: "7+",
        range: '15"',
      },
      {
        num: 2,
        name: "Shimmering Dragon",
        type: "conveyance",
        cv: "8+",
        range: '12"',
      },
      {
        num: 3,
        name: "Column of Crystal",
        type: "magical-vortex",
        cv: "10+",
        range: '9"',
      },
      {
        num: 4,
        name: "Confounding Convocation",
        type: "hex",
        cv: "8+",
        range: '9"',
      },
      {
        num: 5,
        name: "Spectral Doppelganger",
        type: "assailment",
        cv: "9+",
        range: "Combat",
      },
      { num: 6, name: "Miasmic Mirage", type: "hex", cv: "10+", range: '15"' },
    ],
  },
  necromancy: {
    name: "Necromancy",
    spells: [
      {
        num: "S",
        name: "The Dwellers Below",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
      {
        num: 1,
        name: "Deathly Cabal",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
      {
        num: 2,
        name: "Unquiet Spirits",
        type: "magic-missile",
        cv: "8+",
        range: '15"',
      },
      {
        num: 3,
        name: "Spiritual Vortex",
        type: "magical-vortex",
        cv: "10+",
        range: '12"',
      },
      { num: 4, name: "Curse of Years", type: "hex", cv: "9+", range: '15"' },
      {
        num: 5,
        name: "Spectral Steed",
        type: "conveyance",
        cv: "9+",
        range: '12"',
      },
      { num: 6, name: "Spirit Leech", type: "hex", cv: "8+", range: '18"' },
    ],
  },
  "waaagh-magic": {
    name: "Waaagh! Magic",
    spells: [
      {
        num: "S",
        name: "Fist of Gork (or Mork)",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 5,
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 1,
        name: "Vindictive Glare",
        type: "magic-missile",
        cv: "8+",
        range: '21"',
      },
      {
        num: 2,
        name: "Hand of Mork (or Gork)",
        type: "conveyance",
        cv: "7+",
        range: '18"',
      },
      { num: 3, name: "Bad Moon Rizin'", type: "hex", cv: "10+", range: '15"' },
      {
        num: 4,
        name: "Evil Sun Shinin'",
        type: "enchantment",
        cv: "9+",
        range: "Self",
      },
      {
        num: 5,
        name: "'Ere We Go!",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
      {
        num: 6,
        name: "Foot of Gork (or Mork)",
        type: "magical-vortex",
        cv: "8+",
        range: '15"',
      },
    ],
  },

  // Faction-specific full lores
  "primal-magic": {
    name: "Lore of Primal Magic",
    faction: "Beastmen",
    spells: [
      {
        num: "S",
        name: "Primordial Gloom",
        type: "magical-vortex",
        cv: "9+",
        range: '12"',
      },
      {
        num: 1,
        name: "Call of the Wild",
        type: "conveyance",
        cv: "8+",
        range: '12"',
      },
      {
        num: 2,
        name: "In the Gloaming Wildwood",
        type: "hex",
        cv: "10+",
        range: '15"',
      },
      {
        num: 3,
        name: "Flock of Doom",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 4,
        name: "Fury of the Beast",
        type: "enchantment",
        cv: "9+",
        range: "Self",
      },
      {
        num: 5,
        name: "Strangleroot",
        type: "magic-missile",
        cv: "8+",
        range: '4D6"',
      },
      {
        num: 6,
        name: "'Neath The Shaden Wodespan",
        type: "magical-vortex",
        cv: "10+",
        range: '15"',
      },
    ],
  },
  shadowlands: {
    name: "Lore of the Shadowlands",
    faction: "Warriors of Chaos",
    spells: [
      {
        num: "S",
        name: "Maelstrom of Chaos",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "magic-missile",
        cv: "7+",
        range: '15"',
      },
      {
        num: 1,
        name: "Blackened Bolts",
        type: "magic-missile",
        cv: "8+",
        range: '18"',
      },
      {
        num: 2,
        name: "Veil of Gloom",
        type: "enchantment",
        cv: "9+",
        range: '15"',
      },
      {
        num: 3,
        name: "Vortex of Darkness",
        type: "magical-vortex",
        cv: "10+",
        range: '15"',
      },
      {
        num: 4,
        name: "Shadowed Assailants",
        type: "assailment",
        cv: "8+",
        range: "Combat",
      },
      {
        num: 5,
        name: "Crawling Mists",
        type: "conveyance",
        cv: "6+/9+",
        range: "Self",
      },
      {
        num: 6,
        name: "Chains of Darkness",
        type: "hex",
        cv: "8+",
        range: '18"',
      },
    ],
  },
  "troll-magic": {
    name: "Lore of Troll Magic",
    faction: "Orc & Goblin Tribes",
    spells: [
      {
        num: "S",
        name: "Big Smartz",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
      {
        num: 1,
        name: "Acidic Bile",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "magic-missile",
        cv: "8+",
        range: '18"',
      },
      { num: 2, name: "Troll Brainz", type: "hex", cv: "9+", range: '15"' },
      {
        num: 3,
        name: "Ravenous Recourse",
        type: "conveyance",
        cv: "8+",
        range: "Self",
      },
      {
        num: 4,
        name: "Foetid Whirlpool",
        type: "magical-vortex",
        cv: "9+",
        range: '18"',
      },
      {
        num: 5,
        name: "Torrent of Filth",
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
      {
        num: 6,
        name: "Rapid Regeneration",
        type: "enchantment",
        cv: "8+",
        range: '12"',
      },
    ],
  },
  "the-wilds": {
    name: "Lore of the Wilds",
    faction: "Wood Elves",
    spells: [
      {
        num: "S",
        name: "Swirling Mists",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
      {
        num: 1,
        name: "Fury of Athel Loren",
        type: "magic-missile",
        cv: "9+",
        range: '18"',
      },
      {
        num: 2,
        name: "Ariel's Blessing",
        type: "enchantment",
        cv: "9+",
        range: '10"',
      },
      {
        num: 3,
        name: "Spiteful Torrent",
        type: "magical-vortex",
        cv: "10+",
        range: '15"',
      },
      {
        num: 4,
        name: "Durthu's Wrath",
        type: "assailment",
        cv: "9+",
        range: "Combat",
      },
      {
        num: 5,
        name: "Hidden Pathways",
        type: "conveyance",
        cv: "8+",
        range: '12"',
      },
      { num: 6, name: "Sapping Blight", type: "hex", cv: "9+", range: '12"' },
    ],
  },

  // Faction-specific signature spells (not full lores)
  "athel-loren": {
    name: "Lore of Athel Loren",
    faction: "Wood Elves",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Tree Singing",
        type: "magical-vortex",
        cv: "7+/9+",
        range: '15"',
      },
      {
        num: "S",
        name: "Forest Walker",
        type: "conveyance",
        cv: "9+",
        range: '24"',
      },
      {
        num: "S",
        name: "Flock of Doom",
        // blast template (tow.whfb.app): the template tool opens at this size
        template: 3,
        type: "magic-missile",
        cv: "8+",
        range: '18"',
      },
    ],
  },
  beasts: {
    name: "Lore of Beasts",
    faction: "Beastmen",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Viletide",
        type: "magic-missile",
        cv: "9+",
        range: '15"',
      },
      {
        num: "S",
        name: "Devolve",
        type: "magic-missile",
        cv: "8+",
        range: '15"',
      },
      {
        num: "S",
        name: "Mantle of Ghorok",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
    ],
  },
  chaos: {
    name: "Lore of Chaos",
    faction: "Warriors of Chaos",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Winds of Chaos (Undivided)",
        type: "hex",
        cv: "7+/9+",
        range: '21"',
      },
      {
        num: "S",
        name: "Acquiescence (Slaanesh)",
        type: "hex",
        cv: "6+",
        range: '12"',
      },
      {
        num: "S",
        name: "Fleshy Abundance (Nurgle)",
        type: "enchantment",
        cv: "7+",
        range: "Self",
      },
      {
        num: "S",
        name: "Blue Fire (Tzeentch)",
        type: "magic-missile",
        cv: "9+",
        range: '18"',
      },
    ],
  },
  daemons: {
    name: "Lore of Daemons",
    faction: "Daemons of Chaos",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Plague Wind (Nurgle)",
        type: "magical-vortex",
        cv: "7+",
        range: '12"',
      },
      {
        num: "S",
        name: "Cacophonic Hymn (Slaanesh)",
        type: "hex",
        cv: "10+",
        range: '12"',
      },
      {
        num: "S",
        name: "Pink Fire (Tzeentch)",
        type: "magic-missile",
        cv: "8+",
        range: '18"',
      },
      {
        num: "S",
        name: "Gift of Mutation (Tzeentch)",
        type: "hex",
        cv: "8+/12+",
        range: '12"',
      },
    ],
  },
  gork: {
    name: "Lore of Gork",
    faction: "Orc & Goblin Tribes",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Brain Bursta",
        type: "assailment",
        cv: "9+",
        range: "Combat",
      },
      {
        num: "S",
        name: "Gaze of Gork",
        type: "magic-missile",
        cv: "9+",
        range: '5D6"',
      },
    ],
  },
  mork: {
    name: "Lore of Mork",
    faction: "Orc & Goblin Tribes",
    signatureOnly: true,
    spells: [
      { num: "S", name: "Mork's Curse", type: "hex", cv: "7+", range: '18"' },
      { num: "S", name: "Itchy Nuisance", type: "hex", cv: "9+", range: '15"' },
    ],
  },
  hashut: {
    name: "Lore of Hashut",
    faction: "Chaos Dwarfs",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Curse of Hashut",
        type: "magic-missile",
        cv: "9+",
        range: '18"',
      },
      { num: "S", name: "Storm of Ash", type: "hex", cv: "10+", range: "Self" },
      {
        num: "S",
        name: "Flames of Hashut",
        type: "assailment",
        cv: "9+",
        range: "Combat",
      },
    ],
  },
  lustria: {
    name: "Lore of Lustria",
    faction: "Lizardmen",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Apotheosis",
        type: "enchantment",
        cv: "10+/12+",
        range: '24"',
      },
      {
        num: "S",
        name: "Monsoon",
        type: "magical-vortex",
        cv: "8+",
        range: '15"',
      },
    ],
  },
  naggaroth: {
    name: "Lore of Naggaroth",
    faction: "Dark Elves",
    signatureOnly: true,
    spells: [
      { num: "S", name: "Cursing Word", type: "hex", cv: "9+", range: '12"' },
      {
        num: "S",
        name: "Black Horror",
        type: "magical-vortex",
        cv: "9+",
        range: '18"',
      },
    ],
  },
  nehekhara: {
    name: "Lore of Nehekhara",
    faction: "Tomb Kings",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Djaf's Incantation of Cursed Blades",
        type: "enchantment",
        cv: "7+",
        range: "Self",
      },
      {
        num: "S",
        name: "Khsar's Incantation of the Desert Wind",
        type: "enchantment",
        cv: "6+/10+",
        range: "Self",
      },
      {
        num: "S",
        name: "Usekhp's Incantation of Desiccation",
        type: "hex",
        cv: "9+",
        range: '15"',
      },
    ],
  },
  saphery: {
    name: "Lore of Saphery",
    faction: "High Elves",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Hand of Khaine",
        type: "assailment",
        cv: "7+",
        range: "Combat",
      },
      {
        num: "S",
        name: "Courage of Aenarion",
        type: "enchantment",
        cv: "10+",
        range: '15"',
      },
      {
        num: "S",
        name: "Vaul's Unmaking",
        type: "hex",
        cv: "11+",
        range: '12"',
      },
    ],
  },
  "great-maw": {
    name: "Lore of the Great Maw",
    faction: "Ogre Kingdoms",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Toothcracker",
        type: "enchantment",
        cv: "7+/10+",
        range: '12"',
      },
      {
        num: "S",
        name: "Trollguts",
        type: "enchantment",
        cv: "8+/11+",
        range: '15"',
      },
    ],
  },
  "horned-rat": {
    name: "Lore of the Horned Rat",
    faction: "Skaven",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Skitterleap",
        type: "conveyance",
        cv: "8+",
        range: '18"',
      },
      {
        num: "S",
        name: "Warp Lightning",
        type: "magic-missile",
        cv: "10+",
        range: '18"',
      },
      {
        num: "S",
        name: "Cloud of Corruption",
        type: "magical-vortex",
        cv: "10+",
        range: '9"',
      },
    ],
  },
  "the-lady": {
    name: "Lore of the Lady",
    faction: "Bretonnia",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "The Lady's Gift",
        type: "enchantment",
        cv: "7+/10+",
        range: '12"',
      },
      {
        num: "S",
        name: "Burning Gaze",
        type: "magic-missile",
        cv: "9+",
        range: '5D6"',
      },
      {
        num: "S",
        name: "The Lady's Wrath",
        type: "enchantment",
        cv: "9+",
        range: "Self",
      },
    ],
  },
  undeath: {
    name: "Lore of Undeath",
    faction: "Vampire Counts",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Vanhal's Danse Macabre",
        type: "enchantment",
        cv: "8+/12+",
        range: '12"',
      },
      {
        num: "S",
        name: "Hellish Vigour",
        type: "enchantment",
        cv: "7+/10+",
        range: "Self",
      },
      {
        num: "S",
        name: "Raise Dead",
        type: "enchantment",
        cv: "10+",
        range: '12"',
      },
    ],
  },
  yang: {
    name: "Lore of Yang",
    faction: "Grand Cathay",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Constellation of the Dragon",
        type: "magic-missile",
        cv: "7+/11+",
        range: '18"',
      },
      {
        num: "S",
        name: "Great Bastion",
        type: "enchantment",
        cv: "9+",
        range: '12"',
      },
      {
        num: "S",
        name: "Might of Heaven & Earth",
        type: "enchantment",
        cv: "9+/12+",
        range: "Self",
      },
    ],
  },
  yin: {
    name: "Lore of Yin",
    faction: "Grand Cathay",
    signatureOnly: true,
    spells: [
      {
        num: "S",
        name: "Spirits of Wind & Shadow",
        type: "hex",
        cv: "10+",
        range: '15"',
      },
      {
        num: "S",
        name: "Accursed Mirror",
        type: "hex",
        cv: "9+",
        range: '15"',
      },
      {
        num: "S",
        name: "Ancestral Warriors",
        type: "assailment",
        cv: "7+/11+",
        range: "Combat",
      },
    ],
  },
  "vortex-of-souls": {
    name: "Vortex of Souls",
    bound: true,
    spells: [
      {
        num: 1,
        name: "Light of Death",
        type: "magic-missile",
        cv: "7+",
        range: '36"',
      },
      {
        num: 2,
        name: "Light of Protection",
        type: "enchantment",
        cv: "8+",
        range: "Self",
      },
    ],
  },
  "engine-of-the-gods": {
    name: "Engine of the Gods",
    bound: true,
    spells: [
      {
        num: 1,
        name: "Engine of the Gods",
        type: "magic-missile",
        cv: "8+",
        range: '15"',
      },
    ],
  },
  "solar-engine": {
    name: "Solar Engine",
    bound: true,
    spells: [
      {
        num: 1,
        name: "Solar Engine (Beam of Chotec)",
        type: "magic-missile",
        cv: "9+",
        range: '24"',
      },
    ],
  },
  ...SUPPLEMENT_SPELLS,
};

// Map from lore display name (lowercase) → lore key.
// First-write-wins: core lore keys take priority over supplement variants
// (e.g. "lore of naggaroth" → "naggaroth", not "naggaroth-renegade").
// The lore remap system in from-owb.js then converts base keys to the correct
// supplement variant for the army's chosen supplement version.
/**
 * The blast template a spell uses (3 or 5), by spell name, or null.
 * Magical vortexes are left out: they move about and are judged by eye.
 * @param {string} name
 * @returns {3 | 5 | null}
 */
export function spellTemplateSize(name) {
  for (const lore of Object.values(LORES))
    for (const spell of lore.spells || [])
      if (
        spell.name === name &&
        spell.template &&
        spell.type !== "magical-vortex"
      )
        return spell.template;
  return null;
}

/** Spells using a blast template, for finding them in item text */
export const TEMPLATE_SPELL_NAMES = [
  ...new Set(
    Object.values(LORES).flatMap((lore) =>
      (lore.spells || [])
        .filter((s) => s.template && s.type !== "magical-vortex")
        .map((s) => s.name),
    ),
  ),
];

/** A lore's name in lower case → its key ("lore of the wilds" → "the-wilds") */
/** @type {Record<string, string>} */
export const LORE_NAME_TO_KEY = {};
for (const [key, lore] of Object.entries(LORES)) {
  const name = lore.name.toLowerCase();
  if (!LORE_NAME_TO_KEY[name]) {
    LORE_NAME_TO_KEY[name] = key;
  }
}

/**
 * A spell type as a label ("magic-missile" → "Magic Missile")
 * @param {string} type
 */
export function getSpellTypeLabel(type) {
  /** @type {Record<string, string>} */
  const labels = {
    assailment: "Assailment",
    conveyance: "Conveyance",
    enchantment: "Enchantment",
    hex: "Hex",
    "magic-missile": "Magic Missile",
    "magical-vortex": "Magical Vortex",
  };
  return labels[type] || type;
}
