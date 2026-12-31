/** @type {import("../types").SpecialRule[]} */
const RULES = [
  {
    id: "scouts",
    displayName: "Scouts",
    description:
      'Deploy after all other units from both armies. Must be placed >12" from enemy models. Cannot charge on first turn.',
    phases: [],
  },
  {
    id: "vanguard",
    displayName: "Vanguard",
    description:
      "After deployment, make a Vanguard move (basic movement, no march). Cannot declare charges on first turn.",
    phases: [],
  },
  {
    id: "stupidity",
    mustNotMiss: true,
    displayName: "Stupidity",
    description:
      "Unless fleeing or in combat, test Ld. If failed: cannot move, shoot, cast, or dispel until next Start of Turn. Must Hold if charged.",
    phases: [
      { subPhaseId: "start-of-turn", yourTurnOnly: true },
      {
        subPhaseId: "declare-charges",
        opponentOnly: true,
        description: "Must Hold if charged, while it has succumbed.",
      },
    ],
  },
  {
    id: "ambushers",
    displayName: "Ambushers",
    aliases: ["Ambush"],
    phases: [
      {
        subPhaseId: "start-of-turn",
        fromRound: 2,
        description:
          "Roll D6 for each unit in reserve. 4+: arrives during Compulsory Moves. Auto-arrives round 5.",
      },
      {
        subPhaseId: "compulsory-moves",
        fromRound: 2,
        description:
          'Arriving Ambushers enter from any board edge chosen by controlling player, >8" from enemy. Cannot march; count as having moved for shooting.',
      },
    ],
  },
  {
    id: "rallying cry",
    rallyLeadership: true,
    displayName: "Rallying Cry",
    description:
      "During Command sub-phase, a non-engaged character nominates a fleeing friendly unit within Command range to take a Rally test. If failed, the unit may still try again in the Rally sub-phase.",
    phases: ["command"],
    yourTurnOnly: true,
  },
  {
    id: "frenzy",
    icon: "\u{1F92A}",
    tint: "text-wh-frenzy",
    mustNotMiss: true,
    displayName: "Frenzy",
    phases: [
      {
        subPhaseId: "declare-charges",
        description:
          "If majority Frenzied, unit must declare a charge if able. Cannot choose Flee as a charge reaction.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "+1 Attack during a turn the unit charged or the turn after a follow-up move. Auto-passes Fear, Panic, Terror tests. Lost after losing a combat round. Cannot make Restraint tests — must pursue.",
      },
    ],
    fight: [{ when: "charging", on: "rider", a: "1" }, { fearless: true }],
  },
  {
    id: "impetuous",
    mustNotMiss: true,
    impetuous: true,
    displayName: "Impetuous",
    description:
      "If able to charge, must take Ld test. If failed, must declare a charge.",
    phases: ["declare-charges"],
    yourTurnOnly: true,
  },
  {
    id: "counter charge",
    mountChargeRule: true,
    displayName: "Counter Charge",
    description:
      "Charge reaction vs cavalry/chariots/monsters charging front arc. Pivot to face, move D3+1\" toward charger. Both units count as having charged. Cannot use if distance < charger's M.",
    opponentOnly: true,
    phases: ["declare-charges", "choose-fight"],
    fight: "none",
  },
  {
    id: "fire & flee",
    displayName: "Fire & Flee",
    description:
      "Charge reaction: Stand & Shoot then Flee. Flee roll discards lowest D6. Cannot use if distance < charger's M.",
    phases: ["declare-charges"],
    opponentOnly: true,
  },
  {
    id: "feigned flight",
    displayName: "Feigned Flight",
    description:
      "If this unit Flees (or Fire & Flees) as a charge reaction, it automatically rallies at the end of its move.",
    // a charge reaction: your opponent's turn
    phases: ["declare-charges"],
    opponentOnly: true,
  },
  {
    id: "random movement",
    displayName: "Random Movement",
    description:
      "Moves only during Compulsory Moves (distance determined by dice roll). Cannot march, charge, or manoeuvre beyond wheeling. Contacting an enemy counts as a charge.",
    phases: [{ subPhaseId: "compulsory-moves", yourTurnOnly: true }],
  },
  {
    id: "drilled",
    displayName: "Drilled",
    marchesFreely: true,
    description:
      'Free "redress the ranks" before moving. Can march within 8" of enemy without Ld test. Characters joining the unit gain Drilled.',
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          'Free "redress the ranks" immediately before the unit makes its charge move, unless it is fleeing.',
      },
      { subPhaseId: "remaining-moves", yourTurnOnly: true },
    ],
  },
  {
    id: "swiftstride",
    icon: "\u{1F4A8}",
    tint: "text-wh-phase-movement",
    displayName: "Swiftstride",
    chargeMod: { range: 3, tag: "Swift", color: "green", order: 1 },
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          'Max declarable charge range is M+6+3" (instead of M+6"). May add +D6 to Charge, Flee, or Pursuit rolls.',
      },
      {
        subPhaseId: "choose-fight",
        description: "May add +D6 to Pursuit or Flee rolls.",
      },
    ],
    fight: "none",
  },
  {
    id: "fly",
    displayName: "Fly",
    joining: "both",
    phases: [
      {
        subPhaseId: "remaining-moves",
        yourTurnOnly: true,
        description:
          'Move using Fly (X) characteristic, passing freely over models/terrain. Can march within 8" of enemy without Ld test. Must start and end on ground. Cannot join units without Fly. May charge using Fly movement, passing over intervening models and terrain.',
      },
    ],
  },
  {
    id: "fast cavalry",
    displayName: "Fast Cavalry",
    description: "In Open Order, may perform Quick Turn even after marching.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "move through cover",
    displayName: "Move Through Cover",
    description:
      "No movement penalty for difficult/dangerous terrain. Re-roll 1s on Dangerous Terrain tests.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "lumbering",
    displayName: "Lumbering",
    joining: "none",
    description:
      "After moving, unless it charged, marched or fled, a Lumbering model may pivot about its centre to change its facing by up to 90°.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "dragged along",
    displayName: "Dragged Along",
    description:
      "If within 1\" of a friendly infantry unit (10+ models, not fleeing), may use that unit's Movement characteristic.",
    phases: ["remaining-moves"],
  },
  {
    id: "stony stare",
    displayName: "Stony Stare",
    description:
      "At the start of each Combat phase, enemy models in base contact must pass an Initiative test or suffer D3 S2 hits. No armour saves (Ward and Regeneration allowed).",
    phases: ["choose-fight"],
  },
  {
    id: "cleaving blow",
    displayName: "Cleaving Blow",
    description:
      "Natural 6 To Wound: regular infantry, heavy infantry, light/heavy cavalry, and war beasts cannot take armour or Regeneration saves (Ward saves allowed).",
    phases: ["choose-fight"],
    fight: { onSix: { noArmour: ["RI", "HI", "LC", "HC", "WB"] } },
  },
  {
    id: "breath weapon",
    displayName: "Breath Weapon",
    description:
      "Once per round in Shooting phase. Place flame template from model's front arc. Cannot be used in combat or for Stand & Shoot.",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "volley fire",
    displayName: "Volley Fire",
    description:
      "Half the models in each rank beyond the front (rounding up) may shoot, in addition to front rank. Cannot use if moved or declared Stand & Shoot.",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "move & shoot",
    displayName: "Move & Shoot",
    description:
      "Weapon can be used in the Shooting phase even if the model marched.",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "move or shoot",
    displayName: "Move or Shoot",
    description:
      "Weapon cannot be used if the model moved for any reason this turn (including rallying or reforming).",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "needs more nails",
    displayName: "Needs More Nails",
    description:
      "When firing Grapeshot: declare target and check range, then roll an Artillery dice. On a Misfire, roll on the Misfire table immediately. On a number, the target suffers that many automatic hits.",
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "multiple shots",
    displayName: "Multiple Shots",
    description:
      "Fire X shots at -1 To Hit, or a single shot at normal BS. Entire unit must choose the same option.",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "quick shot",
    displayName: "Quick Shot",
    description:
      "No -1 To Hit penalty for moving and shooting. Can Stand & Shoot regardless of distance.",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true },
      { subPhaseId: "declare-charges", opponentOnly: true },
    ],
  },
  {
    id: "ignores cover",
    displayName: "Ignores Cover",
    description: "Ignore To Hit modifiers from partial or full cover.",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true, shootersOnly: true }],
  },
  {
    id: "ponderous",
    displayName: "Ponderous",
    description:
      "-2 To Hit when moving and shooting (instead of the normal -1).",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
  },
  {
    id: "cumbersome",
    displayName: "Cumbersome",
    description: "Weapon cannot be used for Stand & Shoot charge reactions.",
    // Stand & Shoot is your reaction to their charge
    phases: [
      { subPhaseId: "declare-charges", opponentOnly: true },
      { subPhaseId: "shoot", yourTurnOnly: true },
    ],
  },
  {
    // the Dark Elves' and the Skaven's: the same but for its army
    id: "hidden",
    displayName: "Hidden",
    aliases: [
      "Hidden (Dark Elves)",
      "Hidden {dark elves}",
      "Hidden (Skaven)",
      "Hidden {skaven}",
    ],
    description:
      "Not deployed: hidden in a friendly infantry unit of its own army with US 10+, not Harpies (note which). Reveal it in any Start of Turn sub-phase, or as any Combat phase starts, placed as a joined character. Removed if the unit is destroyed or flees the battlefield first. Can't be the General.",
    phases: ["start-of-turn", "choose-fight"],
  },
  {
    id: "evasive",
    displayName: "Evasive",
    description:
      "Once per turn, if most of the unit's models have this rule, it may react to being shot at in the enemy Shooting phase: it Falls Back in Good Order, directly away from the shooters, who then shoot as declared.",
    phases: ["shoot"],
    opponentOnly: true,
  },
  {
    id: "reserve move",
    reserveMove: true,
    displayName: "Reserve Move",
    description:
      "After all shooting, if unit did not charge/march/flee, make a basic move (no march). Resolved at end of Shooting phase.",
    phases: [{ subPhaseId: "reserve-moves", yourTurnOnly: true }],
  },
  {
    id: "elven reflexes",
    displayName: "Elven Reflexes",
    description:
      "+1 Initiative (max 10) during the first round of any combat. Does not apply to mount.",
    phases: ["choose-fight"],
    riderOnly: true,
    fight: { i: 1 },
  },
  {
    id: "strike first",
    displayName: "Strike First",
    description:
      "Initiative becomes 10 (before other modifiers). Cancelled out by Strike Last.",
    phases: ["choose-fight"],
    riderOnly: true,
    fight: { setI: 10 },
  },
  {
    id: "strike last",
    displayName: "Strike Last",
    description:
      "Initiative becomes 1 (before other modifiers). Cancelled out by Strike First.",
    phases: ["choose-fight"],
    fight: { setI: 1 },
  },
  {
    id: "extra attacks",
    displayName: "Extra Attacks",
    description:
      "+X modifier to Attacks characteristic. If random, roll when combat is chosen.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "first to the fray",
    displayName: "First to the Fray",
    chargeMod: { range: 3, tag: "Fray", color: "orange", order: 2 },
    description:
      'Maximum possible charge range +3". When it makes a Charge roll, it may add +D3 to the result.',
    phases: ["declare-charges"],
    yourTurnOnly: true,
  },
  {
    id: "random attacks",
    displayName: "Random Attacks",
    description:
      "Roll dice to determine number of attacks each combat turn. Roll separately for each model.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "furious charge",
    mountChargeRule: true,
    displayName: "Furious Charge",
    description:
      '+1 Attack during a turn in which the model charged 3" or more.',
    phases: ["choose-fight"],
    fight: { when: "charging 3", a: "1" },
  },
  {
    id: "first charge",
    mountChargeRule: true,
    displayName: "First Charge",
    description:
      "If the unit's first charge of the game is successful, the charge target becomes Disrupted until end of Combat phase.",
    phases: ["choose-fight"],
    fight: { when: "charging", disrupts: true },
  },
  {
    id: "wilful beast",
    displayName: "Wilful Beast",
    description:
      "At Start of Turn, mount makes a Leadership test (unmodified). If failed, the mount gains Frenzy (not the rider, and no +1 Attack for rider) until next Start of Turn.",
    phases: ["start-of-turn", "choose-fight"],
  },
  {
    id: "hatred",
    displayName: "Hatred",
    description:
      "Re-roll failed To Hit rolls against hated enemies during the first round of combat.",
    phases: ["choose-fight"],
    fight: { when: "hated", rerollHits: "failed" },
  },
  {
    id: "killing blow",
    displayName: "Killing Blow",
    description:
      "Natural 6 To Wound: infantry/cavalry target cannot take armour or Regeneration saves (Ward saves allowed). Loses all remaining Wounds.",
    phases: ["choose-fight"],
    fight: {
      onSix: {
        noArmour: ["RI", "HI", "MI", "LC", "HC", "MCa", "WB"],
        slays: true,
      },
    },
  },
  {
    id: "monster slayer",
    displayName: "Monster Slayer",
    description:
      "Natural 6 To Wound vs monsters: no armour or Regeneration saves (Ward saves allowed). Monster loses all remaining Wounds.",
    phases: ["choose-fight"],
    fight: { onSix: { noArmour: ["MCr", "Be"], slays: true } },
  },
  {
    id: "fear",
    icon: "\u{1F628}",
    tint: "text-wh-fear",
    causesFear: true,
    displayName: "Fear",
    phases: [
      {
        subPhaseId: "declare-charges",
        opponentOnly: true,
        description:
          "When charging a Fear-causing unit with higher Unit Strength, take Ld test or fail the charge.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "When fighting a Fear-causing enemy with higher Unit Strength, take Ld test or suffer -1 To Hit against that enemy.",
      },
    ],
    fight: { fear: true },
  },
  {
    id: "terror",
    icon: "\u{1F480}",
    tint: "text-wh-red",
    mustNotMiss: true,
    causesFear: true,
    causesTerror: true,
    displayName: "Terror",
    description:
      "Also causes Fear. When it declares a charge, the target takes a Leadership test; if failed, it must Flee (a unit that can't Flee doesn't test). If the winning side of a combat includes a Terror-causing unit, each losing unit has -1 Leadership on its Break test. Immune to Terror.",
    phases: [
      {
        subPhaseId: "declare-charges",
        yourTurnOnly: true,
        description:
          "When a Terror-causing unit declares a charge, the target takes Ld test — failed = must Flee. Also causes Fear.",
      },
      {
        // their charges: what matters is the Fear it causes
        subPhaseId: "declare-charges",
        opponentOnly: true,
        description:
          "Causes Fear: an enemy unit with a lower Unit Strength that wants to charge it must first pass a Leadership test, or it can't charge (a failed charge).",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "If the winning side includes Terror-causing units, losing units suffer -1 Ld on Break tests.",
      },
    ],
    fight: { fear: true, terror: true },
  },
  {
    id: "fight in extra rank",
    displayName: "Fight in Extra Rank",
    description: "Models behind the fighting rank may make supporting attacks.",
    phases: ["choose-fight"],
    fight: { when: "not charging", supports: true },
  },
  {
    id: "shieldwall",
    oncePerGame: true,
    displayName: "Shieldwall",
    description:
      "Once per game, a Close Order unit with shields that is charged may Give Ground instead of Falling Back in Good Order.",
    phases: ["choose-fight"],
    fight: { when: "charged", shieldwall: true },
  },
  {
    id: "stubborn",
    displayName: "Stubborn",
    description:
      "May decline first Break test — automatically Falls Back in Good Order instead. Does not transfer between Stubborn characters and non-Stubborn units.",
    phases: ["choose-fight"],
    fight: { holds: "stubborn" },
  },
  {
    id: "unbreakable",
    displayName: "Unbreakable",
    joining: "both",
    description:
      "Never takes Break tests. Automatically Gives Ground when losing combat. Non-Unbreakable characters cannot join.",
    phases: ["choose-fight"],
    fight: { holds: "unbreakable" },
  },
  {
    id: "unstable",
    displayName: "Unstable",
    description:
      "Loses 1 extra Wound per point of combat result lost by. No Regeneration saves. Wounds split between characters and unit.",
    phases: ["choose-fight"],
    fight: { unstable: true },
  },
  {
    id: "timmm-berrr!",
    displayName: "Timmm-berrr!",
    whenSlain: "then",
    aliases: ["timmm-berr!"],
    description:
      "When a behemoth is slain, roll off to determine fall direction. Units in base contact in that arc suffer D6 hits at model's S with AP -1.",
    phases: ["choose-fight"],
  },
  {
    id: "poisoned attacks",
    displayName: "Poisoned Attacks",
    icon: "\u2620\uFE0F",
    tint: "text-wh-poison",
    description:
      "Natural 6 To Hit: +2 To Wound modifier. Cannot use if To Hit needs 7+ or hits automatically.",
    phases: [
      {
        subPhaseId: "shoot",
        yourTurnOnly: true,
        shootersOnly: true,
        description:
          "Natural 6 To Hit: +2 To Wound modifier. Cannot use if To Hit needs 7+ or hits automatically. Does not apply to spells or magic weapons.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "Natural 6 To Hit: +2 To Wound modifier. Cannot use if To Hit needs 7+ or hits automatically.",
      },
    ],
    fight: { with: "mundane weapon", poisoned: true },
  },
  {
    id: "flaming attacks",
    displayName: "Flaming Attacks",
    description:
      "Attacks are Flaming. Causes Fear in war beasts/swarms. Does not apply to spells or magic weapons.",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true, shootersOnly: true },
      "choose-fight",
    ],
    fight: { with: "mundane weapon", flaming: true },
  },
  {
    id: "multiple wounds",
    displayName: "Multiple Wounds",
    description:
      "Each unsaved wound is multiplied by X. Excess wounds do not spill over to other models.",
    phases: [
      { subPhaseId: "shoot", yourTurnOnly: true, shootersOnly: true },
      "choose-fight",
    ],
    fight: { multiply: "param" },
  },
  {
    id: "regeneration",
    displayName: "Regeneration",
    phases: [
      {
        subPhaseId: "shoot",
        opponentOnly: true,
        description:
          "After losing a Wound, roll D6: X+ recovers the Wound (still counts for combat result). AP rules do not affect Regeneration.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "After losing a Wound, roll D6: X+ recovers the Wound (still counts for combat result).",
      },
    ],
    fight: "none",
  },
  {
    id: "beguiling aura",
    displayName: "Beguiling Aura",
    description:
      "Enemy models must pass Ld test before rolling To Hit against this model; if failed, only natural 6s hit.",
    phases: ["choose-fight"],
  },
  {
    id: "armoured hide",
    displayName: "Armoured Hide",
    param: "armouredHide",
    phases: [],
    description:
      "Improves armour value by X. Models without armour are treated as having armour value 7+.",
  },
  {
    id: "close order",
    displayName: "Close Order",
    formation: "close-order",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "+1 combat result bonus when in Close Order formation and unit strength >= 10",
      },
    ],
    description:
      "Unit may adopt Close Order formation (ranks and files, base-to-base).",
    fight: "none",
  },
  {
    id: "open order",
    displayName: "Open Order",
    formation: "open-order",
    phases: [],
    description: "Unit may adopt Open Order formation.",
  },
  {
    id: "skirmishers",
    displayName: "Skirmishers",
    formation: "skirmish",
    phases: [],
    description:
      "Unit may adopt Skirmish formation (loose group, increased manoeuvrability).",
  },
  {
    id: "ethereal",
    icon: "\u{1F47B}",
    tint: "text-wh-ethereal",
    displayName: "Ethereal",
    joining: "both",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    description:
      "Treats all terrain as open ground. Can only be wounded by Magical attacks. Non-Ethereal characters cannot join.",
  },
  {
    id: "large target",
    displayName: "Large Target",
    phases: [],
    description:
      "No cover benefit. LoS can be drawn over/through non-Large Target units. Shooters get +1 rank when targeting.",
  },
  {
    id: "flammable",
    displayName: "Flammable",
    phases: [{ subPhaseId: "shoot", opponentOnly: true }, "choose-fight"],
    description: "Cannot make Regeneration saves against Flaming attacks.",
    fight: { flammable: true },
  },
  {
    id: "warp-spawned",
    displayName: "Warp-spawned",
    fight: "left out",
    joining: "both",
    phases: [],
    description:
      "Cannot make Regeneration saves against Magical attacks. Non-Warp-spawned characters cannot join.",
  },
  {
    id: "magical attacks",
    magicalAttacks: true,
    displayName: "Magical Attacks",
    icon: "\u2728",
    tint: "text-wh-magical",
    phases: [],
    description:
      "All attacks are Magical. All spells and magic item hits are inherently Magical.",
    fight: { magical: true },
  },
  {
    id: "immune to psychology",
    immuneToPsychology: true,
    displayName: "Immune to Psychology",
    phases: [
      {
        subPhaseId: "choose-fight",
        description:
          "Auto-passes Fear, Panic and Terror tests (if majority). Still required to take a Break test if combat is lost.",
      },
      {
        subPhaseId: "declare-charges",
        opponentOnly: true,
        description: "Can't choose Flee as a charge reaction (if majority).",
      },
    ],
    fight: { fearless: true },
  },
  {
    id: "magic resistance",
    displayName: "Magic Resistance",
    param: "mr",
    description:
      "Enemy casting rolls targeting this unit suffer -X penalty. Does not stack (use highest).",
    phases: [],
  },
  {
    id: "requires two hands",
    displayName: "Requires Two Hands",
    phases: [],
    description:
      "Cannot use a shield in combat. Shield still protects against shooting/magic.",
  },
  {
    id: "horde",
    displayName: "Horde",
    phases: [],
    description: "Max Rank Bonus increased by 1.",
  },
  {
    id: "warband",
    displayName: "Warband",
    description:
      "Ld bonus = current Rank Bonus (max Ld 10). May re-roll Charge rolls. Bonus does not apply to Restraint or Impetuous tests.",
    phases: [
      { subPhaseId: "declare-charges", yourTurnOnly: true },
      "choose-fight",
    ],
    fight: { warband: true },
  },
  {
    id: "levies",
    displayName: "Levies",
    // rallying (no Hold Your Ground) and Break tests (no General, no BSB;
    // other units ignore their rout for Panic)
    phases: [
      { subPhaseId: "command", yourTurnOnly: true },
      { subPhaseId: "rally", yourTurnOnly: true },
      "choose-fight",
    ],
    description:
      "Cannot benefit from Inspiring Presence or Hold your Ground. Other units ignore this unit's rout for Panic.",
    fight: { leaderless: true },
  },
  {
    id: "mercenaries",
    displayName: "Mercenaries",
    phases: [
      { subPhaseId: "command", yourTurnOnly: true },
      { subPhaseId: "rally", yourTurnOnly: true },
      "choose-fight",
    ],
    description:
      "Cannot benefit from Inspiring Presence or Hold your Ground. Cannot be joined by characters from a different army list.",
    fight: { leaderless: true },
  },
  {
    id: "clumsy",
    displayName: "Clumsy",
    joining: "unit",
    phases: [],
    description:
      "Monstrous infantry and cavalry: a unit with this rule can only be joined by a character that also has it.",
  },
  {
    id: "churning wheels",
    displayName: "Churning Wheels",
    joining: "unit",
    phases: [],
    description:
      "Light chariots: a unit with this rule can only be joined by a character that also has it.",
  },
  {
    id: "loner",
    displayName: "Loner",
    joining: "both",
    phases: [],
    description:
      "Cannot be General. Cannot join a unit without Loner, and vice versa.",
  },
  {
    id: "veteran",
    displayName: "Veteran",
    phases: [
      "rally",
      "remaining-moves",
      {
        subPhaseId: "shoot",
        description:
          "If majority, unit may re-roll failed Leadership tests (not Break tests).",
        opponentOnly: true,
      },
      "choose-fight",
    ],
    description:
      "If majority, unit may re-roll failed Leadership tests (not Break tests).",
    fight: { rerollFear: true },
  },
  {
    id: "chariot runners",
    displayName: "Chariot Runners",
    phases: [],
    description:
      'Friendly chariots can draw LoS over/through and move through this unit (Skirmish formation). Unit coherency extends to friendly chariots within 1".',
  },
  {
    id: "detachment",
    displayName: "Detachment",
    phases: [],
    description:
      "Unit can be fielded as a detachment alongside a parent regiment.",
  },
  {
    id: "regimental unit",
    displayName: "Regimental Unit",
    phases: [],
    description: "Unit can be accompanied by detachments.",
  },
  {
    id: "motley crew",
    displayName: "Motley Crew",
    phases: [
      {
        subPhaseId: "shoot",
        opponentOnly: true,
        description:
          "Shot at: use the armour of the majority of the unit. Remove casualties as equally as possible between its different models.",
      },
      {
        subPhaseId: "choose-fight",
        description:
          "Roll a batch of dice for each kind of model, in Initiative order. Use the armour of the majority of the fighting rank, and remove casualties from among them.",
      },
    ],
    description:
      "The unit may mix differently equipped models, or models of different types. Each kind rolls its own batch of dice, in Initiative order. Armour: the majority's (of the fighting rank in combat, of the unit against shooting). Casualties: split as equally as possible against shooting; from the fighting rank's majority in combat.",
    fight: "none",
  },
  {
    id: "monster handlers",
    displayName: "Monster Handlers",
    phases: ["choose-fight"],
    description:
      "If the monster suffers an unsaved wound, roll a D6. On a roll of 1-4 the monster loses a Wound, but on a roll of 5+ one of the handlers is removed instead.",
  },
  {
    id: "howdah",
    displayName: "Howdah",
    mountKind: "howdah",
    phases: [],
    description:
      "Split profile (as chariots) and Firing Platform rules. Otherwise treated as a behemoth.",
  },
  {
    id: "martial prowess",
    displayName: "Martial Prowess",
    description:
      "+1 Weapon Skill in the first round of combat. Can make supporting attacks to its flank or rear, as well as its front.",
    phases: ["choose-fight"],
    fight: { ws: 1 },
  },
  {
    id: "ogre charge",
    displayName: "Ogre Charge",
    description:
      "The AP of any Impact Hits caused by this model (not its mount) is improved by the current Rank Bonus of its unit.",
    phases: ["choose-fight"],
  },
  {
    id: "belly flop",
    displayName: "Belly Flop",
    description:
      "Place a 3\" blast template over the target unit centre. Models underneath suffer a hit at this model's Strength with AP -2.",
    phases: ["choose-fight"],
  },
  {
    id: "giant attacks",
    displayName: "Giant Attacks",
    phases: [
      {
        subPhaseId: "choose-fight",
        description: "Instead of normal attacks, roll a D6:",
        table: {
          dice: "D6",
          rows: [
            {
              roll: "1",
              result: "'Eadbutt",
              effect: "D3+1 wounds, no armour or regeneration saves.",
            },
            {
              roll: "2",
              result: "Belly Flop",
              effect: '3" blast, Strength, AP -2.',
            },
            {
              roll: "3-4",
              result: "Mighty Swing",
              effect: "D6+1 attacks, S+1, AP -2.",
            },
            {
              roll: "5",
              result: "Thump with Club",
              effect: "One model, S+4, AP -4, Multiple Wounds (D6).",
            },
            {
              roll: "6",
              result: "Jump Up and Down",
              effect: "D6+1 hits, no armour saves allowed.",
            },
          ],
        },
      },
    ],
  },
  {
    id: "pick up and",
    displayName: "Pick Up And...",
    aliases: ["pick up and...", "pick up and…"],
    description:
      "Instead of normal attacks vs infantry/heavy infantry: target makes Initiative test. Fail = one model removed as casualty. Then roll D6: 4+ = repeat. 1-3 = stop.",
    phases: ["choose-fight"],
  },
  {
    id: "aspect of the hound",
    displayName: "Aspect of the Hound",
    description:
      "The character and their unit may re-roll any To Hit rolls of a natural 1 during the Combat phase.",
    phases: ["choose-fight"],
  },
  {
    id: "aspect of the bear",
    displayName: "Aspect of the Bear",
    description: "+1 Strength and +1 Toughness. Infantry or cavalry only.",
    phases: ["choose-fight"],
  },
  {
    id: "aspect of the boar",
    displayName: "Aspect of the Boar",
    description:
      "Impact Hits (1). Weapon AP improves by 1 on a turn in which the character charged.",
    phases: ["choose-fight"],
  },
  {
    id: "aspect of the cat",
    displayName: "Aspect of the Cat",
    description:
      "Armour Bane (1). May re-roll failed To Hit rolls during a challenge.",
    phases: ["choose-fight"],
  },
  {
    id: "ensorcelled weapons",
    displayName: "Ensorcelled Weapons",
    // a single non-magical hand weapon becomes this weapon
    handWeaponBecomes: "ensorcelled weapon",
    description:
      "A single non-magical hand weapon has Magical Attacks and AP -1. Not with two hand weapons or other weapons; not the mount.",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "chaos armour",
    displayName: "Chaos Armour",
    wardInBrackets: true,
    description:
      "Ward save shown in brackets (Daemons of Chaos: 4+). A Wizard with this rule may wear armour without penalty.",
    phases: [],
    ward: "4+",
  },
  {
    id: "root eruption",
    displayName: "Root Eruption",
    description:
      'Root eruption shoots like a stone thrower (Bombardment) with the blast template shown (3" Gargantuan Treeman, 5" Gargantuan Treeman Ancient). On a Misfire this model loses a single Wound instead of rolling on a Misfire table. Multiple Wounds (D3+1) applies only to a model under the template\'s central hole.',
    phases: ["shoot"],
    yourTurnOnly: true,
  },
  {
    id: "dispersed formation",
    displayName: "Dispersed Formation",
    aliases: ["dispersed formation,"],
    frontArcOnly: true,
    description:
      'Skirmish coherency is 3" (not 1"). Unlike other Skirmishers, has a 90° front vision arc, not 360°.',
    phases: [],
  },
  {
    id: "grinding wheels",
    displayName: "Grinding Wheels",
    description:
      "Stomp Attacks have AP -2 (not against Behemoths). Treats low linear obstacles as open terrain.",
    phases: ["remaining-moves", "choose-fight"],
  },
  {
    id: "immovable object",
    displayName: "Immovable Object",
    description:
      "Cannot be moved by its crew in Remaining Moves once deployed. May still pivot freely and make follow-up moves.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "an unholy union",
    displayName: "An Unholy Union",
    description:
      'Within 6" of a friendly Beastmen unit, Warriors of Chaos units (not characters) re-roll To Hit rolls of a natural 1; within 6" of a Warriors of Chaos unit, Beastmen units (not characters) re-roll To Wound rolls of a natural 1. Within 6" of a unit from the other list: -1 to Flee rolls. Not characters or units in both lists.',
    phases: ["choose-fight", "declare-charges"],
  },
  {
    id: "untrusting allies",
    displayName: "Untrusting Allies",
    description:
      "Warriors of Chaos and Beastmen characters cannot join each other's units (nor Chaos Cultists), and units cannot use the Leadership of the other list's characters.",
    phases: [],
  },
  {
    id: "for the dark gods!",
    oncePerGame: "general",
    displayName: '"For the Dark Gods!"',
    aliases: ['"for the dark gods!"', "for the dark gods"],
    description:
      "A character who kills their opponent in a challenge must roll on the Gaze of the Gods table. Once per game, your General may re-roll the D6 on that table.",
    phases: ["choose-fight"],
    gazeWhen: { character: "Challenge won?" },
    fight: "none",
  },
  {
    id: "chaos rewards",
    displayName: "Chaos Rewards",
    rewards: {
      units: ["champion-of-ruin", "chieftain-of-ruin"],
      rolls: 3,
      bought: "Chaos Rewards",
    },
    description:
      "Narrative play: after sharing muster lists, roll 2D6 three times (plus any bought rolls) for each Champion or Chieftain of Ruin.",
    phases: [
      {
        subPhaseId: "deployment",
        description:
          "Narrative play: after sharing muster lists, roll 2D6 three times (plus any bought rolls) for each Champion or Chieftain of Ruin.",
        table: {
          dice: "2D6",
          rows: [
            {
              roll: "2",
              result: "Curse of Ambition: Stupidity (or -1 Ld)",
              reward: { rules: ["Stupidity"], again: "Ld" },
            },
            {
              roll: "3",
              result: "Flare of Anger: Impetuous (or -1 Ld for its test)",
              reward: { rules: ["Impetuous"], again: "Impetuous test" },
            },
            {
              roll: "4",
              result: "Deadly Precision: weapons' AP +D3 in combat",
              reward: { d3: "AP", once: true },
            },
            {
              roll: "5",
              result: "Grisly Fortitude: +1 Wounds",
              reward: { statMods: { W: 1 } },
            },
            {
              roll: "6",
              result: "Dark Executioner: +1 WS",
              reward: { statMods: { WS: 1 } },
            },
            {
              roll: "7",
              result: "Daemonic Swiftness: +1 Initiative",
              reward: { statMods: { I: 1 } },
            },
            {
              roll: "8",
              result: "Unchecked Fury: Hatred (all enemies)",
              reward: { rules: ["Hatred (all enemies)"], once: true },
            },
            {
              roll: "9",
              result: "Iron Fortitude: +1 Toughness (max 7)",
              reward: { statMods: { T: 1 }, max: { T: 7 } },
            },
            {
              roll: "10",
              result: "Strength of Chaos: +1 Strength",
              reward: { statMods: { S: 1 } },
            },
            {
              roll: "11",
              result:
                "Ruinous Blessings: Regeneration (5+), or improve it by 1",
              reward: { rules: ["Regeneration (5+)"], again: "Regeneration" },
            },
            {
              roll: "12",
              result: "Champion of the Gods: +D3 Attacks (max 7), +1 Ld",
              reward: { d3: "A", statMods: { Ld: 1 }, max: { A: 7 } },
            },
          ],
        },
      },
    ],
  },
  {
    id: "flee to safety",
    displayName: "Flee To Safety",
    description:
      "A baggage cart that touches or crosses the board edge in the opponent's deployment zone is removed from play but not destroyed.",
    phases: ["remaining-moves"],
    yourTurnOnly: true,
  },
  {
    id: "non-combatant",
    displayName: "Non-Combatant",
    description:
      "Cannot charge, pursue, overrun or follow up, and cannot use the General's Inspiring Presence or a Battle Standard's Hold Your Ground.",
    phases: ["declare-charges", "choose-fight"],
  },
  {
    id: "razor tusks",
    displayName: "Razor Tusks",
    description:
      "In a turn it charged, the AP of its tusks (hand weapon) improves by 1. Not the chariot or crew.",
    phases: ["choose-fight"],
  },
  {
    id: "crown of antlers",
    displayName: "Crown of Antlers",
    description:
      "Impact Hits caused by this model have Armour Bane (1) and AP -1.",
    phases: ["choose-fight"],
  },
  {
    id: "resolute",
    displayName: "Resolute",
    description: "-1 to Flee rolls and Pursuit rolls (minimum 1).",
    phases: ["choose-fight"],
    fight: "none",
  },
  {
    id: "gaze of the gods",
    displayName: "Gaze of the Gods",
    phases: [
      {
        subPhaseId: "command",
        yourTurnOnly: true,
        description:
          "May roll on the Gaze of the Gods table. Applies to the Champion only, not any mount:",
        table: {
          dice: "D6",
          rows: [
            {
              roll: "1",
              result: "Damned by Chaos",
              reward: { rules: ["Stupidity"], again: "Ld" },
              effect:
                "Gains Stupidity for the remainder of the game. If already affected, suffers -1 Leadership (minimum 2).",
            },
            {
              roll: "2",
              result: "Unnatural Quickness",
              reward: { statMods: { I: 1 }, until: "next-start" },
              effect:
                "+1 Initiative until the next Start of Turn sub-phase (maximum 10).",
            },
            {
              roll: "3",
              result: "Iron Skin",
              reward: { statMods: { T: 1 }, until: "next-start" },
              effect:
                "+1 Toughness until the next Start of Turn sub-phase (maximum 10).",
            },
            {
              roll: "4",
              result: "Murderous Mutation",
              reward: { statMods: { WS: 1 } },
              effect:
                "+1 Weapon Skill for the remainder of the game (maximum 10).",
            },
            {
              roll: "5",
              result: "Dark Fury",
              reward: { statMods: { A: 1 } },
              effect: "+1 Attacks for the remainder of the game (maximum 10).",
            },
            {
              roll: "6",
              result: "Apotheosis",
              reward: { statMods: { S: 1, Ld: 1 } },
              effect:
                "+1 Strength and +1 Leadership for the remainder of the game (maximum 10).",
            },
          ],
        },
      },
    ],
  },
  {
    id: "indomitable",
    displayName: "Indomitable",
    description:
      "Reduce the wounds suffered from Unstable by the number in brackets. Not cumulative: a unit uses the highest Indomitable value among its models.",
    // at Choose & Fight: Undead armies skip the Break Test step
    phases: ["choose-fight"],
    fight: { steadies: "param" },
  },

  // ─── Weapon rules (opened from a weapon on the Shooting Units panel) ───
  {
    id: "armour bane",
    displayName: "Armour Bane",
    description:
      "On a natural 6 To Wound, the weapon's AP improves by X: with Armour Bane (1), an AP of - counts as -1 for that wound's Armour Save.",
    phases: [],
    combatCard: true,
    fight: { onSix: { ap: "param" } },
  },
  {
    id: "cannon fire",
    displayName: "Cannon Fire",
    phases: [],
    description:
      "1. Choose a target point within line of sight and maximum range. 2. Roll an Artillery dice: Misfire = Misfire table; a number moves the point that many inches directly away from the cannon (the strike point). 3. Bounce: roll another Artillery dice (Misfire: it buries itself); the ball bounces that far, directly away from the cannon. 4. Models under the strike point or the bounce are hit, at most one per rank (front/rear) or per file (flank) of a unit. 5. It stops at a monstrous creature, behemoth, hill, impassable terrain or high obstacle.",
  },
  {
    id: "bombardment",
    displayName: "Bombardment",
    phases: [],
    description:
      "1. Place the blast template's hole over the centre of an enemy unit in sight, between minimum and maximum range. 2. Roll an Artillery dice and a Scatter dice: Misfire = Misfire table; Hit! = on target; an arrow moves the template the Artillery dice roll that way. 3. Models under the template are hit; the one under the central hole takes the higher S and AP in brackets.",
  },
  {
    // every Bombardment weapon has it (data/weapons.js lists it)
    id: "indirect fire",
    displayName: "Indirect Fire",
    phases: [],
    description:
      "A Bombardment weapon may shoot at a unit it has no line of sight to: declare it before the shot; otherwise it is a normal shot. An arrow on the Scatter dice scatters as normal. A Hit! is not on target: the template moves the small arrow's way, the Artillery dice roll minus the crew's BS (minimum 0) in inches.",
  },
  {
    id: "we're not paid to fight",
    displayName: "We're Not Paid to Fight",
    // shown on every war machine's combat card (Choose & Fight)
    phases: [],
    description:
      "If a war machine Breaks and flees from combat, its crew abandon it: the model is destroyed and removed from play. A war machine that loses a round of combat may still Fall Back in Good Order or Give Ground as normal.",
  },
  // ─── A unit's command group (its combat card's Command line) ───
  {
    id: "champion",
    displayName: "Champion",
    phases: [],
    description:
      "Fights with their own profile, and may issue and accept challenges. Not removed as a casualty by shooting or in combat unless they're the last model, attacks are directed at them (in base contact, in combat), or they're under a template; then replaced by a rank and file model. When shot, a 2+ \"Look Out, Sir!\" with five or more rank and file.",
  },
  {
    id: "standard bearer",
    displayName: "Standard Bearer",
    phases: [],
    description:
      "+1 combat result. The standard is taken as a trophy if the unit is destroyed in combat or run down whilst fleeing. Another model takes it up when its bearer falls, so it goes only with the unit's last models (before the champion).",
  },
  // ─── A musician's rules (the 🎺 on a unit opens the one for the step) ───
  {
    id: "steadying rhythm",
    displayName: "Steadying Rhythm",
    phases: [],
    description:
      "If a fleeing unit contains a musician, it may apply a +1 modifier to its Leadership whenever it attempts to rally, up to a maximum of Leadership 10.",
  },
  {
    id: "quick time",
    displayName: "Quick Time",
    phases: [],
    description:
      'Should a unit that contains a musician wish to march whilst within 8" of an enemy unit, it may apply a +1 modifier to its Leadership, up to a maximum of Leadership 10, when making its Leadership test.',
  },
  {
    id: "onwards to victory",
    displayName: "Onwards to Victory!",
    phases: [],
    description:
      "If the combat result is a draw, the side with a musician in the front rank of one or more of its units claims +1 combat result point. If both sides have one, they cancel out and neither claims it.",
  },
  // ─── From the rules index: rules the app had no text for ───
  {
    id: "impact hits",
    displayName: "Impact Hits",
    phases: ["choose-fight"],
    description:
      "Only a charging model that moved 3\" or more and is in base contact. Resolved against the charged unit when the combat is chosen, before challenges. They hit automatically, at the model's unmodified Strength.",
    fight: "none",
  },
  {
    id: "thunderstomp",
    displayName: "Thunderstomp",
    phases: ["choose-fight"],
    description:
      "Behemoths: Stomp Attacks have AP -2. Not against another monster (monstrous creature or behemoth), too big to be stomped on effectively.",
  },
  {
    id: "scythed wheels",
    displayName: "Scythed Wheels",
    phases: ["choose-fight"],
    description: "Heavy chariots: Impact Hits have AP -2.",
  },
  {
    id: "stomp attacks",
    displayName: "Stomp Attacks",
    phases: ["choose-fight"],
    description:
      "Only a model in base contact with the enemy. Made last, after all other attacks (even Initiative 1). They hit automatically, at the model's unmodified Strength.",
    fight: "none",
  },
  {
    id: "big 'uns",
    displayName: "Big 'Uns",
    phases: ["choose-fight"],
    description: "When engaged in combat, +1 Strength and Armour Bane (1).",
    fight: { s: 1, onSix: { ap: 1 } },
  },
  {
    id: "implacable defence",
    displayName: "Implacable Defence",
    phases: ["choose-fight"],
    description:
      "In Close Order and using shields, the unit may choose not to Give Ground when it loses a round of combat, unless the winning side's Unit Strength is more than twice its own.",
  },
  {
    id: "ogre loader",
    displayName: "Ogre Loader",
    aliases: ["mercenary crew"],
    phases: [
      { subPhaseId: "remaining-moves", yourTurnOnly: true },
      "choose-fight",
    ],
    description:
      "An extra Ogre crew member who can't leave the war machine: its crew gain +1 Movement and Stubborn.",
    grantsRules: ["Mercenary Crew", "Enough for Everyone", "Stubborn"],
  },
  {
    id: "arcane bodkins",
    displayName: "Arcane Bodkins",
    phases: [{ subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      "Armour offers no protection against these arrows: an Asrai longbow with Arcane Bodkins has AP -2.",
  },
  {
    id: "sepulchral animus",
    displayName: "Sepulchral Animus",
    magic: true,
    phases: ["conjuration", { subPhaseId: "shoot", yourTurnOnly: true }],
    description:
      "Once per turn, before a Casting roll, a Liche Priest may nominate a friendly Nehekharan Undead swarm, monstrous infantry, monstrous cavalry, monstrous creature or behemoth within Command range: it loses a Wound, and the Casting roll gets +1 (a natural double 1 still fails).",
  },
  {
    id: "crown of horns",
    displayName: "Crown of Horns",
    phases: ["choose-fight"],
    description: "The Longma's horns: Armour Bane (1).",
  },
  // ─── From Battle Builder's rules (data-completeness gaps) ───
  {
    id: "feint & dodge",
    oncePerGame: true,
    displayName: "Feint & Dodge",
    phases: ["choose-fight"],
    description:
      "Once per game, when an enemy model directs its attacks against a model with this special rule, you may make that enemy model re-roll its successful rolls To Hit.",
  },
  {
    id: "noble disdain",
    displayName: "Noble Disdain",
    phases: ["choose-fight", { subPhaseId: "shoot", opponentOnly: true }],
    description:
      'A model with this special rule whose troop type is Cavalry does not have to make a Panic test when a friendly unit whose troop type is infantry is destroyed whilst within 6" of it, or when it is fled through by a friendly unit whose troop type is infantry.',
    fight: "none",
  },
  {
    id: "phalanx",
    displayName: "Phalanx",
    phases: ["remaining-moves", "choose-fight"],
    description:
      "A Close Order unit in which the majority of models have this special rule is considered to be in Combat Order rather than Marching Column even if it is deeper than it is wide, provided it contains enough models per rank to claim a rank bonus. Whilst such a unit is deeper than it is wide it can claim a rank bonus and can perform a charge move, but cannot march at triple its Movement characteristic. In addition, should such a unit be charged by an enemy unit with the First Charge special rule, it does not become Disrupted. If a unit with this special rule wishes to adopt Marching Column and march at triple its Movement characteristic, it must be deeper than it is wide and contain fewer models per rank than it requires to claim a rank bonus.",
  },
  {
    id: "tilean stoicism",
    displayName: "Tilean Stoicism",
    phases: ["choose-fight"],
    description:
      "Should a character with this special rule join a unit prior to making their first Break Test of the game (i.e., whilst Stubborn), that unit gains the Stubborn special rule. However, should the character leave a unit they have joined for any reason prior to making their first Break Test of the game, that unit immediately loses the Stubborn special rule.",
  },
];

export default RULES;
