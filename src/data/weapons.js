/** @type {Record<string, import("../types").RangedWeapon>} */
export const RANGED_WEAPONS = {
  // ─── Bows ────────────────────────────────────────────────────────────
  longbow: {
    name: "Longbow",
    range: '30"',
    s: "3",
    ap: "—",
    rules: ["Armour Bane (1)", "Volley Fire"],
  },
  shortbow: {
    name: "Shortbow",
    range: '18"',
    s: "3",
    ap: "—",
    rules: ["Quick Shot", "Volley Fire"],
  },
  warbow: {
    name: "Warbow",
    range: '24"',
    s: "S",
    ap: "—",
    rules: ["Volley Fire"],
  },

  // ─── Black Powder ────────────────────────────────────────────────────
  handgun: {
    name: "Handgun",
    range: '24"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Ponderous"],
  },
  "repeater handgun": {
    name: "Repeater Handgun",
    range: '24"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Multiple Shots (3)", "Ponderous"],
  },
  pistol: {
    name: "Pistol",
    range: '12"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Quick Shot"],
  },
  "brace of pistols": {
    name: "Brace of Pistols",
    range: '12"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Multiple Shots (2)", "Quick Shot"],
  },
  "repeater pistol": {
    name: "Repeater Pistol",
    range: '12"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Multiple Shots (3)", "Quick Shot"],
  },

  // ─── Crossbows ───────────────────────────────────────────────────────
  "repeater crossbow": {
    name: "Repeater Crossbow",
    range: '24"',
    s: "3",
    ap: "—",
    rules: ["Armour Bane (1)", "Multiple Shots (2)"],
  },
  crossbow: {
    name: "Crossbow",
    range: '30"',
    s: "4",
    ap: "—",
    rules: ["Armour Bane (2)", "Ponderous"],
  },
  "repeater handbow": {
    name: "Repeater Handbow",
    range: '12"',
    s: "3",
    ap: "—",
    rules: ["Multiple Shots (2)", "Quick Shot"],
  },
  "brace of repeater handbows": {
    name: "Brace of Repeater Handbows",
    range: '12"',
    s: "3",
    ap: "—",
    rules: ["Multiple Shots (4)", "Quick Shot"],
  },

  // ─── Thrown ──────────────────────────────────────────────────────────
  javelin: {
    name: "Javelin",
    range: '12"',
    s: "S",
    ap: "—",
    rules: ["Move & Shoot", "Quick Shot"],
  },
  sling: {
    name: "Sling",
    range: '18"',
    s: "3",
    ap: "—",
    rules: ["Multiple Shots (2)"],
  },
  "throwing weapon": {
    name: "Throwing Weapons",
    range: '9"',
    s: "S",
    ap: "—",
    rules: ["Move & Shoot", "Multiple Shots (2)", "Quick Shot"],
  },
  "throwing axe": {
    name: "Throwing Axe",
    range: '9"',
    s: "S+1",
    ap: "—",
    rules: ["Quick Shot"],
  },

  // ─── War Machines ────────────────────────────────────────────────────
  "bolt thrower": {
    name: "Bolt Thrower",
    range: '48"',
    s: "—",
    ap: "—",
    rules: [],
  },
  cannon: {
    name: "Cannon",
    range: '48"',
    s: "—",
    ap: "—",
    rules: ["Multiple Wounds (D3)"],
    misfireTable: "black-powder",
    noBS: true,
    altProfiles: ["grapeshot"],
  },
  grapeshot: {
    name: "Grapeshot",
    range: '12"',
    s: "4",
    ap: "-1",
    rules: ["Cumbersome", "Move or Shoot", "Needs More Nails"],
    noBS: true,
  },
  "grand cannon": {
    name: "Grand Cannon",
    range: '48"',
    s: "10",
    ap: "-3",
    rules: [
      "Armour Bane (3)",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D3+1)",
      "Thunderous Impact",
    ],
    misfireTable: "black-powder",
    noBS: true,
  },
  mortar: {
    name: "Mortar",
    range: '12"-48"',
    s: "—",
    ap: "—",
    rules: [],
    noBS: true,
  },
  catapult: {
    name: "Catapult",
    range: '12"-60"',
    s: "—",
    ap: "—",
    rules: [],
    noBS: true,
  },
  "screaming skull catapult": {
    name: "Screaming Skull Catapult",
    range: '12"-60"',
    s: "4(8)",
    ap: "-1(-3)",
    rules: [
      'Bombardment (3" blast)',
      "Cumbersome",
      "Flaming Attacks",
      "Magical Attacks",
      "Move or Shoot",
      "Multiple Wounds (D3+1) on central model",
      "Screaming Skulls",
    ],
    noBS: true,
  },
  trebuchet: {
    name: "Trebuchet",
    range: '12"-60"',
    s: "—",
    ap: "—",
    rules: [],
    noBS: true,
  },
  bombard: {
    name: "Bombard",
    range: '48"',
    s: "8",
    ap: "-3",
    rules: [
      "Armour Bane (2)",
      "Cannon Fire",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D3+1)",
    ],
    misfireTable: "bombard",
    noBS: true,
    altProfiles: ["grapeshot"],
  },
  "warpfire blast": {
    name: "Warpfire Blast",
    range: '6"-24"',
    s: "4(8)",
    ap: "-1(-3)",
    rules: [
      'Bombardment (3" blast)',
      "Cumbersome",
      "Flaming Attacks",
      "Multiple Wounds (D3+1) on central model",
    ],
    noBS: true,
  },

  // ─── Ogre Kingdoms Ranged ─────────────────────────────────────────────
  "blood vulture": {
    name: "Blood Vulture",
    range: '36"',
    s: "4",
    ap: "-1",
    rules: ["Ignores Cover", "Move & Shoot", "Quick Shot"],
  },
  "brace of ogre pistols": {
    name: "Brace of Ogre Pistols",
    range: '24"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Multiple Shots (2)", "Quick Shot"],
  },
  "cannon of the sky-titans": {
    name: "Cannon of the Sky-Titans",
    range: '36"',
    s: "10",
    ap: "-3",
    rules: [
      "Armour Bane (2)",
      "Cannon Fire",
      "Cumbersome",
      "Multiple Wounds (D3+1)",
    ],
    misfireTable: "ironblaster",
    noBS: true,
    altProfiles: ["cannon of the sky-titans (scatter shot)"],
  },
  "cannon of the sky-titans (scatter shot)": {
    name: "Cannon of the Sky-Titans (Scatter Shot)",
    range: "Template",
    s: "4",
    ap: "-1",
    rules: ["Breath Weapon"],
    noBS: true,
  },
  chaintrap: {
    name: "Chaintrap",
    range: '12"',
    s: "S+1",
    ap: "—",
    rules: ["Killing Blow"],
  },
  "chill breath": {
    name: "Chill Breath",
    range: "Template",
    s: "2",
    ap: "-1",
    rules: ["Breath Weapon", "Multiple Wounds (D3)"],
  },
  "flaming breath": {
    name: "Flaming Breath",
    range: "Template",
    s: "4",
    ap: "-1",
    rules: ["Breath Weapon", "Flaming Attacks"],
  },
  "great throwing spear": {
    name: "Great Throwing Spear",
    range: '12"',
    s: "S+1",
    ap: "-1",
    rules: ["Move & Shoot", "Quick Shot"],
  },
  "harpoon launcher": {
    name: "Harpoon Launcher",
    range: '36"',
    s: "6",
    ap: "-2",
    rules: ["Multiple Wounds (D3)", "Ponderous"],
  },
  "leadbelcher gun": {
    name: "Leadbelcher Gun (Solid Shot)",
    range: '24"',
    s: "5",
    ap: "-2",
    rules: ["Armour Bane (1)", "Cumbersome", "Multiple Wounds (2)"],
    altProfiles: ["leadbelcher gun (scatter shot)"],
  },
  "leadbelcher gun (scatter shot)": {
    name: "Leadbelcher Gun (Scatter Shot)",
    range: '18"',
    s: "3",
    ap: "—",
    rules: ["Armour Bane (1)", "D3 hits"],
  },
  "ogre pistol": {
    name: "Ogre Pistol",
    range: '24"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Quick Shot"],
  },
  "scraplauncher catapult": {
    name: "Scraplauncher Catapult",
    range: '12"-48"',
    s: "3(4)",
    ap: "-(-2)",
    rules: [
      'Bombardment (5" blast)',
      "Cumbersome",
      "Multiple Wounds (2) on central model",
    ],
    noBS: true,
  },

  // ─── Faction-specific Ranged ─────────────────────────────────────────
  "petrifying gaze": {
    name: "Petrifying Gaze",
    range: '18"',
    s: "2",
    ap: "—",
    rules: [
      "Magical Attacks",
      "Multiple Wounds (D3). Wounds vs Initiative not Toughness. No armour saves.",
    ],
  },
  "ravager harpoon": {
    name: "Ravager Harpoon",
    range: '24"',
    s: "6",
    ap: "-3",
    rules: ["Cumbersome", "Multiple Wounds (D3)", "Ponderous"],
  },

  // ─── Breath Weapons ──────────────────────────────────────────────────
  "breath of desiccation": {
    name: "Breath of Desiccation",
    range: "Template",
    s: "3",
    ap: "-2",
    rules: ["Breath Weapon", "Magical Attacks", "Multiple Wounds (2)"],
  },
  "pestilential breath": {
    name: "Pestilential Breath",
    range: "Template",
    s: "2",
    ap: "-3",
    rules: ["Breath Weapon"],
  },
  "noxious breath": {
    name: "Noxious Breath",
    range: "Template",
    s: "4",
    ap: "—",
    rules: [
      "Breath Weapon",
      "No armour saves against its wounds (Ward and Regeneration saves as normal).",
      "Until your next Start of Turn, every model in a unit with one or more unsaved wounds from it has -1 Weapon Skill (minimum 1).",
    ],
  },
  // Lizardmen Salamander — fixed template, auto-hit (no BS roll)
  "fiery breath": {
    name: "Fiery Breath",
    range: "Template",
    s: "—",
    ap: "—",
    noBS: true,
    rules: ["Breath Weapon", "Flaming Attacks"],
  },
  // Dark Elves War Hydra — S equals remaining Wounds; {dark elves} annotation in OWB
  // export ensures this longer key takes priority over the plain "fiery breath" entry
  "fiery breath {dark elves}": {
    name: "Fiery Breath (Dark Elves)",
    range: "Template",
    s: "W",
    ap: "-1",
    noBS: true,
    // s "W": shown as "S = Wounds left"
    rules: [
      "Breath Weapon",
      "Flaming Attacks",
      "Strength equals the model's remaining Wounds.",
    ],
  },
  "dragon fire": {
    name: "Dragon Fire",
    range: "Template",
    s: "4",
    ap: "-1",
    rules: ["Breath Weapon", "Flaming Attacks"],
  },
  "soporific breath": {
    name: "Soporific Breath",
    range: "Template",
    s: "2",
    ap: "—",
    rules: [
      "Breath Weapon",
      "No armour saves against its wounds (Ward and Regeneration saves as normal).",
    ],
  },
  "dark fire of chaos": {
    name: "Dark Fire of Chaos",
    range: "Template",
    s: "4",
    ap: "-1",
    rules: ["Breath Weapon", "Flaming Attacks", "Magical Attacks"],
  },
  "briny breath": {
    name: "Briny Breath",
    range: "Template",
    s: "2",
    ap: "-2",
    rules: [
      "Breath Weapon",
      "An enemy unit with one or more unsaved wounds from it has -1 Initiative until your next Start of Turn.",
    ],
  },
  "swamp breath": {
    name: "Swamp Breath",
    range: "Template",
    s: "3",
    ap: "-2",
    rules: [
      "Breath Weapon",
      "A unit with one or more unsaved wounds from it takes a Panic test as if it had taken heavy casualties.",
    ],
  },

  // ─── High Elf Ranged ─────────────────────────────────────────────────
  "bow of avelorn": {
    name: "Bow of Avelorn",
    range: '30"',
    s: "S",
    ap: "—",
    rules: ["Armour Bane (1)", "Magical Attacks", "Volley Fire"],
  },
  "eagle-eye bolt thrower": {
    name: "Eagle-eye Bolt Thrower",
    range: '24"',
    s: "5",
    ap: "-3",
    rules: ["Cumbersome", "Multiple Wounds (D3)"],
  },

  // ─── Special Shooting Attacks ───────────────────────────────────────
  "wailing dirge": {
    name: "Wailing Dirge",
    range: '8"',
    s: "—",
    ap: "—",
    rules: [
      "Ld test at -2. Wounds = margin of failure. No armour/Regen saves. Can target units in combat.",
    ],
  },

  // ─── Tomb Kings Ranged Weapons ───────────────────────────────────────
  greatbow: {
    name: "Greatbow",
    range: '30"',
    s: "6",
    ap: "-1",
    rules: ["Armour Bane (2)", "Multiple Wounds (2)", "Volley Fire"],
  },

  // ─── Grand Cathay Ranged ─────────────────────────────────────────────
  "crane gun": {
    name: "Crane Gun",
    range: '36"',
    s: "6",
    ap: "-2",
    rules: ["Armour Bane (2)", "Cumbersome", "Move or Shoot"],
  },
  "dragon fire bombs": {
    name: "Dragon Fire Bombs",
    range: '9"',
    s: "3",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Flaming Attacks",
      "Move & Shoot",
      "Quick Shot. D3+1 hits on successful To Hit.",
    ],
  },
  "dragon fire pistol": {
    name: "Dragon Fire Pistol",
    range: '12"',
    s: "5",
    ap: "-1",
    rules: ["Flaming Attacks", "Multiple Shots (2)", "Quick Shot"],
  },
  "fire rain rocket": {
    name: "Fire Rain Rocket (Bastion Rockets)",
    range: '12"-48"',
    s: "4",
    ap: "-1",
    rules: [
      'Bombardment (3"). S5',
      "AP-3 at blast centre. Multiple Wounds (D6) at centre only.",
    ],
    misfireTable: "black-powder",
    noBS: true,
    altProfiles: ["fire rain rocket (rocket battery)"],
  },
  "fire rain rocket (rocket battery)": {
    name: "Fire Rain Rocket (Rocket Battery)",
    range: '12"-48"',
    s: "3",
    ap: "-1",
    rules: [
      'Bombardment (5")',
      "Flaming Attacks",
      "Wailing Spirits. S4",
      "AP-1 at blast centre.",
    ],
    misfireTable: "black-powder",
    noBS: true,
  },
  "gunpowder bombs": {
    name: "Gunpowder Bombs",
    range: '9"',
    s: "3",
    ap: "—",
    rules: [
      "Armour Bane (1)",
      "Move & Shoot",
      "Quick Shot. D3 hits on successful To Hit.",
    ],
  },
  "iron hail gun": {
    name: "Iron Hail Gun",
    range: '12"',
    s: "3",
    ap: "-1",
    rules: [
      "Move & Shoot",
      "Multiple Shots (D3). No penalties for long range",
      "Multiple Shots",
      "or Stand & Shoot.",
    ],
  },
  "sky lantern bombs": {
    name: "Sky Lantern Bombs",
    range: '6"',
    s: "5",
    ap: "-2",
    rules: [
      'Once per game. During Remaining Moves sub-phase. Roll D6: 1=lose 1W; 2=enemy loses 1W; 3-4=5" template scatters D6"; 5-6=two 3" templates scatter D6" each.',
    ],
    noBS: true,
  },
  "sky lantern crane gun": {
    name: "Sky Lantern Crane Gun",
    range: '36"',
    s: "6",
    ap: "-2",
    rules: ["Armour Bane (2)", "Cumbersome"],
  },

  // ─── Empire Ranged ───────────────────────────────────────────────────
  "grenade launching blunderbuss": {
    name: "Grenade Launching Blunderbuss",
    range: '24"',
    s: "4",
    ap: "-2",
    rules: ["Cumbersome", "Ponderous. D3+1 hits on successful To Hit."],
  },
  "helblaster volley gun": {
    name: "Helblaster Volley Gun",
    range: '24"',
    s: "5",
    ap: "-1",
    rules: ["Armour Bane (2)", "Cumbersome", "Helblaster", "Move or Shoot"],
    misfireTable: "black-powder",
    noBS: true,
  },
  "hochland long rifle": {
    name: "Hochland Long Rifle",
    range: '36"',
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Cumbersome",
      "Ponderous. Can target a specific model within the target unit.",
    ],
  },
  "light cannon": {
    name: "Light Cannon",
    range: '18"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (2). D3 hits on successful To Hit."],
  },
  "long rifle": {
    name: "Long Rifle",
    range: '36"',
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Cumbersome. Can target a specific model within the target unit.",
    ],
  },
  "pigeon bombs": {
    name: "Pigeon Bombs",
    range: '24"',
    s: "—",
    ap: "—",
    rules: [
      'Roll D6: 1=Bird Brain (3" blast on firer',
      "S4",
      "AP-1); 2-3=Fly Away Home (no effect); 4-5=Dud (single hit on target",
      "S5",
      'AP-2); 6=Perfect Delivery (3" blast on target',
      "S4",
      "AP-1).",
    ],
    noBS: true,
  },
  "repeating rifle": {
    name: "Repeating Rifle",
    range: '24"',
    s: "4",
    ap: "-1",
    rules: ["Armour Bane (1)", "Multiple Shots (3)"],
  },
  "steam cannon": {
    name: "Steam Cannon",
    range: '24"',
    s: "8",
    ap: "-2",
    rules: [
      "Armour Bane (2)",
      "Cannon Fire",
      "Cumbersome",
      "Multiple Wounds (D3). Front arc only. Misfire: lose 1W.",
    ],
    noBS: true,
  },
  "steam gun": {
    name: "Steam Gun (Empire)",
    range: "Template",
    s: "2",
    ap: "—",
    rules: [
      "Breath Weapon",
      "No armour saves against its wounds (Ward and Regeneration saves as normal).",
    ],
  },

  // ── From tow.whfb.app weapon profiles (snapshot 2026-11-27) ──
  "acidic vomit": {
    name: "Acidic Vomit",
    s: "3",
    ap: "-1",
    rules: ["Breath Weapon"],
    range: "Template",
    noBS: true,
  },
  "asrai longbow": {
    name: "Asrai Longbow",
    s: "S",
    ap: "\u2014",
    rules: ["Armour Bane (1)", "Volley Fire"],
    range: '32"',
  },
  "baleful torrent": {
    name: "Baleful Torrent",
    s: "5",
    ap: "-1",
    rules: [
      "Column of Fire",
      "Cumbersome",
      "This weapon shoots like a fire thrower, using the Column of Fire special rule. If a 'Misfire' is rolled on the Artillery dice, this model loses a single Wound (instead of rolling on a Misfire table).",
    ],
    range: '12"',
  },
  "billowing death": {
    name: "Billowing Death",
    s: "2",
    ap: "\u2014",
    rules: [
      "Breath Weapon",
      "Magical Attacks",
      "When making a roll To Wound for this weapon, a roll of a natural 6 is always a success, even if the target's Toughness is so high that the weapon would not normally be able to wound it. In addition, no armour save is permitted against wounds caused by this weapon (Ward and Regeneration saves can be attempted as normal).",
    ],
    range: "Template",
    noBS: true,
  },
  "blackbriar javelin": {
    name: "Blackbriar Javelin",
    s: "S",
    ap: "-1",
    rules: ["Move & Shoot", "Quick Shot"],
    range: '12"',
  },
  "blasting charges": {
    name: "Blasting Charges",
    s: "3",
    ap: "-1",
    rules: ["Armour Bane (1)", "Flaming Attacks", "Quick Shot"],
    range: '6"',
  },
  blowpipe: {
    name: "Blowpipe",
    s: "3",
    ap: "\u2014",
    rules: ["Multiple Shots (2)", "Poisoned Attacks"],
    range: '12"',
  },
  blunderbuss: {
    name: "Blunderbuss",
    s: "3",
    ap: "-1",
    rules: [
      "Multiple Shots (D3)",
      "Volley Fire",
      "A model armed with a blunderbuss suffers no negative modifiers for firing at long range, for using the Multiple Shots (D3) special rule, or whilst making a Stand & Shoot charge reaction.",
    ],
    range: '12"',
  },
  "brace of drakefire pistols": {
    name: "Brace of Drakefire Pistols",
    s: "5",
    ap: "-1",
    rules: [
      "Armour Bane (2)",
      "Dwarf Crafted",
      "Flaming Attacks",
      "Multiple Shots (2)",
      "Quick Shot",
      "A brace of drakefire pistols has two profiles, representing how the weapons are used in combat.",
    ],
    range: '12"',
  },
  "brimstone gun": {
    name: "Brimstone Gun",
    s: "5",
    ap: "-2",
    rules: [
      "Dwarf Crafted",
      "Flaming Attacks",
      "Multiple Shots (D3+1)",
      "Quick Shot",
    ],
    range: '18"',
  },
  "cannon of khorne": {
    name: "Cannon of Khorne (Solid Shot)",
    s: "8",
    ap: "-2",
    rules: [
      "Armour Bane (2)",
      "Cannon Fire",
      "Cumbersome",
      "Multiple Wounds (D3)",
      "A Cannon of Khorne has two profiles, representing its two modes of firing. When firing solid shot, this weapon shoots like a cannon, using the Cannon Fire special rule. If a 'Misfire' is rolled on the Artillery dice during step 2, this model loses a single Wound (instead of rolling on a Misfire table).",
    ],
    range: '36"',
    altProfiles: ["cannon of khorne (scatter shot)"],
  },
  "cannon of khorne (scatter shot)": {
    name: "Cannon of Khorne (Scatter Shot)",
    s: "4",
    ap: "-1",
    rules: [
      "Breath Weapon",
      "A Cannon of Khorne has two profiles, representing its two modes of firing. When firing solid shot, this weapon shoots like a cannon, using the Cannon Fire special rule. If a 'Misfire' is rolled on the Artillery dice during step 2, this model loses a single Wound (instead of rolling on a Misfire table).",
    ],
    range: "Template",
    noBS: true,
  },
  "cinderblast bombs": {
    name: "Cinderblast Bombs",
    s: "5",
    ap: "-1",
    rules: [
      "Flaming Attacks",
      "Quick Shot",
      "A unit hit by a cinderblast bomb suffers D6+1 hits (rather than the usual one).",
    ],
    range: '8"',
  },
  clattergun: {
    name: "Clattergun",
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Dwarf Crafted",
      "Move & Shoot",
      "Multiple Shots (D6)",
      "Quick Shot",
    ],
    range: '24"',
  },
  "death's heads": {
    name: "Death's Heads",
    s: "S+1",
    ap: "-1",
    rules: ["Move & Shoot", "Multiple Wounds (D3)"],
    range: '12"',
  },
  "demolition rockets": {
    name: "Demolition Rockets",
    s: "3(6)",
    ap: "-(-3)",
    rules: [
      "Armour Bane (1)",
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D6)",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Black Powder Misfire table. The Multiple Wounds (D6) special rule applies only to a single model whose base lies underneath the central hole of the blast template.',
    ],
    range: '12"-48"',
    noBS: true,
  },
  doomfire: {
    name: "Doomfire",
    s: "5(10)",
    ap: "-2(-5)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D3)",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Hellcannon Misfire table. Any unit that suffers one or more unsaved wounds from this weapon must make a Panic test as if it had taken heavy casualties.',
    ],
    range: '12"-60"',
    noBS: true,
  },
  drakegun: {
    name: "Drakegun",
    s: "5",
    ap: "-1",
    rules: [
      "Armour Bane (2)",
      "Dwarf Crafted",
      "Flaming Attacks",
      "Quick Shot",
    ],
    range: '18"',
  },
  "dreadquake mortar": {
    name: "Dreadquake Mortar",
    s: "3(6)",
    ap: "-(-3)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D6)",
      "Quake",
      "Slow Reload",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 5" blast template and the Black Powder Misfire table. The Multiple Wounds (D6) special rule applies only to a single model whose base lies underneath the central hole of the blast template.',
    ],
    range: '12"-72"',
    noBS: true,
  },
  "field trebuchet": {
    name: "Field Trebuchet",
    s: "5(10)",
    ap: "-1(-4)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Immovable Object",
      "Move or Shoot",
      "Multiple Wounds (D3+1)",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Stone Thrower Misfire table. The Multiple Wounds (D3+1) special rule applies only to a single model whose base lies underneath the central hole of the blast template.',
    ],
    range: '12"-72"',
    noBS: true,
  },
  "bastion rockets": {
    name: "Bastion Rockets",
    s: "4(5)",
    ap: "-1(-3)",
    rules: [
      "Armour Bane (1)",
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "Multiple Wounds (D6)",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Black Powder Misfire table. The Multiple Wounds (D6) special rule applies only to a single model whose base lies underneath the central hole of the blast template.',
    ],
    range: '12"-48"',
    noBS: true,
  },
  "rocket battery": {
    name: "Rocket Battery",
    s: "3(4)",
    ap: "-1(-1)",
    rules: [
      "Armour Bane (1)",
      "Bombardment",
      "Cumbersome",
      "Flaming Attacks",
      "Move or Shoot",
      "Wailing Spirits",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Black Powder Misfire table. The Multiple Wounds (D6) special rule applies only to a single model whose base lies underneath the central hole of the blast template.',
    ],
    range: '12"-48"',
    noBS: true,
  },
  fireglaive: {
    name: "Fireglaive",
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "A Fireglaive has two profiles, representing its duality of purpose as both a ranged and combat weapon.",
    ],
    range: '18"',
  },
  "fireleech bolas": {
    name: "Fireleech Bolas",
    s: "S+1",
    ap: "\u2014",
    rules: ["Flaming Attacks", "Move & Shoot", "Quick Shot"],
    range: '6"',
  },
  "flames of tzeentch": {
    name: "Flames of Tzeentch",
    s: "3",
    ap: "\u2014",
    rules: ["Flaming Attacks", "Multiple Shots (2)", "Quick Shot"],
    range: '18"',
  },
  "fumes of contagion": {
    name: "Fumes of Contagion",
    s: "2",
    ap: "\u2014",
    rules: [
      "Breath Weapon",
      "Magical Attacks",
      "No armour save is permitted against wounds caused by this weapon (Ward and Regeneration saves can be attempted as normal).",
    ],
    range: "Template",
    noBS: true,
  },
  "giant blowpipes": {
    name: "Giant Blowpipes",
    s: "3",
    ap: "\u2014",
    rules: ["Cumbersome", "Multiple Shots (2D6)", "Poisoned Attacks"],
    range: '18"',
  },
  "giant bow": {
    name: "Giant Bow",
    s: "5",
    ap: "-2",
    rules: ["Multiple Wounds (D3)", "Poisoned Attacks"],
    range: '36"',
  },
  "goblin-hewer": {
    name: "Goblin-Hewer",
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Cumbersome",
      "Move or Shoot",
      "Whirling Doom",
      "This weapon uses the Stone Thrower Misfire table.",
    ],
    range: '36"',
  },
  "great throwing spears": {
    name: "Great Throwing Spears",
    s: "S+1",
    ap: "-1",
    rules: ["Move & Shoot", "Quick Shot"],
    range: '12"',
  },
  "hailshot blunderbuss": {
    name: "Hailshot Blunderbuss",
    s: "3",
    ap: "-1",
    rules: [
      "Multiple Shots (D3)",
      "Volley Fire",
      "A model armed with a Hailshot blunderbuss suffers no negative modifiers for firing at long range, for using the Multiple Shots (D3) special rule, or whilst making a Stand & Shoot charge reaction. In addition, if 20 or more models belonging to the same unit shoot at the same target with Hailshot blunderbusses, they may re-roll any rolls of a natural 1 when rolling To Wound.",
    ],
    range: '12"',
  },
  "harvester cannon": {
    name: "Harvester Cannon",
    s: "4",
    ap: "-1",
    rules: [
      "Cumbersome",
      "Needs More Nails",
      "This weapon shoots like a cannon firing grapeshot, using the Needs More Nails special rule. If a 'Misfire' is rolled on the Artillery dice, this model loses a single Wound (instead of rolling on a Misfire table).",
    ],
    range: '12"',
  },
  "helstorm rocket battery": {
    name: "Helstorm Rocket Battery",
    s: "4",
    ap: "-2",
    rules: [
      "Cumbersome",
      "Helstorm",
      "Move or Shoot",
      'This weapon uses a number of 3" blast templates and the Black Powder Misfire table.',
    ],
    range: '12"-48"',
  },
  "hurl attack": {
    name: "Hurl Attack",
    s: "4(8)",
    ap: "-1(-3)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Multiple Wounds (D3+1)",
      "This weapon shoots like a stone thrower, using the 'Bombardment special rule and a 3\" blast template. If a 'Misfire' is rolled on the Artillery dice, this model loses a single Wound (instead of rolling on a Misfire table). The Multiple Wounds (D3+1) special rule applies only to a single model whose base lies underneath the central hole of the blast template.",
    ],
    range: '12"-36"',
    noBS: true,
  },
  "infernal incendiaries": {
    name: "Infernal Incendiaries",
    s: "3(3)",
    ap: "-(-)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Flaming Attacks",
      "Move or Shoot",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 5" blast template and the Black Powder Misfire table. Any unit that suffers one or more unsaved wounds from this weapon must make a Panic test as if it had taken heavy casualties.',
    ],
    range: '12"-48"',
    noBS: true,
  },
  "naptha bombs": {
    name: "Naptha Bombs",
    s: "3",
    ap: "\u2014",
    rules: [
      "Flaming Attacks",
      "Ponderous",
      "Quick Shot",
      "If the roll To Hit is successful, a naptha bomb causes D3+1 hits to the target enemy unit, rather than the usual one.",
    ],
    range: '6"',
  },
  "plagueclaw catapult": {
    name: "Plagueclaw Catapult",
    s: "2(4)",
    ap: "-3",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "This weapon shoots like a stone thrower, using the Bombardment special rule, a 5\" blast template and the Stone Thrower Misfire table. When making a roll To Wound for this weapon, a roll of a natural 6 is always a success, even if the target's Toughness is so high that the weapon would not normally be able to wound it.",
    ],
    range: '12"-72"',
    noBS: true,
  },
  "poisoned wind globes": {
    name: "Poisoned Wind Globes",
    s: "2",
    ap: "\u2014",
    rules: [
      "Move & Shoot",
      "Poisoned Wind",
      "Quick Shot",
      "If the roll To Hit is successful, a Poisoned Wind globe causes D3 hits to the target enemy unit, rather than the usual one. However, if a natural 1 is rolled when making a roll To Hit with this weapon, immediately roll another D6. On a roll of 1, D3 hits are caused on the shooting unit.",
    ],
    range: '9"',
  },
  "poisoned wind mortar": {
    name: "Poisoned Wind Mortar",
    s: "2(4)",
    ap: "\u2014",
    rules: [
      "Bombardment",
      "Cumbersome",
      "Move or Shoot",
      "Poisoned Wind",
      'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template and the Black Powder Misfire table.',
    ],
    range: '6"-24"',
    noBS: true,
  },
  "ratling gun": {
    name: "Ratling Gun",
    s: "4",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Multi-Barrelled",
      "Quick Shot",
      "This weapon shoots like an organ gun, using the Multi-Barrelled special rule and the Black Powder Misfire table.",
    ],
    range: '18"',
  },
  "razor barbs": {
    name: "Razor Barbs",
    s: "4",
    ap: "-1",
    rules: ["Move & Shoot", "Multiple Shots (D3)", "Quick Shot"],
    range: '18"',
  },
  "rivet gun": {
    name: "Rivet Gun",
    s: "3",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "If the roll To Hit is successful, this weapon causes D3 hits to the target enemy unit, rather than the usual one hit.",
    ],
    range: '10"',
  },
  "slythey tongue": {
    name: "Slythey Tongue",
    s: "5",
    ap: "-1",
    rules: ["Move & Shoot", "Quick Shot"],
    range: '12"',
  },
  "sorcerous exhalation": {
    name: "Sorcerous Exhalation",
    s: "4",
    ap: "-2",
    rules: ["Breath Weapon", "Magical Attacks"],
    range: "Template",
    noBS: true,
  },
  "spidersilk lobber": {
    name: "Spidersilk Lobber",
    s: "2(4)",
    ap: "-(-1)",
    rules: [
      "Bombardment",
      "Cumbersome",
      "This weapon shoots like a stone thrower, using the Bombardment special rule and a 5\" blast template. If a 'Misfire' is rolled on the Artillery dice, this model loses a single Wound (instead of rolling on a Misfire table).",
    ],
    range: '12"-48"',
    noBS: true,
  },
  "steam cannonade": {
    name: "Steam Cannonade",
    s: "5",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Cannonade",
      "Cumbersome",
      "When shooting with a steam cannonade, follow the normal Shooting phase sequence. This weapon does not have a 360\u00b0 line of sight, it can only shoot into the Iron Daemon's front arc.",
    ],
    range: '18"',
  },
  "root eruption": {
    name: "Root Eruption",
    range: '24"',
    s: "3(6)",
    ap: "-1",
    rules: [
      "Bombardment (blast: see Root Eruption)",
      "Move & Shoot",
      "Multiple Wounds (D3+1) on central model",
    ],
    noBS: true,
  },
  strangleroots: {
    name: "Strangleroots",
    s: "S",
    ap: "-1",
    rules: ["Multiple Shots (D6+1)"],
    range: '12"',
  },
  "trollhammer torpedo": {
    name: "Trollhammer Torpedo",
    s: "5",
    ap: "-3",
    rules: ["Cumbersome", "Flaming Attacks", "Multiple Wounds (D3)"],
    range: '24"',
  },
  "tzeentchian wand": {
    name: "Tzeentchian Wand",
    s: "4",
    ap: "-1",
    rules: ["Flaming Attacks", "Multiple Shots (D3+1)", "Quick Shot"],
    range: '18"',
  },
  "venom spray": {
    name: "Venom Spray",
    s: "3",
    ap: "-1",
    rules: [
      "Breath Weapon",
      "When a model using this weapon makes a roll To Wound, a roll of 5+ is always a success, regardless of the target's Toughness.",
    ],
    range: "Template",
    noBS: true,
  },
  "warp gaze": {
    name: "Warp Gaze",
    s: "6",
    ap: "-3",
    rules: ["Cumbersome", "Multiple Wounds (2)", "Through & Through"],
    range: '48"',
  },
  "warp lightning cannon": {
    name: "Warp Lightning Cannon",
    s: "*",
    ap: "-3",
    rules: [
      "Cumbersome",
      "Lightning Strike",
      "Move or Shoot",
      "This weapon does not use its crew's Ballistic Skill. Instead, it shoots using the Lightning Strike special rule. This weapon uses the Warp Lightning Misfire table.",
    ],
    range: '8D6"',
  },
  "warpfire thrower": {
    name: "Warpfire Thrower",
    s: "4",
    ap: "-1",
    rules: [
      "Column of Fire",
      "Cumbersome",
      "Flaming Attacks",
      "This weapon shoots like a fire thrower, using the Column of Fire special rule and the Black Powder Misfire table. Any unit that suffers one or more unsaved wounds from this weapon must make a Panic test as if it had taken heavy casualties.",
    ],
    range: '6"',
  },
  warpflame: {
    name: "Warpflame",
    s: "4",
    ap: "-1",
    rules: [
      "Flaming Attacks",
      "Move & Shoot",
      "Multiple Shots (D3)",
      "Quick Shot",
    ],
    range: '18"',
  },
  "warplock jezzail": {
    name: "Warplock Jezzail",
    s: "6",
    ap: "-3",
    rules: [
      "Cumbersome",
      "Magical Attacks",
      "Move or Shoot",
      "If the wielder of a warplock jezzail rolls a natural 1 when making a roll To Hit when shooting this weapon, immediately roll another D6. On a roll of 1, the wielder is removed from play as a casualty.",
    ],
    range: '36"',
  },
  "warplock musket": {
    name: "Warplock Musket",
    s: "5",
    ap: "-2",
    rules: [
      "Magical Attacks",
      "Ponderous",
      "If the wielder of a warplock musket rolls a natural 1 when making a roll To Hit when shooting this weapon, immediately roll another D6. On a roll of 1, the wielder loses a single Wound.",
    ],
    range: '24"',
  },
  "warplock pistol": {
    name: "Warplock Pistol",
    s: "4",
    ap: "-2",
    rules: [
      "Magical Attacks",
      "Quick Shot",
      "If the wielder of a warplock pistol rolls a natural 1 when making a roll To Hit when shooting this weapon, immediately roll another D6. On a roll of 1, the wielder loses a single Wound.",
    ],
    range: '12"',
  },
  "thornspitter stave": {
    name: "Thornspitter Stave",
    s: "4",
    ap: "\u2014",
    rules: ["Armour Bane (1)", "Magical Attacks", "Ponderous"],
    range: '24"',
  },
  "barrow-dirt": {
    name: "Barrow-dirt",
    s: "3",
    ap: "-3",
    rules: ["Breath Weapon", "Magical Attacks", "Multiple Wounds (2)"],
    range: "Template",
    noBS: true,
  },
  "stream of contagion": {
    name: "Stream of Contagion",
    s: "3",
    ap: "-2",
    rules: ["Breath Weapon", "Magical Attacks"],
    range: "Template",
    noBS: true,
  },
  "the briar-bow": {
    name: "The Briar-bow",
    s: "3",
    ap: "-1",
    rules: ["Magical Attacks"],
    range: '30"',
  },
  "hunter's scorn": {
    name: "Hunter's Scorn",
    s: "5",
    ap: "-1",
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Shots (2)"],
    range: '30"',
  },
};

/** @type {Record<string, import("../types").CombatWeapon>} */
export const COMBAT_WEAPONS = {
  // ─── Core Combat Weapons ─────────────────────────────────────────────
  "hand weapon": {
    name: "Hand Weapon",
    s: "S",
    ap: "—",
    rules: [],
  },
  "great weapon": {
    name: "Great Weapon",
    s: "S+2",
    ap: "-2",
    rules: ["Armour Bane (1)", "Requires Two Hands", "Strike Last"],
  },
  halberd: {
    name: "Halberd",
    s: "S+1",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Requires Two Hands. AP -2 vs enemies it charged this turn.",
    ],
  },
  flail: {
    name: "Flail",
    s: "S+2",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "Requires Two Hands. S and Armour Bane only vs charged enemies.",
    ],
  },
  "morning star": {
    name: "Morning Star",
    s: "S+1",
    ap: "-1",
    rules: ["Armour Bane (1). S and Armour Bane only vs charged enemies."],
  },
  lance: {
    name: "Lance",
    s: "S+2",
    ap: "-2",
    rules: ["Armour Bane (1). Charge turn only."],
  },
  "cavalry spear": {
    name: "Cavalry Spear",
    s: "S+1",
    ap: "-1",
    rules: ["Fight In Extra Rank. Charge turn only."],
  },
  "thrusting spear": {
    name: "Thrusting Spear",
    s: "S",
    ap: "—",
    rules: [
      "Fight In Extra Rank. Infantry only. +1 Initiative when charged in front arc.",
    ],
  },
  "throwing spear": {
    name: "Throwing Spear",
    s: "S",
    ap: "—",
    rules: [
      "Fight In Extra Rank. Charge turn only",
      "use hand weapon otherwise.",
    ],
  },
  whip: {
    name: "Whip",
    s: "S",
    ap: "—",
    rules: ["Fight In Extra Rank", "Strike First"],
  },
  "additional hand weapon": {
    name: "Additional Hand Weapon",
    s: "S",
    ap: "—",
    rules: ["Extra Attacks (+1)", "Requires Two Hands"],
    attacks: "+1",
  },
  "two hand weapons": {
    name: "Additional Hand Weapon",
    s: "S",
    ap: "—",
    rules: ["Extra Attacks (+1)", "Requires Two Hands"],
    attacks: "+1",
  },

  // ─── Dark Elf Weapons ────────────────────────────────────────────────
  "dread halberd": {
    name: "Dread Halberd",
    s: "S+1",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Fight In Extra Rank",
      "Requires Two Hands. No supporting attacks on charge turn.",
    ],
  },
  "har ganeth greatsword": {
    name: "Har Ganeth Greatsword",
    s: "S+2",
    ap: "-1",
    rules: ["Cleaving Blow", "Requires Two Hands"],
  },
  "lash & buckler": {
    name: "Lash & Buckler",
    s: "S",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Fight In Extra Rank",
      "Requires Two Hands. +1 armour value.",
    ],
  },
  "lash and buckler": {
    name: "Lash & Buckler",
    s: "S",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Fight In Extra Rank",
      "Requires Two Hands. +1 armour value.",
    ],
  },

  // ─── Vampire Counts Weapons ──────────────────────────────────────────
  "filth-encrusted claws": {
    name: "Filth-encrusted Claws",
    s: "S",
    ap: "-1",
    rules: ["Poisoned Attacks"],
  },
  "filth-encrusted talons": {
    name: "Filth-encrusted Talons",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)", "Poisoned Attacks"],
  },
  "poisonous tail": {
    name: "Poisonous Tail",
    s: "S",
    ap: "—",
    rules: [
      "Poisoned Attacks",
      "Strike First. One attack per turn with this weapon.",
    ],
  },
  "rancid maw": {
    name: "Rancid Maw",
    s: "S",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "Multiple Wounds (2). One attack per turn with this weapon.",
    ],
  },
  "spectral scythe": {
    name: "Spectral Scythe",
    s: "S",
    ap: "—",
    rules: [
      "Magical Attacks",
      "Multiple Wounds (D3). No armour saves (Ward and Regeneration allowed).",
    ],
  },
  "wicked claws": { name: "Wicked Claws", s: "S", ap: "-2", rules: [] },
  "cavernous maw": {
    name: "Cavernous Maw",
    s: "S",
    ap: "-2",
    rules: ["Armour Bane (1)", "Killing Blow"],
    reservedAttacks: 1,
  },
  // Writhing Tentacles: DE variant (S, AP-2, Poisoned Attacks)
  "writhing tentacles": {
    name: "Writhing Tentacles",
    s: "S",
    ap: "-2",
    rules: ["Poisoned Attacks"],
  },
  "writhing tentacles {dark elves}": {
    name: "Writhing Tentacles",
    s: "S",
    ap: "-2",
    rules: ["Poisoned Attacks"],
  },

  "serrated maws": {
    name: "Serrated Maws",
    s: "S",
    ap: "—",
    // a War Hydra: one attack per Wound it has left (its 2 are claws)
    attacksFrom: "wounds",
    rules: [
      "Armour Bane (1)",
      "Multiple Wounds (2)",
      "Attacks = remaining Wounds",
    ],
  },

  // ─── Mount Weapons ───────────────────────────────────────────────────
  "serrated maw": {
    name: "Serrated Maw",
    s: "S",
    ap: "—",
    rules: ["Armour Bane (2)", "Multiple Wounds (2)"],
    reservedAttacks: 1,
  },
  "mighty antlers": {
    name: "Mighty Antlers",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)"],
  },
  "lashing talons": {
    name: "Lashing Talons",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)"],
  },
  "slashing talons": {
    name: "Slashing Talons",
    s: "S",
    ap: "—",
    rules: ["Multiple Wounds (D3) vs Monsters."],
  },
  "great horns": {
    name: "Great Horns",
    s: "S",
    ap: "-3",
    rules: [],
  },
  "serpentine tail": {
    name: "Serpentine Tail",
    s: "S+2",
    ap: "-2",
    rules: ["Strike Last. Must make one attack per turn with this weapon."],
    // one of the Merwyrm's attacks each turn; the rest are its talons
    reservedAttacks: 1,
  },

  // ─── Ogre Kingdoms Combat ─────────────────────────────────────────────
  "brace of ogre pistols (combat)": {
    name: "Brace of Ogre Pistols",
    s: "S",
    ap: "—",
    rules: ["Extra Attacks (+1)", "Requires Two Hands"],
  },
  "distensible jaw": {
    name: "Distensible Jaw",
    s: "S",
    ap: "—",
    rules: ["Killing Blow. Must make one attack per turn with this weapon."],
  },
  "giant's club": {
    name: "Giant's Club",
    s: "*",
    ap: "*",
    rules: ["See Giant Attacks table."],
  },
  "great tusks": {
    name: "Great Tusks",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (2)"],
  },
  "grimfrost weapon": {
    name: "Grimfrost Weapon",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)", "Magical Attacks"],
  },
  "horns of stone": { name: "Horns of Stone", s: "S", ap: "-2", rules: [] },
  ironfist: {
    name: "Ironfist",
    s: "S",
    ap: "—",
    rules: ["Extra Attacks (+1)", "Requires Two Hands. +1 armour value."],
  },
  "monstrous tusks": {
    name: "Monstrous Tusks",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)"],
  },

  // ─── High Elf Weapons ────────────────────────────────────────────────
  "ceremonial halberd": {
    name: "Ceremonial Halberd",
    s: "S+1",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Fight In Extra Rank",
      "Magical Attacks",
      "Requires Two Hands. No supporting attacks on charge turn.",
    ],
  },
  "chracian great blade": {
    name: "Chracian Great Blade",
    s: "S+2",
    ap: "-3",
    rules: ["Requires Two Hands", "Strike Last"],
  },
  "handmaiden's spear": {
    name: "Handmaiden's Spear",
    s: "S",
    ap: "-1",
    rules: ["+1 Initiative when charged in front arc."],
  },
  "sword of hoeth": {
    name: "Sword of Hoeth",
    s: "S+2",
    ap: "-2",
    rules: ["Magical Attacks", "Requires Two Hands"],
  },

  // ─── Tomb Kings Combat Weapons ───────────────────────────────────────
  "ritual blade": {
    name: "Ritual Blade",
    s: "S+2",
    ap: "-3",
    rules: ["Requires Two Hands", "Strike Last"],
  },
  "swarming mass": {
    name: "Swarming Mass",
    range: "Template",
    s: "2",
    ap: "—",
    rules: ["Breath Weapon. Wounds on 4+ regardless of Toughness."],
  },
  "writhing tail": {
    name: "Writhing Tail",
    s: "S",
    ap: "-1",
    rules: ["Extra Attacks (+D3)"],
  },
  "envenomed sting": {
    name: "Envenomed Sting",
    s: "S",
    ap: "—",
    rules: ["Poisoned Attacks", "Strike First"],
    reservedAttacks: 1,
  },
  "fiery roar": {
    name: "Fiery Roar",
    range: "Template",
    s: "4",
    ap: "-1",
    rules: ["Breath Weapon", "Flaming Attacks"],
  },
  "decapitating claws": {
    name: "Decapitating Claws",
    s: "S",
    ap: "-2",
    rules: ["Killing Blow", "Monster Slayer"],
  },
  "paired great khopeshes": {
    name: "Paired Great Khopeshes",
    s: "S",
    ap: "-2",
    rules: ["Killing Blow", "Requires Two Hands"],
  },
  "cleaving blades": {
    name: "Cleaving Blades",
    s: "S",
    ap: "-1",
    rules: ["Killing Blow"],
  },
  "decapitating strike": {
    name: "Decapitating Strike",
    s: "S+5",
    ap: "-4",
    rules: ["Killing Blow", "Monster Slayer", "Strike Last"],
  },

  // ─── Grand Cathay Combat ─────────────────────────────────────────────
  "cathayan lance": {
    name: "Cathayan Lance",
    s: "S+1",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Fight In Extra Rank. S+1 and AP-1 on charge turn only. Cavalry",
      "monster",
      "and chariot models only.",
    ],
  },
  "celestial blade": {
    name: "Celestial Blade",
    s: "S+1",
    ap: "-1",
    rules: ["Strike First"],
  },
  "crown of horns": {
    name: "Crown of Horns",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)"],
  },
  "great blade": {
    name: "Great Blade",
    s: "S / S+1",
    ap: "-2 / -4",
    rules: [
      "Choose at start of each combat round. Scything Blow (S",
      "AP-2): Armour Bane (1)",
      "Extra Attacks (+2D3)",
      "Strike Last. Deadly Strike (S+1",
      "AP-4): Killing Blow",
      "Monster Slayer",
      "Multiple Wounds (D3).",
    ],
  },
  "iron talons": {
    name: "Iron Talons",
    s: "S",
    ap: "-1",
    rules: ["Strike First"],
  },
  "long spear": {
    name: "Long Spear",
    s: "S",
    ap: "—",
    rules: [
      "Fight In Extra Rank",
      "Strike First (vs charging enemies only). Infantry only; cannot use on a turn the model charged.",
    ],
  },
  "troll vomit": {
    name: "Troll Vomit",
    s: "3",
    ap: "-2",
    // one extra attack each turn, on top of the Troll's own, which hits
    // automatically
    bonusAttacks: 1,
    autoHit: true,
    rules: [
      "One bonus attack per turn. Hits automatically. Must be made last",
      "after all other attacks including Stomp Attacks.",
    ],
  },

  // ─── Empire Combat ───────────────────────────────────────────────────
  "ball & chain": {
    name: "Ball & Chain",
    s: "S+3",
    ap: "-2",
    rules: ["Armour Bane (1)", "Requires Two Hands", "Strike Last"],
  },
  "hooked halberd": {
    name: "Hooked Halberd",
    s: "S+1",
    ap: "-2",
    rules: ["Armour Bane (2)", "Requires Two Hands"],
  },
  "man-catcher": {
    name: "Man-Catcher",
    s: "S",
    ap: "-1",
    rules: ["Killing Blow", "Requires Two Hands"],
  },
  "wolf hammer": {
    name: "Wolf Hammer",
    s: "S+1",
    ap: "-2",
    rules: [
      'Requires Two Hands. +2 Strength modifier (instead of +1) on turns the wielder charged 3" or more.',
    ],
  },

  // ── From tow.whfb.app weapon profiles (snapshot 2026-11-27) ──
  "asrai spear": {
    name: "Asrai Spear",
    s: "S",
    ap: "-1",
    rules: [
      "Fight in Extra Rank",
      "A model wielding an Asrai spear cannot make a supporting attack during a turn in which it charged. During a turn in which it was charged in its front arc, a model wielding an Asrai spear gains a +1 modifier to its Initiative against the charging unit(s).",
    ],
  },
  bilesword: {
    name: "Bilesword",
    s: "S",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "Strike Last",
      "Regeneration saves are not permitted against wounds caused by this weapon (armour and Ward saves can be attempted as normal).",
    ],
  },
  bloodflail: {
    name: "Bloodflail",
    s: "S+2",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "Multiple Wounds (D3)",
      "A Bloodflail's Strength modifier applies only during the first round of combat.",
    ],
  },
  "bonegrinder giant's club": {
    name: "Bonegrinder Giant's Club",
    s: "*",
    ap: "*",
    rules: [
      "A Bonegrinder Giant's club may have different characteristics and special rules depending upon what they do with it, as described in the Bonegrinder Giant Attacks special rules.",
    ],
  },
  "brace of drakefire pistols": {
    name: "Brace of Drakefire Pistols",
    s: "S",
    ap: "\u2014",
    rules: [
      "Extra Attacks (+1)",
      "Flaming Attacks",
      "Requires Two Hands",
      "A brace of drakefire pistols has two profiles, representing how the weapons are used in combat.",
    ],
  },
  "brass bound hooves": {
    name: "Brass Bound Hooves",
    s: "S",
    ap: "-2",
    rules: [],
  },
  "cleaver-limbs": {
    name: "Cleaver-limbs",
    s: "S",
    ap: "-2",
    rules: ["Killing Blow", "Monster Slayer"],
  },
  "colossal fang-filled gob": {
    name: "Colossal Fang-filled Gob",
    s: "S",
    ap: "-2",
    rules: ["Killing Blow"],
  },
  "daemonic talons": { name: "Daemonic Talons", s: "S", ap: "-1", rules: [] },
  "doom-flayer": {
    name: "Doom-Flayer",
    s: "4",
    ap: "-1",
    rules: [
      "Counter Charge",
      "Extra Attacks (+D6)",
      "Impact Hits (D6+1)",
      "Impact Hits caused by this weapon have an Armour Piercing characteristic of -2.",
    ],
  },
  "fiend tail": {
    name: "Fiend Tail",
    s: "S",
    ap: "-1",
    rules: [
      "Extra Attacks (+D3)",
      "In combat, a Chimera with a fiend tail may make an additional D3 attacks each turn, each of which must be made with this weapon.",
    ],
  },
  fireglaive: {
    name: "Fireglaive",
    s: "S+1",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "Requires Two Hands",
      "A Fireglaive has two profiles, representing its duality of purpose as both a ranged and combat weapon.",
    ],
  },
  "furnace hammer": {
    name: "Furnace Hammer",
    s: "*",
    ap: "-2",
    rules: [
      "Flaming Attacks",
      "Before Burlok makes any attacks with this weapon, roll an Artillery dice to determine its Strength characteristic. If a 'Misfire' is rolled, Burlok loses a single Wound and makes no attacks this turn.",
    ],
  },
  "gnashing maws": {
    name: "Gnashing Maws",
    s: "S",
    ap: "-2",
    rules: [
      "Strike Last",
      "In combat, this model may choose to make one of its attacks each turn with this weapon. For each Wound an enemy unit loses as a result of an attack made with this weapon, this model immediately recovers a single lost Wound.",
    ],
  },
  "goring horns": {
    name: "Goring Horns",
    s: "S+1",
    ap: "-3",
    rules: [
      "Flaming Attacks",
      "Strike First",
      "In combat, this model may make one of its attacks each turn with this weapon.",
    ],
  },
  "great axe": {
    name: "Great Axe",
    s: "S+2",
    ap: "-3",
    rules: [
      "Armour Bane (2)",
      "Monster Slayer",
      "Requires Two Hands",
      "Strike Last",
    ],
  },
  "great hammer": {
    name: "Great Hammer",
    s: "S+2",
    ap: "-2",
    rules: ["Armour Bane (2)", "Magical Attacks", "Requires Two Hands"],
  },
  "gromril great axe": {
    name: "Gromril Great Axe",
    s: "S+2",
    ap: "-3",
    rules: ["Requires Two Hands", "Strike Last"],
  },
  hellblade: { name: "Hellblade", s: "S", ap: "-1", rules: ["Cleaving Blow"] },
  "huge gob": {
    name: "Huge Gob",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)"],
  },
  "hunting spear": {
    name: "Hunting Spear",
    s: "S+1",
    ap: "-2",
    rules: [
      "Armour Bane (1)",
      "A hunting spear can only be used during a turn in which the wielder charged. In subsequent turns (or if the wielder did not charge) the model must use its hand weapon instead.",
    ],
  },
  "impaling claws": {
    name: "Impaling Claws",
    s: "S",
    ap: "-2",
    rules: ["Killing Blow", "Strike First"],
  },
  "iron claw": { name: "Iron Claw", s: "S", ap: "-3", rules: ["Killing Blow"] },
  "lamprey's bite": {
    name: "Lamprey's Bite",
    s: "S",
    ap: "-1",
    rules: [
      "Multiple Wounds (D3)",
      "The Multiple Wounds (D3) special rule only applies against enemy models whose troop type is monster.",
    ],
  },
  "lash of khorne": {
    name: "Lash of Khorne",
    s: "S",
    ap: "-2",
    rules: ["Armour Bane (1)", "Strike First"],
  },
  "mace tail": {
    name: "Mace Tail",
    s: "S+1",
    ap: "-2",
    rules: [
      "A Lammasu may make one additional attack each turn with this weapon.",
    ],
  },
  "massive gob": {
    name: "Massive Gob",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)", "Killing Blow"],
  },
  "oaken fists": { name: "Oaken Fists", s: "S", ap: "-2", rules: [] },
  "huge oaken fists": {
    name: "Huge Oaken Fists",
    s: "S",
    ap: "-2",
    rules: ["Armour Bane (2)"],
  },
  "piercing claws": {
    name: "Piercing Claws",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (2)", "Extra Attacks (+1)", "Requires Two Hands"],
  },
  "plague censer": {
    name: "Plague Censer",
    s: "S+2",
    ap: "-1",
    rules: [
      "Poisoned Attacks",
      "Requires Two Hands",
      "A plague censer's Strength modifier applies only during the first round of combat. In addition, during the Combat phase, a model armed with a plague censer may re-roll any rolls To Wound of a natural 1.",
    ],
  },
  plagueflail: {
    name: "Plagueflail",
    s: "S+2",
    ap: "-3",
    rules: [
      "Multiple Wounds (D3)",
      "A Plagueflail's Strength modifier applies only during the first round of combat.",
    ],
  },
  plaguesword: {
    name: "Plaguesword",
    s: "S",
    ap: "\u2014",
    rules: [
      "Armour Bane (1)",
      "Regeneration saves are not permitted against wounds caused by this weapon (armour and Ward saves can be attempted as normal).",
    ],
  },
  "ranger's glaive": {
    name: "Ranger\u2019s Glaive",
    s: "S+2",
    ap: "-2",
    rules: ["Requires Two Hands"],
  },
  "sacrificial dagger": {
    name: "Sacrificial Dagger",
    s: "S",
    ap: "-1",
    rules: ["Strike First"],
  },
  "spear of loec": {
    name: "Spear of Loec",
    s: "S+1",
    ap: "-1",
    rules: ["Armour Bane (2)", "Killing Blow"],
  },
  "steam drill": {
    name: "Steam Drill",
    s: "S+3",
    ap: "-3",
    rules: [
      "Furious Charge",
      "Requires Two Hands",
      "Strike Last",
      "A unit of Miners held in reserve that includes a Prospector equipped with a steam drill may re-roll the D6 when rolling to determine if they arrive on the battlefield.",
    ],
  },
  "things-catcher": {
    name: "Things-catcher",
    s: "S",
    ap: "-1",
    rules: ["Fight in Extra Rank", "Killing Blow", "Requires Two Hands"],
  },
  "thunderous bludgeon": {
    name: "Thunderous Bludgeon",
    s: "S",
    ap: "-3",
    rules: ["Strike Last"],
  },
  "trampling hooves": {
    name: "Trampling Hooves",
    s: "S",
    ap: "-1",
    rules: ["Flaming Attacks"],
  },
  "trickster's blades": {
    name: "Trickster\u2019s Blades",
    s: "S",
    ap: "\u2014",
    rules: ["Extra Attacks (+D3)", "Requires Two Hands"],
  },
  "twisted antlers": {
    name: "Twisted Antlers",
    s: "S",
    ap: "-2",
    rules: ["Armour Bane (1)"],
  },
  "venom sting": {
    name: "Venom Sting",
    s: "S",
    ap: "-1",
    rules: [
      "Armour Bane (1)",
      "In combat, a Rot Fly makes one of its attacks each turn with this weapon.",
    ],
  },
  "venom surge": {
    name: "Venom Surge",
    s: "S",
    ap: "-2",
    rules: [
      "Multiple Wounds (D6)",
      "Poisoned Attacks",
      "Strike First",
      "In combat, this model may choose to make one of its attacks each turn with this weapon.",
    ],
  },
  "venomous tail": {
    name: "Venomous Tail",
    s: "S",
    ap: "\u2014",
    rules: [
      "Poisoned Attacks",
      "Strike First",
      "In combat, this model must make one of its attacks each turn with this weapon.",
    ],
  },
  "venomous talons": {
    name: "Venomous Talons",
    s: "S",
    ap: "-2",
    rules: ["Poisoned Attacks"],
  },
  "warp grinder": {
    name: "Warp Grinder",
    s: "5",
    ap: "-3",
    rules: [
      "Ambushers",
      "Killing Blow",
      "Requires Two Hands",
      "If a Weapon Team is equipped with a Warp Grinder, both it and its parent unit gain the Ambushers special rule.",
    ],
  },
  "warpstone claws": {
    name: "Warpstone Claws",
    s: "S",
    ap: "-1",
    rules: ["Armour Bane (1)", "Magical Attacks"],
  },
  "skirmisher's blade": {
    name: "Skirmisher's Blade",
    s: "S",
    ap: "-1",
    rules: ["Extra Attacks (+1)", "Magical Attacks"],
  },
  "thornspitter stave": {
    name: "Thornspitter Stave",
    s: "S+1",
    ap: "\u2014",
    rules: ["Armour Bane (1)", "Magical Attacks"],
  },
  "trailblazer's hatchet": {
    name: "Trailblazer's Hatchet",
    s: "S+1",
    ap: "-1",
    rules: ["Flaming Attacks", "Magical Attacks", "Move Through Cover"],
  },
  "diestro's blade": {
    name: "Diestro's Blade",
    s: "S",
    ap: "-1",
    rules: ["Magical Attacks"],
  },
  "axe of khorne": {
    name: "Axe of Khorne",
    s: "S+1",
    ap: "-1",
    rules: ["Killing Blow", "Magical Attacks", "Requires Two Hands"],
  },
  "sword of reaving": {
    name: "Sword of Reaving",
    s: "S+1",
    ap: "-1",
    rules: ["Extra Attacks (+D3)", "Magical Attacks"],
  },
  "the axe of abandon": {
    name: "The Axe of Abandon",
    s: "S+1",
    ap: "-2",
    rules: ["Extra Attacks (+D3)", "Magical Attacks"],
  },
  "flail of wrecks": {
    name: "Flail of Wrecks",
    s: "S+2",
    ap: "-2",
    rules: ["Armour Bane (1)", "Magical Attacks", "Multiple Wounds (2)"],
  },
  "grim verdict": {
    name: "Grim Verdict",
    s: "S+3",
    ap: "-1",
    rules: [
      "Armour Bane (2)",
      "Furious Charge",
      "Impetuous",
      "Magical Attacks",
      "Requires Two Hands",
      "Strike Last",
    ],
  },
  "the flaming sword": {
    name: "The Flaming Sword",
    s: "S",
    ap: "-1",
    rules: ["Flaming Attacks", "Magical Attacks"],
  },
  helmcutter: {
    name: "Helmcutter",
    s: "S",
    ap: "-1",
    rules: ["Magical Attacks"],
  },
};

// ─── Misfire Tables ─────────────────────────────────────────────────
/** @type {Record<string, import("../types").MisfireTable>} */
export const MISFIRE_TABLES = {
  "black-powder": {
    name: "Black Powder Misfire Table",
    rows: [
      {
        roll: "1",
        result: "Destroyed!",
        effect:
          "The weapon explodes. The model is destroyed and removed from play.",
      },
      {
        roll: "2-4",
        result: "Malfunction",
        effect:
          "Crew loses one Wound. Cannot shoot this turn or until end of next round.",
      },
      {
        roll: "5-6",
        result: "Pffft",
        effect: "Fuse goes out. Fails to shoot this turn.",
      },
    ],
  },
  bombard: {
    name: "Bombard Misfire Table",
    rows: [
      {
        roll: "1",
        result: "Destroyed!",
        effect:
          "The weapon explodes. The model is destroyed and removed from play.",
      },
      {
        roll: "2-3",
        result: "Malfunction",
        effect:
          "Charge misfires. Crew loses one Wound. Fails to shoot this turn.",
      },
      {
        roll: "4-5",
        result: "Pffft",
        effect: "Fuse goes out. Fails to shoot this turn.",
      },
      {
        roll: "6",
        result: "Boom!",
        effect:
          "Shoots as if a 2 was rolled on the Artillery dice, but cannot shoot during the next round.",
      },
    ],
  },
  ironblaster: {
    name: "Ironblaster Misfire Table",
    rows: [
      {
        roll: "1",
        result: "Kaboom!",
        effect:
          "The cannon explodes. The model is destroyed and removed from play.",
      },
      {
        roll: "2-3",
        result: "Krrack!",
        effect:
          "Cannon splits along its length. Cannot shoot with this weapon for the remainder of the game.",
      },
      {
        roll: "4-6",
        result: "Ack!",
        effect:
          "Gnoblar Scrapper stuck in mechanism. Cannot shoot this turn or during the next round.",
      },
    ],
  },
};

/**
 * Match a unit's equipment strings against known ranged weapons.
 * Returns the matched weapon key (normalised name from RANGED_WEAPONS) or null.
 */
export function matchWeapon(equipmentStr) {
  const lower = equipmentStr.toLowerCase();
  for (const [key, weapon] of Object.entries(RANGED_WEAPONS)) {
    if (lower.includes(key)) {
      return weapon.name;
    }
  }
  return null;
}

export function getWeapon(dict, key) {
  return dict[key] ?? dict[key.replace(/s$/, "")];
}
