/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "hold the line!",
    displayName: '"Hold the Line!"',
    aliases: ["hold the line"],
    description:
      "This character and any joined unit automatically pass any Panic tests they are required to make.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "prayers of sigmar",
    displayName: "Prayers of Sigmar",
    description:
      "Command sub-phase: take a Leadership test (own Leadership). If passed, chant one: Hammer of Sigmar (this model, its mount and one friendly unit in Command range re-roll To Hit and To Wound 1s in combat until your next Start of Turn); Shield of Faith (this model and one such unit have a 5+ Ward in the Shooting phase until then); Soulfire (one enemy unit in combat with this model suffers D6 S3 AP -2 hits, Flaming and Magical, at once).",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "prayers of ulric",
    displayName: "Prayers of Ulric",
    description:
      "Command sub-phase: take a Leadership test (own Leadership). If passed, chant one, until your next Start of Turn: Battle Howl (this model and one friendly unit in Command range may add +D3 to Charge rolls; infantry and cavalry only); Winter's Chill (enemies attacking this model, its mount or its unit in combat re-roll To Hit 6s); Wrath of Winter (this model, its mount and its unit gain Multiple Wounds (2)).",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "master of battle",
    displayName: "Master of Battle",
    description:
      "A joined unit of Empire Knights, Inner Circle Knights or Demigryph Knights gains Immune to Psychology (lost if this model leaves).",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
  },
  {
    id: "feel no pain",
    displayName: "Feel No Pain",
    description:
      "6+ Ward save against wounds from non-magical enemy attacks; 5+ against those of Strength 5 or higher.",
    phases: [],
    ward: "6+ (5+ vs non-magical S5+)",
  },
  {
    id: "holy fervour",
    displayName: "Holy Fervour",
    description:
      'Unless this unit is fleeing, friendly units within 6" automatically pass Fear tests and may re-roll failed Panic tests.',
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
  },
  {
    id: "symbol of might",
    displayName: "Symbol of Might",
    description:
      'A Lector of Sigmar on the War Altar has a 12" Command range (18" if General).',
    phases: [],
  },
  {
    id: "witch bane",
    magic: "aura",
    displayName: "Witch Bane",
    description:
      "All Wizards (friend or foe) within this model's Command range suffer -2 to Casting rolls.",
    phases: ["conjuration", "remaining-moves", "shoot", "choose-fight"],
    fight: "none",
  },
  {
    id: "suffer not",
    displayName: "Suffer Not...",
    aliases: ["suffer not...", "suffer not…"],
    description:
      "Specialism chosen at list building (tell your opponent at deployment). The Witch Hunter and any unit it joins gain: The Witch — Hatred (enemy Wizards), Magic Resistance (-2); The Revenant — Hatred (Undead), Flaming Attacks; The Mutant — Hatred (Warriors & Beasts of Chaos), Magic Resistance (-1); The Daemon — Hatred (Daemonic models), Magical Attacks.",
    phases: ["deployment", "choose-fight"],
  },
  {
    // a Witch Hunter's specialism (Suffer Not...): it and the unit it joins
    // gain these rules
    id: "the witch",
    displayName: "The Witch",
    grantsRules: ["Hatred (enemy Wizards)", "Magic Resistance (-2)"],
    phases: [],
  },
  {
    // a Witch Hunter's specialism (Suffer Not...): it and the unit it joins
    // gain these rules
    id: "the revenant",
    displayName: "The Revenant",
    grantsRules: ["Hatred (Undead models)", "Flaming Attacks"],
    phases: [],
  },
  {
    // a Witch Hunter's specialism (Suffer Not...): it and the unit it joins
    // gain these rules
    id: "the mutant",
    displayName: "The Mutant",
    grantsRules: [
      "Hatred (Warriors of Chaos & Beasts of Chaos)",
      "Magic Resistance (-1)",
    ],
    phases: [],
  },
  {
    // a Witch Hunter's specialism (Suffer Not...): it and the unit it joins
    // gain these rules
    id: "the daemon",
    displayName: "The Daemon",
    grantsRules: ["Hatred (Daemonic models)", "Magical Attacks"],
    phases: [],
  },
  {
    id: "clouds of soot & smoke",
    displayName: "Clouds of Soot & Smoke",
    aliases: ["clouds of soot and smoke"],
    description:
      'Unless mounted, counts as behind full cover whilst within 3" of a friendly war machine unit.',
    phases: ["shoot"],
    opponentOnly: true,
  },
  {
    id: "master of ballistics",
    displayName: "Master of Ballistics",
    description:
      "Unless fleeing or in combat, once per turn a friendly Empire war machine within Command range may use this model's BS or re-roll one Artillery dice.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "crushing weight",
    displayName: "Crushing Weight",
    description:
      "Stomp Attacks have AP -1. Treats low linear obstacles as dangerous terrain (not impassable).",
    phases: ["remaining-moves", "choose-fight"],
    fight: { on: "stomp", ap: 1 },
  },
  {
    id: "stable firing platform",
    displayName: "Stable Firing Platform",
    description:
      "The crew's missile weapons can shoot even if the War Wagon marched this turn.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "nuln state troops",
    displayName: "Nuln State Troops",
    description:
      "Army building: a regimental unit of (Veteran) State Troops with halberds plus 1-2 detachments of State Missile Troops (handguns) and/or Swordsmen (hand weapons and shields). Detachments may upgrade a Sergeant for free.",
    phases: [],
  },
  {
    id: "steam power",
    displayName: "Steam Power",
    noMarch: true,
    description:
      "Cannot march. Instead may roll 2D6, discard the lowest, and add the result to Movement (see Temperamental).",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "temperamental",
    displayName: "Temperamental",
    description:
      "A natural 1 on either dice of a Steam Power or Charge roll: choose Bang! (lose 1 Wound) or Phweee! (halt, cannot move again this turn). Double 1: lose 1 Wound and halt.",
    phases: ["declare-charges", "remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "prayer of the damned",
    displayName: "Prayer of the Damned",
    description:
      "Take a Leadership test (own Leadership). If passed, until your next Start of Turn this character and its unit have a 6+ Ward save, 5+ against wounds caused in combat by Fear- or Terror-causing enemies.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "zealot",
    displayName: "Zealot",
    joinRules: { joinsOnly: ["fanatical zeal"] },
    description: "Can only join a unit with the Fanatical Zeal rule.",
    phases: [],
  },
  {
    id: "fanatical zeal",
    displayName: "Fanatical Zeal",
    joinRules: { admits: ["lector-of-sigmar", "priest-of-sigmar"] },
    description:
      "Can only be joined by a Lector or Priest of Sigmar, who becomes Unbreakable while with the unit.",
    phases: [],
  },
  {
    id: "inner circle",
    displayName: "Inner Circle",
    description:
      "In combat, this model (not its mount) may re-roll To Hit rolls of a natural 1.",
    phases: ["choose-fight"],
    fight: { on: "rider", rerollHits: "ones" },
  },
  {
    id: "blessings of ulric",
    displayName: "Blessings of Ulric",
    description: "6+ Ward save against wounds from Flaming Attacks.",
    phases: [],
    ward: "6+ (Flaming Attacks)",
  },
  {
    id: "grand master of the knights panther",
    displayName: "Grand Master of the Knights Panther",
    joinRules: { joinsOnly: ["order of the knights panther"] },
    description:
      "Knights Panther: may re-roll one natural 1 on a Charge roll (before discarding dice). May only join a Knights Panther unit.",
    phases: ["declare-charges"],
    yourTurnOnly: true,
  },
  {
    id: "skilled duellist",
    displayName: "Skilled Duellist",
    description:
      "If he slays an enemy in a challenge in a turn he charged, he may issue a second challenge, fought immediately (not his mount).",
    phases: ["choose-fight"],
    yourTurnOnly: true,
  },
  // ─── From the rules index (Empire lists from Battle Builder) ───
  {
    id: "hold the line!",
    displayName: "Hold the Line!",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "This character and any unit they have joined automatically pass any Panic tests.",
    fight: "none",
  },
  {
    id: "order of the fiery heart",
    displayName: "Order of the Fiery Heart",
    aliases: ["fiery heart"],
    phases: ["choose-fight"],
    description:
      "Hatred (enemy Wizards, Orcs & Goblins); +1 Initiative in the first round of any combat. A Grand Master, Chapter Master or Inner Circle Knights of the Order may re-roll To Hit or To Wound rolls of a natural 1 in the Combat phase. Can only be joined by a Grand Master or Chapter Master of the Order, a Lector or a Priest of Sigmar.",
    // its knights
    grantsRules: ["Hatred (enemy Wizards, Orcs & Goblins)"],
  },
  {
    id: "big guns know no fear",
    displayName: "Big Guns Know No Fear",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "City-state of Nuln: Engineers (and any unit they've joined) are Immune to Psychology while a friendly war machine is within their Command range.",
  },
  {
    id: "veteran outriders",
    displayName: "Veteran Outriders",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      "City-state of Nuln, 0-1 unit: its missile weapons aren't subject to the Ponderous special rule.",
  },
  {
    id: "assorted weapons",
    displayName: "Assorted Weapons",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }, "choose-fight"],
    description:
      "Each War Wagon crew member carries a different weapon (blunderbuss, long rifle, repeating rifle, ball & chain, hooked halberd, man-catcher) as well as a hand weapon. Those with missile weapons may shoot; in combat each uses their unique weapon or their hand weapon. Roll each weapon's dice separately.",
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "guardians of the temple",
    displayName: "Guardians of the Temple",
    phases: ["choose-fight"],
    description:
      "When engaged in combat, a model with this special rule may re-roll any rolls To Hit of a natural 1.",
    fight: { rerollHits: "ones" },
  },
  {
    id: "mercenary commander",
    displayName: "Mercenary Commander",
    phases: ["command", "rally", "choose-fight"],
    description:
      "If Hans is the army's General, friendly units with the Mercenaries special rule may benefit from his Inspiring Presence rule and may be joined by him. In addition, friendly Mercenary units are not subject to the Misbehaving Mercenaries rules.",
  },
  {
    id: "order of the blazing sun",
    displayName: "Order of the Blazing Sun",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "Models belonging to the Order of the Blazing Sun: • Gain the Evasive and Flaming Attacks special rule. In addition, a Grand Master, Chapter Master or unit of Inner Circle Knights belonging to the Order of the Blazing Sun: • May claim an additional bonus of +1 combat result point when calculating its combat result during a turn in which it charges. This bonus is not cumulative.",
    // its knights
    grantsRules: ["Evasive", "Flaming Attacks"],
  },
  {
    id: "order of the knights panther",
    displayName: "Order of the Knights Panther",
    phases: ["declare-charges", "choose-fight"],
    description:
      "Models belonging to the Order of the Knights Panther: • Must be armed with lances (note that models able to purchase magic weapons may do so as normal). • May re-roll a single dice that rolls a natural 1 when making a Charge roll, before discarding any dice that are required to be discarded. • Gain the Hatred (Warriors of Chaos, Beastmen Brayherds & Daemonic models) special rule. In addition, a Grand Master, Chapter Master or unit of Inner Circle Knights belonging to the Order of the Knights Panther: • Gains the Magic Resistance (-1) special rule.",
    // its knights; its Grand Master, Chapter Master and Inner Circle
    grantsRules: [
      "Hatred (Warriors of Chaos, Beastmen Brayherds & Daemonic models)",
    ],
    grantsRulesTo: [
      {
        characters: true,
        withRule: "inner circle",
        rules: ["Magic Resistance (-1)"],
      },
    ],
  },
  {
    id: "order of the knights of morr",
    displayName: "Order of the Knights of Morr",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      "Models belonging to the Order of the Knights of Morr: • Gain the Hatred (Undead models) special rule. • Have a 6+ Ward save against any wounds suffered that were caused by a non-magical enemy attack. In addition, a Grand Master, Chapter Master or unit of Inner Circle Knights belonging to the Order of the Knights of Morr: • Gains the Fear and Magical Attacks special rules.",
    // its knights; its Grand Master, Chapter Master and Inner Circle
    grantsRules: ["Hatred (Undead models)"],
    grantsRulesTo: [
      {
        characters: true,
        withRule: "inner circle",
        rules: ["Fear", "Magical Attacks"],
      },
    ],
  },
  {
    id: "order of the white wolf",
    displayName: "Order of the White Wolf",
    phases: ["choose-fight"],
    description:
      "Models belonging to the Order of the White Wolf: • Must be equipped with either great weapons or halberds, which they may replace with wolf hammers for free (note that models able to purchase magic weapons may do so as normal). • Gain the Furious Charge special rule. In addition, a Grand Master, Chapter Master or unit of Inner Circle Knights belonging to the Order of the White Wolf: • Has a 5+ Ward save against any wounds suffered that were caused by an attack that has the Flaming Attacks special rule.",
    // its knights
    grantsRules: ["Furious Charge"],
  },
  {
    id: "strategic mastery",
    displayName: "Strategic Mastery",
    phases: ["deployment"],
    description:
      "In scenarios where players roll off to determine who takes the first turn, you may apply a +1 or -1 modifier to the result of your roll.",
  },
  {
    id: "two heads",
    displayName: "Two Heads",
    phases: ["choose-fight"],
    description: "This Imperial Griffon has +1 Attack.",
    mountMods: { a: 1 },
  },
  {
    id: "handgun drill",
    oncePerGame: true,
    displayName: "Handgun Drill",
    description:
      "City-state of Nuln: once per game, this detachment of State Missile Troops may fire with one additional rank.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "helblaster",
    displayName: "Helblaster",
    description:
      "Roll three Artillery dice for the number of shots before rolling To Hit (crew's BS). One Misfire: all shots this turn have a further -1 To Hit. Two Misfires: no shots; roll on the Misfire table. Three Misfires: it fires 30 shots at a further -1 To Hit, then is destroyed.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "helstorm",
    displayName: "Helstorm",
    description:
      "No line of sight needed: choose an enemy unit within range and place D3 blast templates over it. Each scatters: roll an Artillery and a Scatter dice; a Hit! moves it the Artillery roll less the crew's BS (min 0) the small arrow's way, an arrow the full roll. Each Misfire: no rocket, roll on the Misfire table once all shots are resolved. Models under a template risk being hit.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    // a Witchfinders' Crusade's Empire Archers (+0.5 points a model)
    id: "flaming arrows",
    displayName: "Flaming Arrows",
    description: "The unit's warbows have Flaming Attacks.",
    phases: ["shoot"],
    weaponRules: { Warbow: ["Flaming Attacks"] },
  },
];

export default RULES;
