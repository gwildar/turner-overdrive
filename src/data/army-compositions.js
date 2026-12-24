/**
 * Army of Infamy / Army Composition bonus rules.
 *
 * Some army compositions grant additional special rules to specific units
 * that are not included in the OWB export. This file maps compositions
 * to the bonus rules they inject.
 *
 * Each composition has:
 *   id              – matches the armyComposition field from OWB JSON
 *   deploymentCards – array of { title, colour, description, items } shown on the deployment screen
 *   rules           – array of { rule, unitIds }
 *     rule    – special rule string to inject into unit.specialRules
 *     unitIds – array of OWB unit ID prefixes (before the dot) that gain the rule
 */

/**
 * Deployment cards that apply to all armies of a given armySlug,
 * regardless of army-of-infamy composition.
 */
/** @type {Record<string, import("./types").DeploymentCard[]>} */
export const ARMY_SLUG_DEPLOYMENT_CARDS = {
  "wood-elf-realms": [
    {
      title: "Woodland Ambush — Before Deployment",
      colour: "wh-green",
      description: "Place one additional wood on the battlefield.",
      items: [
        'Between 3" and 9" wide',
        "Cannot be placed within the opponent's deployment zone",
        'Cannot be placed within 12" of the centre of the battlefield',
      ],
    },
  ],
};

/** @type {Record<string, import("./types").ArmyComposition>} */
export const ARMY_COMPOSITIONS = {
  "mortuary-cults": {
    name: "Mortuary Cult",
    rules: [
      {
        rule: "Sepulchral Animus",
        unitIds: ["mortuary-priest", "high-priest"],
      },
      {
        rule: "Harmonious Incantations",
        unitIds: ["mortuary-priest", "high-priest"],
      },
      {
        rule: "The Terrors Below",
        optional: true,
        unitIds: ["tomb-scorpion", "necroserpents"],
      },
    ],
  },
  "questing-host": {
    name: "Questing Host",
    rules: [
      // the Grail Reliquae is part of a Battle Pilgrims unit (Battle Builder:
      // battle-pilgrims-grail-reliquae)
      {
        rule: "Acts of Gallantry",
        unitIds: ["battle-pilgrims", "battle-pilgrims-grail-reliquae"],
      },
      { rule: "Holy Weapons", withRule: "the questing vow" },
      { rule: "Warriors of Faith", withRule: "the questing vow" },
      // knights and characters with a Chivalrous Vow (they have the Blessing)
      { rule: "Questing Heroes", withRule: "blessings of the lady" },
    ],
  },
  "errantry-crusades": {
    name: "Errantry Crusade",
    rules: [
      {
        rule: "Crusader's Zeal",
        unitIds: [
          "baron",
          "paladin",
          "knights-of-the-realm",
          "mounted-knights-of-the-realm",
          "knights-of-the-realm-on-foot",
          "battle-pilgrims",
          "battle-pilgrims-grail-reliquae",
          "knights-errant",
          "questing-knights",
          "grail-knights",
          "pegasus-knights",
          "mounted-yeomen",
        ],
      },
      { rule: "Earn Your Spurs", unitIds: ["knights-errant"] },
      {
        rule: "The Crusader's Vow",
        optional: true,
        unitIds: [
          "baron",
          "battle-pilgrims",
          "battle-pilgrims-grail-reliquae",
          "grail-knights",
          "knights-errant",
          "knights-of-the-realm",
          "knights-of-the-realm-on-foot",
          "mounted-knights-of-the-realm",
          "mounted-yeomen",
          "paladin",
          "pegasus-knights",
          "questing-knights",
        ],
      },
    ],
  },
  "orions-wild-hunt": {
    name: "Orion's Wild Hunt",
    deploymentCards: [
      {
        title: "Worthy of Kurnous",
        colour: "wh-purple",
        description:
          "After all units are deployed, nominate a single enemy character or monster.",
        items: [
          "All friendly models re-roll To Hit rolls of 1 (shooting & combat) when targeting the nominated unit",
          "+100 VP if the nominated model is slain, flees, or is fleeing at game end",
        ],
      },
    ],
    rules: [
      { rule: "Worthy of Kurnous", all: true },
      // Chieftains of the Hunter-King: Wood Elf Nobles
      {
        rule: "Talismanic Tattoos",
        optional: true,
        unitIds: ["glade-lord", "glade-captain"],
      },
      // The Spirit of Kurnous
      {
        rule: "Furious Charge",
        optional: true,
        unitIds: [
          "glade-riders",
          "warhawk-riders",
          "wood-elf-beast-pack",
          "beast-pack",
        ],
      },
      {
        rule: "Impetuous",
        optional: true,
        unitIds: [
          "glade-riders",
          "warhawk-riders",
          "wood-elf-beast-pack",
          "beast-pack",
        ],
      },
    ],
  },
  "wolves-of-the-sea": {
    name: "Wolves of the Sea",
    deploymentCards: [
      {
        title: "Warriors' Duel — Before First Turn",
        colour: "wh-red",
        description:
          "Before the first-turn roll-off, either player may propose a Warriors' Duel.",
        items: [
          "Each side nominates one champion (infantry or cavalry, exactly 1 Wound)",
          "Champions fight in a challenge until one falls — winner's army takes the first turn",
          "If both fall simultaneously, revert to a standard roll-off",
          "If declined, Wolves of the Sea automatically takes the first turn",
          "Bretonnian opponent: accepting triggers Blessings of the Lady; declining causes units with Grail Vow to lose it",
        ],
      },
    ],
    rules: [
      { rule: "Favour of the Gods", all: true },
      // Sea-Born Raiders
      {
        rule: "Ambushers",
        optional: true,
        unitIds: ["chaos-marauders", "marauder-horsemen", "aspiring-champion"],
      },
    ],
  },
  // ── Armies of Infamy (tow.whfb.app/warhammer-armies) ────────────────
  "minotaur-blood-herd": {
    name: "Minotaur Blood Herd",
    rules: [
      // Bloodshed & Butchery
      {
        rule: "Impetuous",
        unitIds: ["doombull", "gorebull", "minotaur-herd", "gor-herd"],
      },
      { rule: "Champions of Slaughter", general: true },
    ],
  },
  "wild-herd": {
    name: "Wild Herd",
    rules: [
      { rule: "Dark Coven", unitIds: ["bray-shaman", "great-bray-shaman"] },
      // Ancient Sorcery
      {
        magic: ["lore of primal magic"],
        unitIds: ["bray-shaman", "great-bray-shaman"],
      },
      // Roaming Warbands: herds, and Beastmen and Centigor Chieftains
      {
        rule: "Ambushers",
        optional: true,
        unitIds: [
          "gor-herd",
          "ungor-herd",
          "primal-warherd",
          "centigor-herd",
          "beastlord",
          "wargor",
          "centigor-chieftain",
        ],
      },
    ],
  },
  "host-of-talsyn": {
    name: "Host of Talsyn",
    rules: [
      // Ancient Enemies
      { rule: "Hatred (Beastmen Brayherds)", all: true },
      { rule: "Protectors of the Ancient Wood", all: true },
      // In Tune With Nature: Wood Elf Mages (Shadowdancers too), Treeman
      // Ancients, Branchwraiths
      {
        magic: ["lore of the wilds"],
        unitIds: [
          "spellsinger",
          "spellweaver",
          "shadowdancer",
          "treeman-ancient",
          "treemen-ancient",
          "branchwraith",
        ],
      },
      // The Awakened Wood (and Battle Builder's Treemen)
      {
        rule: "Ambushers",
        optional: true,
        unitIds: [
          "dryads",
          "tree-kin",
          "treeman",
          "treeman-ancient",
          "treemen",
          "treemen-ancient",
        ],
      },
    ],
  },
  "heralds-of-darkness": {
    name: "Heralds of Darkness",
    rules: [{ rule: "Steeds of Darkness", troopTypes: ["cavalry", "chariot"] }],
  },
  "troll-horde": {
    name: "Troll Horde",
    rules: [
      {
        rule: "Oi! Dis Way!",
        unitIds: ["common-troll-mob", "river-troll-mob", "stone-troll-mob"],
      },
      { rule: "Enhanced Regeneration", withRule: "regeneration" },
      // Troll Tongue: Orc and Goblin Shamans
      {
        magic: ["lore of troll magic"],
        unitIds: [
          "orc-weirdboy",
          "orc-weirdnob",
          "goblin-oddgit",
          "goblin-oddnob",
          "night-goblin-oddgit",
          "night-goblin-oddnob",
        ],
      },
    ],
  },
  "nomadic-waaagh": {
    name: "Nomadic Waaagh!",
    rules: [
      // Hit 'em Fast and Hit 'em 'Ard!: Orcs on War Boars
      { rule: "Hit 'em Fast and Hit 'em 'Ard!", withMount: "war boar" },
      { rule: "Hit 'em Fast and Hit 'em 'Ard!", unitIds: ["orc-boar-boy-mob"] },
      { rule: "Impact Hits (1)", withMount: "war boar" },
      { rule: "Impact Hits (1)", unitIds: ["orc-boar-boy-mob"] },
      // Solitary Fighters
      {
        removes: ["da boyz", "quell impetuosity"],
        unitIds: ["black-orc-bigboss", "black-orc-warboss"],
      },
      // Cunning Hunters: Wolf Rider Mobs, and Goblin Bosses and Shamans on Giant Wolves
      {
        rule: "Ambushers",
        optional: true,
        unitIds: ["goblin-wolf-rider-mob"],
        withMount: "giant wolf",
      },
      // Hunting Packs: in place of Open Order and Skirmishers
      {
        rule: "Close Order",
        optional: true,
        unitIds: ["goblin-wolf-rider-mob"],
        replaces: ["open order", "skirmishers"],
      },
      {
        rule: "Horde",
        optional: true,
        unitIds: ["goblin-wolf-rider-mob"],
        replaces: ["open order", "skirmishers"],
      },
    ],
  },
  "city-state-of-nuln": {
    name: "City-state of Nuln",
    deploymentCards: [
      {
        title: "Entrenched Position — During Deployment",
        colour: "wh-green",
        description:
          "Entrench one war machine (not a character) for each Empire Engineer in your army.",
        items: [
          "An Entrenched war machine is behind partial cover and defending a low linear obstacle",
          "It stops being Entrenched if it moves for any reason, including a Vanguard move",
        ],
      },
    ],
    rules: [
      {
        rule: "Handgun Drill",
        unitIds: ["state-missile-troops", "nuln-state-missile-troops"],
      },
      { rule: "Veteran Outriders", optional: true, unitIds: ["outriders"] },
      // Engineers in Battle Builder, Empire Engineers in Old World Builder
      {
        rule: "Big Guns Know No Fear",
        unitIds: ["engineer", "empire-engineer"],
      },
      // Gun Limbers
      {
        rule: "Vanguard",
        optional: true,
        unitIds: [
          "great-cannon-empire",
          "mortar-empire",
          "great-cannon",
          "mortar",
          "helblaster-volley-gun",
          "helstorm-rocket-battery",
        ],
      },
      {
        rule: "Veteran",
        optional: true,
        unitIds: [
          "great-cannon-empire",
          "mortar-empire",
          "great-cannon",
          "mortar",
          "helblaster-volley-gun",
          "helstorm-rocket-battery",
        ],
      },
    ],
  },
  "nehekharan-royal-hosts": {
    name: "Nehekharan Royal Host",
    rules: [
      { rule: "Grind Them Down!", general: true },
      // Lay In Wait
      { rule: "Ambushers", optional: true, unitIds: ["skeleton-skirmishers"] },
      // Masterful Outriders
      {
        rule: "Chariot Runners",
        optional: true,
        unitIds: ["skeleton-horse-archers"],
      },
    ],
  },
  "bretonnian-exiles": {
    name: "Bretonnian Exiles",
    rules: [
      { rule: "Reclaimed Glory", withRule: "blessings of the lady" },
      {
        rule: "The Exile's Vow",
        optional: true,
        unitIds: [
          "baron",
          "knights-errant",
          "knights-of-the-realm",
          "knights-of-the-realm-on-foot",
          "mounted-knights-of-the-realm",
          "paladin",
          "pegasus-knights",
        ],
      },
    ],
  },
  "royal-clan": {
    name: "Royal Clans",
    deploymentCards: [
      {
        title: "Striking a Grudge — Before the First Turn",
        colour: "wh-red",
        description:
          "After deployment, nominate a single enemy character: their name goes in the Book of Grudges.",
        items: [
          "All friendly models gain Hatred (the nominated character)",
          "+75 VP if the nominated character is slain, has fled the battlefield or is fleeing when the game ends",
        ],
      },
    ],
    rules: [{ rule: "Ancestral Fury", all: true }],
  },
  "slayer-host": {
    name: "Slayer Host",
    deploymentCards: [
      {
        title: '"Look Snorri, Trolls!" — After Deployment',
        colour: "wh-red",
        description:
          "Before Scouts deploy or Vanguard moves are made, every unit of Slayers and Brotherhood of Grimnir may make a move.",
        items: [
          'Each unit moves D3+1" (rolled separately), as basic movement',
          "It may manoeuvre normally but cannot march",
        ],
      },
    ],
    rules: [
      { rule: "Worst Among Equals", general: true },
      // From the Wilds
      { rule: "Ambushers", optional: true, unitIds: ["slayers"] },
      { rule: "Skirmishers", optional: true, unitIds: ["slayers"] },
      // Troll Hunters
      {
        rule: "Scouts",
        optional: true,
        unitIds: ["daemon-slayer", "dragon-slayer"],
      },
      { rule: "Wards of Grimnir", optional: true, unitIds: ["slayers"] },
    ],
  },
  "expeditionary-force": {
    name: "Expeditionary Force",
    deploymentCards: [
      {
        title: "Subterranean Ambush — After Deployment",
        colour: "wh-green",
        description:
          "If your army includes Miners: after both sides deploy, place two 32mm Mine markers, plus one for each further unit of Miners.",
        items: [
          'Not in the enemy deployment zone, within 12" of another Mine marker, within 6" of an enemy unit, or within 3" of a special feature or objective',
          'Miners arriving as Reserves may be placed within 6" of a Mine marker (not within 6" of an enemy unit)',
          "That turn they can't charge and count as having moved for shooting",
        ],
      },
    ],
    rules: [
      {
        rule: "Expeditionary Marksmen",
        optional: true,
        unitIds: ["thunderers"],
      },
    ],
  },
  "barrow-kingdoms": {
    name: "Barrow Kingdoms",
    // Vassals of the Great Land: every Royal Herald, General or not
    rules: [{ rule: "Honour Thy King", unitIds: ["royal-herald"] }],
  },
  "hordes-of-chaos": {
    name: "Hordes of Chaos",
    rules: [
      { rule: "For the Dark Gods!", all: true },
      { rule: "An Unholy Union", all: true },
    ],
  },
  "warriors-of-wind-and-field": {
    name: "Warriors of Wind & Field",
    rules: [
      { rule: "Discipline of the Dragon", unitIds: ["sky-lantern"] },
      { rule: "Warriors of the Field", unitIds: ["peasant-levy"] },
      { rule: "Warriors of the Land", unitIds: ["peasant-levy"] },
      // Warriors of the Field
      { rule: "Move Through Cover", optional: true, unitIds: ["peasant-levy"] },
      // Warriors of the Wind
      { rule: "Reserve Move", optional: true, unitIds: ["peasant-levy"] },
      { rule: "Scouts", optional: true, unitIds: ["peasant-levy"] },
    ],
  },
  "jade-fleet": {
    name: "Jade Fleet",
    rules: [
      { rule: "Cathayan Black Powder", withShooting: "handgun|pistol" },
      { rule: "Mercenary Handgun Drill", unitIds: ["state-missile-troops"] },
      {
        rule: "Unity & Harmony",
        unitIds: ["jade-warriors", "jade-lancers", "jade-lancers-core"],
      },
      // War Balloons
      { rule: "Ambushers", optional: true, unitIds: ["sky-lantern"] },
    ],
  },
  "sea-guard-garrison": {
    name: "Sea Guard Garrison",
    deploymentCards: [
      {
        title: "From the Mists — After Deployment",
        colour: "wh-green",
        description:
          "Before Scouts deploy or Vanguard moves are made, you may remove one of your deployed units and redeploy it anywhere in your deployment zone.",
        items: [],
      },
    ],
    // Pride of the Fleet
    rules: [
      { rule: "Regimental Unit", unitIds: ["lothern-sea-guard"] },
      // Pride of the Fleet
      { rule: "Drilled", optional: true, unitIds: ["lothern-sea-guard"] },
      // From the Storm Clouds, Old World Rangers
      {
        rule: "Ambushers",
        optional: true,
        unitIds: ["lothern-skycutter", "shadow-warriors"],
        withMount: "skycutter",
      },
    ],
  },
  // ── Battle March Armies of Infamy (Warhammer Community, Dec 2026) ───
  // Battle Builder's force templates give these rules too: a rule a unit
  // already has isn't added again
  "guardians-of-the-underway": {
    name: "Guardians of the Underway",
    rules: [{ rule: "Collapse & Burn", general: true }],
  },
  "witchfinders-crusade": {
    name: "Witchfinders' Crusade",
    // Flaming Arrows: an Empire Archers option, given by the list
    rules: [
      // Pious Fury
      {
        rule: "Hatred (all enemies)",
        unitIds: [
          "free-company-militia",
          "empire-road-wardens",
          "road-wardens",
        ],
      },
      {
        rule: "Magic Resistance (-1)",
        unitIds: [
          "free-company-militia",
          "empire-road-wardens",
          "road-wardens",
        ],
      },
      { rule: "Flaming Arrows", optional: true, unitIds: ["empire-archers"] },
    ],
  },
  "kinbands-of-fyr-darric": {
    name: "Kinbands of Fyr Darric",
    // Servants of Loec (Shimmering Quickness: a list option)
    rules: [
      { rule: "Dances of Loec", unitIds: ["shadowdancer"] },
      // Shimmering Quickness
      {
        rule: "Reserve Move",
        optional: true,
        unitIds: ["wardancers", "shadowdancer"],
      },
    ],
  },
  "black-orc-brawlerz": {
    name: "Black Orc Brawlerz",
    rules: [
      { rule: "Oi! Watch Dis!", unitIds: ["orc-mob", "orc-boar-boy-mob"] },
    ],
  },
  "ruinous-cults": {
    name: "Ruinous Cults",
    // Devotees of Ruin: how the list is written
    rules: [
      {
        rule: "The Eyes of Chaos",
        unitIds: ["chaos-marauders", "marauder-horsemen"],
      },
    ],
  },
  "centigor-warherds": {
    name: "Centigor Warherds",
    rules: [
      // Primal Magic
      { magic: ["lore of primal magic"], unitIds: ["bray-shaman"] },
      // Fury of Chaos: in place of Drunken
      {
        rule: "Furious Charge",
        optional: true,
        unitIds: ["warhoof", "centigor-herd"],
        replaces: ["drunken"],
      },
      {
        rule: "Impetuous",
        optional: true,
        unitIds: ["warhoof", "centigor-herd"],
        replaces: ["drunken"],
      },
      {
        rule: "Hatred (all enemies)",
        optional: true,
        unitIds: ["warhoof", "centigor-herd"],
      },
    ],
  },
  // ── Renegade Legacy Pack v1.5 compositions ──────────────────────────
  // loreRemaps: the v1.5 lores. Draft versions set their own loreRemaps in
  // supplements/index.js (SUPPLEMENT_VERSIONS).
  "de-renegade": {
    name: "Dark Elves Renegades",
    loreRemaps: { naggaroth: "naggaroth-v1.5" },
    rules: [],
  },
  "ok-renegade": {
    name: "Ogre Kingdoms Renegades",
    loreRemaps: { "great-maw": "great-maw-v1.5" },
    rules: [],
  },
  "sk-renegade": {
    name: "Skaven Renegades",
    loreRemaps: { "horned-rat": "horned-rat-v1.5" },
    rules: [],
  },
  // Factions covered by v1.5 only (no draft equivalent yet).
  // OWB composition IDs — verify against actual OWB exports.
  "vc-renegade": {
    name: "Vampire Counts Renegades",
    loreRemaps: { undeath: "undeath-v1.5" },
    rules: [],
  },
  "lm-renegade": {
    name: "Lizardmen Renegades",
    loreRemaps: { lustria: "lustria-v1.5" },
    rules: [],
  },
  "cd-renegade": {
    name: "Chaos Dwarfs Renegades",
    loreRemaps: { hashut: "hashut-v1.5" },
    rules: [],
  },
  "doc-renegade": {
    name: "Daemons of Chaos Renegades",
    loreRemaps: { daemons: "daemons-v1.5" },
    rules: [],
  },
  "the-chracian-warhost": {
    name: "The Chracian Warhost",
    deploymentCards: [
      {
        title: "Warriors of the Wilderness — Before Deployment",
        colour: "wh-green",
        description: "Place one additional wood on the battlefield.",
        items: [
          'Between 3" and 9" wide',
          "Cannot be placed within the opponent's deployment zone",
          'Cannot be placed within 6" of any special terrain features',
        ],
      },
    ],
    rules: [
      {
        rule: "Warriors of the Wilderness",
        unitIds: ["prince", "noble", "archmage", "mage"],
      },
      {
        rule: "Lion Cloak",
        optional: true,
        unitIds: ["elven-spearmen", "elven-archers"],
      },
      // Hidden Trails
      {
        rule: "Move Through Cover",
        optional: true,
        unitIds: ["elven-spearmen", "elven-archers"],
      },
    ],
  },
};

/**
 * Phase skips for armies that are immune to certain game mechanics.
 * Keyed by armySlug (json.army from OWB export).
 * @type {Record<string, { skipPhases: import("../types").SubPhaseId[] }>}
 */
export const ARMY_PHASE_CONFIG = {
  "vampire-counts": { skipPhases: ["rally"] },
  "tomb-kings-of-khemri": { skipPhases: ["rally"] },
};
