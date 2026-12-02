/** The turn: each phase and its steps, in order. @type {import("./types").Phase[]} */
export const PHASES = [
  {
    id: "strategy",
    name: "Strategy Phase",
    colour: "wh-phase-strategy",
    subPhases: [
      {
        id: "start-of-turn",
        name: "Start of Turn",
        rules: [
          "Units with special actions triggered at the start of a turn perform them now, in an order chosen by the active player.",
          "Scenario-specific tests and victory condition checks occur here.",
          "Housekeeping: remove stray casualties, errant dice, other detritus.",
          "Players may ask opponents clarifying questions about special rules and magic items.",
        ],
      },
      {
        id: "command",
        name: "Command",
        rules: [
          "Characters with Command sub-phase special rules activate them now.",
          "Select one non-fleeing model with a Command ability, announce the special rule and affected unit(s), make any required tests.",
          "Repeat for all eligible models.",
          "A model can only use a given special rule once per Command sub-phase (unless stated otherwise).",
        ],
      },
      {
        id: "conjuration",
        name: "Conjuration",
        rules: [
          "Wizards cast Enchantment spells (buffs for friendly units) and Hex spells (debuffs on enemies).",
          "Select one non-fleeing Wizard, attempt to cast. If successful, the inactive player may attempt to dispel.",
          "Repeat for all Wizards in the army.",
          "Enchantment and Hex spells only \u2014 Magic Missiles and Magical Vortexes are cast in the Shooting phase.",
        ],
        showCasters: true,
      },
      {
        id: "rally",
        name: "Rally Fleeing Troops",
        rules: [
          "Test each fleeing unit against its Leadership (roll 2D6, must roll equal to or under Ld).",
          "Passed: unit rallies, may perform a free reform. Cannot charge this turn; counts as having moved for shooting.",
          "Failed: unit continues fleeing (will flee during Movement phase).",
          "Natural 12 always fails. Natural 2 always passes.",
          "Insurmountable Losses: units below 50% strength suffer \u22121 Ld for rallying; below 25% can only pass on a natural double 1.",
        ],
      },
    ],
  },
  {
    id: "movement",
    name: "Movement Phase",
    colour: "wh-phase-movement",
    subPhases: [
      {
        id: "declare-charges",
        name: "Declare Charges & Charge Reactions",
        rules: [
          "Declare charging units one at a time, specifying the enemy charge target.",
          "At least one model in the unit must have line of sight to the target; target must be at least partially within the front arc.",
          "Players may measure distances before declaring charges.",
          "Inactive player declares charge reactions for each targeted unit:",
          "\u2022 Hold \u2014 defensive stance, no movement.",
          "\u2022 Stand & Shoot \u2014 fire at the chargers before contact.",
          "\u2022 Flee \u2014 the charged unit flees from the chargers.",
        ],
      },
      {
        id: "compulsory-moves",
        name: "Compulsory Moves",
        pinnedRule:
          "A unit that failed to rally keeps fleeing: it moves its flee distance straight ahead, the way it is facing, continuing along its previous path (not away from the nearest enemy).",
        rules: [
          "Units that must move (e.g. fleeing units) do so now.",
          "No player discretion \u2014 these movements are mandatory.",
        ],
      },
      {
        id: "remaining-moves",
        name: "Remaining Moves",
        rules: [
          "Move units that haven\u2019t yet moved this phase.",
          "Units that charged, are fleeing, or moved during Compulsory Moves cannot move again.",
          "Conveyance spells may be cast during this sub-phase.",
          "Units can march (double move) but cannot shoot this turn if they do.",
        ],
        pinnedRule:
          "Enemy Sighted: if a unit attempts to march within 8\u201d of an enemy (not fleeing), it must pass a Leadership test or fail to march (but may move normally). Still counts as having marched. A unit with a musician (\u{1F3BA}) adds +1 to its Leadership for this test, up to 10 (Quick Time).",
      },
    ],
  },
  {
    id: "shooting",
    name: "Shooting Phase",
    colour: "wh-phase-shooting",
    subPhases: [
      {
        id: "shoot",
        name: "Resolve Shooting",
        rules: [
          "Select a shooting unit, check range and line of sight, declare target.",
          "Cannot shoot: units that charged or marched, engaged in combat, or fleeing.",
          "Roll To Hit (BS-based). Modifiers: long range (\u22121), moving (\u22121), cover, etc. Natural 1 misses, natural 6 hits.",
          "Roll To Wound (S vs T). Defender makes Armour Save (modified by AP), then Ward save.",
          "Magic Missiles are also cast during this phase.",
          "Each unsaved wound removes one Wound from the target unit.",
          "Models reduced to zero Wounds are removed as casualties.",
          "If 25% or more of a unit\u2019s starting strength is killed in one phase, it must take a Panic test (Ld on 2D6).",
          "Failed Panic test: unit flees.",
        ],
        showShooting: true,
      },
      {
        id: "reserve-moves",
        name: "Reserve Moves",
        rules: ["Units with reserve move can move now"],
      },
    ],
  },
  {
    id: "combat",
    name: "Combat Phase",
    colour: "wh-phase-combat",
    subPhases: [
      {
        id: "choose-fight",
        name: "Choose & Fight Combat",
        // Calculate Combat Result, Break Test and Follow Up & Pursuit
        // happen on this step too: rules and items tagged with those ids
        // show here
        merges: ["combat-result", "break-test", "pursuit"],
        rules: [
          "Active player picks a combat to resolve.",
          "Models fight in Initiative order (highest first).",
          "Each model makes its attacks, rolling To Hit (WS vs WS) then To Wound (S vs T).",
          "Defender makes Armour and Ward saves, then remove casualties.",
          "Regeneration: roll each wound from Multiple Wounds separately.",
          "All engaged models must fight \u2014 no opting out.",
          "Combat result \u2014 each side totals:",
          "\u2022 Wounds caused (unsaved)",
          "\u2022 Overkill caused (unsaved) max +5",
          "\u2022 Rank bonus (up to +3 for additional ranks)",
          "\u2022 Standard bearer +1, Battle Standard +1",
          "\u2022 Flank +1, Rear +2 charge bonus",
          "\u2022 High ground +1",
          "\u2022 Close order +1",
          "\u2022 Massed Infantry +1 if higher Unit Strength",
          "The side with the higher total wins the combat.",
          "Break test \u2014 each unit on the losing side rolls 2D6 vs Ld (modified by the combat result difference):",
          '\u2022 Gives Ground: modified roll \u2264 Ld (or natural double 1) \u2014 moves 2" back, maintains formation.',
          "\u2022 Falls Back in Good Order: natural roll \u2264 Ld but modified roll > Ld \u2014 controlled retreat, auto-rallies.",
          "\u2022 Breaks and Flees: natural roll > Ld \u2014 unit routs and flees.",
          "Follow up & pursuit \u2014 winning units may:",
          "\u2022 Follow up an enemy that Gives Ground.",
          "\u2022 Pursue an enemy that Falls Back in Good Order or Breaks.",
          "\u2022 Restrain from pursuit (requires Ld test).",
          "Pursuing into a fleeing unit destroys it.",
        ],
      },
    ],
  },
  {
    id: "scoring",
    name: "Scoring Phase",
    colour: "wh-phase-scoring",
    subPhases: [
      {
        id: "scoring",
        name: "Scoring",
        rules: ["Score objectives"],
      },
    ],
  },
];

/** @typedef {{ phase: import("./types").Phase, subPhase: import("./types").Step }} PhaseStep */

/** @type {PhaseStep[] | undefined} */
let _allSubPhases;
/**
 * Every step of the turn, in order, with its phase
 * @returns {PhaseStep[]}
 */
export function getAllSubPhases() {
  if (_allSubPhases) return _allSubPhases;
  /** @type {PhaseStep[]} */
  const result = [];
  for (const phase of PHASES) {
    for (const sub of phase.subPhases) {
      result.push({ phase, subPhase: sub });
    }
  }
  _allSubPhases = result;
  return result;
}

/**
 * A step's index among every step of the turn (or a step merged into it),
 * -1 if there's none
 * @param {string} phaseId
 * @param {string} subPhaseId
 */
export function subPhaseToIndex(phaseId, subPhaseId) {
  return getAllSubPhases().findIndex(
    (s) =>
      s.phase.id === phaseId &&
      (s.subPhase.id === subPhaseId ||
        /** @type {string[]} */ (s.subPhase.merges || []).includes(subPhaseId)),
  );
}

/**
 * The ids a step covers: its own and those of steps merged into it
 * ("choose-fight" also covers "combat-result" and "break-test").
 * @param {string | null} subPhaseId
 * @returns {import("./types").SubPhaseId[]}
 */
export function subPhaseIdsFor(subPhaseId) {
  if (!subPhaseId) return [];
  const step = getAllSubPhases().find((s) => s.subPhase.id === subPhaseId);
  return /** @type {import("./types").SubPhaseId[]} */ ([
    subPhaseId,
    ...(step?.subPhase.merges || []),
  ]);
}
