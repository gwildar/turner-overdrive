/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "blood frenzy",
    displayName: "Blood Frenzy",
    description:
      "When this model inflicts an unsaved wound, it becomes Frenzied (not its rider). May gain Frenzy this way even if lost previously.",
    phases: ["choose-fight"],
  },
  {
    id: "cold blooded",
    displayName: "Cold Blooded",
    description:
      "When making a Fear, Panic, or Terror test, roll an extra D6 and discard the highest result.",
    phases: ["command", "rally", "choose-fight"],
  },
  {
    id: "aquatic",
    displayName: "Aquatic",
    description:
      "No movement penalty in water terrain features (streams, rivers, lakes, swamps designated as water features).",
    phases: ["remaining-moves"],
  },
  {
    id: "obsidian blades",
    displayName: "Obsidian Blades",
    description:
      "A single non-magical hand weapon has AP -1. Not with two hand weapons or other weapons; not the mount.",
    phases: ["choose-fight"],
    fight: { on: "rider", with: "hand weapon", ap: 1 },
  },
  {
    id: "arcane vassal",
    magic: "aura",
    displayName: "Arcane Vassal",
    description:
      'Once per turn (not fleeing or in combat), a friendly Slann within 12" may channel a spell through this model: range, targeting, line of sight and effects measured from this model. Not Self spells.',
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    yourTurnOnly: true,
  },
  {
    id: "beast handlers",
    displayName: "Beast Handlers",
    description:
      "Enemy shooting at the Pack: roll D6 per hit — 1-4 hits a Salamander/Razordon, 5+ a Skink Handler. In combat, enemies must attack models in base contact (or the closest in the fighting rank).",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "arcane shield",
    displayName: "Arcane Shield",
    description: "5+ Ward save against any wounds suffered.",
    phases: [],
    ward: "5+",
  },
  {
    id: "guardians",
    displayName: "Guardians",
    description:
      "If a friendly Slann within 3\" suffers a hit in the Shooting phase, roll D6: on 2+ you may transfer the hit to this unit. Within a Slann's Command range, every model can issue and accept challenges as if a character.",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
  },
  {
    id: "skirmish screen",
    displayName: "Skirmish Screen",
    description:
      'Can see and move through friendly Skink Skirmisher units in Skirmish formation (nudge Skinks aside). Skinks within 1" may count it as part of their unit for coherency.',
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "drop rocks",
    oncePerGame: true,
    displayName: "Drop Rocks",
    description:
      "Once per game, fly over one enemy unit not in combat: after moving, it suffers D3 S4 hits per model that moved over it.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "toad rage",
    displayName: "Toad Rage",
    description:
      "Before the game (after Scouts), place one blot toad marker per Ripperdactyl Riders unit on an enemy unit. Against a marked unit, Ripperdactyls (not riders) gain Extra Attacks (+1) and re-roll To Hit rolls of a natural 1.",
    phases: ["deployment", "choose-fight"],
  },
  {
    id: "impervious defence",
    displayName: "Impervious Defence",
    description:
      "Enemy units cannot claim bonus combat result for being engaged with this model's flank or rear.",
    phases: ["choose-fight"],
  },
  {
    id: "primeval roar",
    oncePerGame: true,
    displayName: "Primeval Roar",
    description:
      'Once per game, take a Leadership test (own Leadership): if passed, friendly Lizardmen units within 7" gain Furious Charge until the end of the turn.',
    phases: ["command"],
    yourTurnOnly: true,
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "engine of the gods",
    displayName: "Engine of the Gods",
    phases: ["conjuration", { subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      'Casts the Bound spell Burning Alignment (Power Level 3). If your army has two or more Engines of the Gods, friendly Wizards within 6" of one add +1 to their Casting rolls.',
  },
  {
    id: "solar engine",
    displayName: "Solar Engine",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      "A Bastiladon equipped with a Solar Engine gains the following special rules: Solar Radiance & Beam of Chotec",
  },
  {
    id: "arcane configuration",
    displayName: "Arcane Configuration",
    magic: "aura",
    description:
      'If your army has two or more Engines of the Gods, friendly Wizards within 6" of an Engine of the Gods add +1 to their Casting rolls.',
    phases: ["conjuration", "shoot", "remaining-moves", "choose-fight"],
    yourTurnOnly: true,
  },
  {
    id: "slithering serpents",
    displayName: "Slithering Serpents",
    description:
      'During the Command sub-phase of its turn, every enemy unit within D6" of this model suffers 2D6 Strength 2 hits, AP -.',
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "solar radiance",
    displayName: "Solar Radiance",
    description:
      'Friendly Cold Blooded units within 6" of one or more Solar Engines have +1 Initiative.',
    phases: ["choose-fight"],
  },
  {
    id: "spawn of sotek",
    displayName: "Spawn of Sotek",
    description:
      'During the Command sub-phase of its turn, roll a D6: on a 4+, a single Jungle Swarm within 6" of this model regains D3 lost Wounds.',
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    // Skinks: their javelins are poisoned, their hand weapons not
    id: "poisoned attacks (javelins only)",
    displayName: "Poisoned Attacks (Javelins only)",
    description:
      "Its javelins have Poisoned Attacks: a natural 6 To Hit with one gets +2 To Wound (not if it needs 7+ or hits automatically).",
    icon: "\u2620\uFE0F",
    tint: "text-wh-poison",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true, shootersOnly: true }],
    weaponRules: { Javelin: ["Poisoned Attacks"] },
  },
];

export default RULES;
