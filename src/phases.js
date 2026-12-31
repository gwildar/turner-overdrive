/** The turn: each phase and its steps, in order. @type {import("./types").Phase[]} */
export const PHASES = [
  {
    id: "strategy",
    name: "Strategy Phase",
    colour: "wh-phase-strategy",
    subPhases: [
      {
        id: "start-of-turn",
        // shown when there's something to do (no empty first step)
        shownWhen: {
          scenario: "specialFeatures",
          stepRules: true,
          items: true,
          animusLost: true,
        },
        panels: [
          { id: "special-features", when: { scenario: "specialFeatures" } },
          { id: "start-of-turn-rolls" },
          { id: "undead-tests" },
          { id: "units" },
        ],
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
        shownWhen: {
          stepRules: true,
          commandBuffs: true,
          unitsWithField: "rallyLeadership",
          items: true,
        },
        panels: [
          { id: "command-abilities" },
          {
            id: "rally-leadership",
            when: { unitsWithField: "rallyLeadership" },
          },
          { id: "units-regrowing-wounds" },
        ],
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
        panels: [{ id: "spells" }, { id: "units" }],
        name: "Conjuration",
        rules: [
          "Wizards cast Enchantment spells (buffs for friendly units) and Hex spells (debuffs on enemies).",
          "Select one non-fleeing Wizard, attempt to cast. If successful, the inactive player may attempt to dispel.",
          "Repeat for all Wizards in the army.",
          "Enchantment and Hex spells only \u2014 Magic Missiles and Magical Vortexes are cast in the Shooting phase.",
        ],
      },
      {
        id: "rally",
        panels: [{ id: "rally-leadership" }, { id: "units" }],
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
        panels: [{ id: "charge" }, { id: "units" }],
        name: "Declare Charges & Charge Reactions",
        rules: [
          "Declare charging units one at a time, specifying the enemy charge target.",
          "At least one model in the unit must have line of sight to the target; target must be at least partially within the front arc.",
          "Players may measure distances before declaring charges.",
          "Inactive player declares charge reactions for each targeted unit:",
          "\u2022 Hold \u2014 defensive stance, no movement.",
          "\u2022 Stand & Shoot \u2014 fire at the chargers before contact.",
          "\u2022 Flee \u2014 the charged unit flees from the chargers.",
          "Then move the chargers one at a time, in an order the active player chooses.",
        ],
      },
      {
        id: "compulsory-moves",
        panels: [{ id: "random-movers" }, { id: "flee" }, { id: "units" }],
        name: "Compulsory Moves",
        pinnedRule:
          'A unit that failed to rally keeps fleeing: it moves 2D6" straight ahead, the way it is facing, continuing along its previous path (not away from the nearest enemy).',
        rules: [
          "Units that must move (e.g. fleeing units) do so now.",
          "No player discretion \u2014 these movements are mandatory.",
        ],
      },
      {
        id: "remaining-moves",
        panels: [
          { id: "conveyance" },
          { id: "movement-stats" },
          { id: "units" },
        ],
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
        panels: [
          { id: "missiles-and-vortices" },
          { id: "shooting" },
          { id: "units" },
        ],
        name: "Resolve Shooting",
        rules: [
          "Select a shooting unit, check range and line of sight, declare target.",
          "Cannot shoot: units that charged or marched, engaged in combat, or fleeing.",
          "Roll To Hit (BS-based). Modifiers: moving (\u22121), long range (\u22121), Stand & Shoot (\u22121), partial cover (\u22121), full cover (\u22122). A natural 1 always misses.",
          "Roll To Wound (S vs T). Defender makes Armour Save (modified by AP), then Ward save.",
          "Magic Missiles are also cast during this phase.",
          "Each unsaved wound removes one Wound from the target unit.",
          "Models reduced to zero Wounds are removed as casualties.",
          "A unit that loses more than 25% of the models it had at the start of the phase must take a Panic test (Ld on 2D6).",
          "Failed Panic test: if more than half the unit\u2019s models from the start of the battle remain, it Falls Back in Good Order; otherwise it flees.",
        ],
      },
      {
        id: "reserve-moves",
        shownWhen: { unitsWithField: "reserveMove" },
        panels: [{ id: "reserve-move" }, { id: "units" }],
        name: "Reserve Moves",
        rules: [
          "Units with the Reserve Move special rule that didn\u2019t charge, march or flee this turn may move now.",
          "They move normally and may manoeuvre, but cannot march.",
        ],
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
        panels: [{ id: "combat-weapons" }, { id: "units" }],
        name: "Choose & Fight Combat",
        rules: [
          "Active player picks a combat to resolve.",
          "Models fight in Initiative order (highest first).",
          "Each model makes its attacks, rolling To Hit (WS vs WS) then To Wound (S vs T).",
          "Defender makes Armour and Ward saves, then remove casualties.",
          "Regeneration: roll for each Wound lost (each Wound from Multiple Wounds separately). Regenerated Wounds still count for combat result.",
          "All engaged models must fight \u2014 no opting out.",
          "Combat result \u2014 each side totals:",
          "\u2022 Wounds caused (unsaved)",
          "\u2022 Overkill (challenges only): +1 per excess wound, max +5",
          "\u2022 Rank bonus: +1 per rank behind the first, max set by troop type (none if Disrupted)",
          "\u2022 Standard bearer +1, Battle Standard +1",
          "\u2022 Engaged with the enemy\u2019s flank +1, rear +2",
          "\u2022 High ground (fighting rank higher than the enemy\u2019s) +1",
          "\u2022 Close Order formation in Combat Order +1",
          "\u2022 Massed Infantry +1 if higher Unit Strength",
          "The side with the higher total wins the combat. A side wiped out loses; a draw means no Break tests.",
          "Break test \u2014 each unit on the losing side rolls 2D6 vs Ld (modified by the combat result difference):",
          '\u2022 Gives Ground: modified roll \u2264 Ld (or natural double 1) \u2014 moves 2" back, maintains formation.',
          "\u2022 Falls Back in Good Order: natural roll \u2264 Ld but modified roll > Ld \u2014 moves away from the winning unit with the highest Unit Strength. Breaks instead if the winners\u2019 Unit Strength is more than twice the losers\u2019.",
          "\u2022 Breaks and Flees: natural roll > Ld \u2014 flees directly away from the winning unit with the highest Unit Strength.",
          "Follow up & pursuit \u2014 winning units may:",
          "\u2022 Follow up an enemy that Gives Ground.",
          "\u2022 Pursue an enemy that Falls Back in Good Order or Breaks.",
          "\u2022 Restrain from pursuit (requires Ld test).",
          "A pursuer that reaches a fleeing unit runs it down (destroyed, as if caught by a charge).",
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
        panels: [
          { id: "army-status" },
          { id: "losses" },
          { id: "pledges" },
          { id: "scoring" },
          { id: "units" },
        ],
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
 * A step's index among every step of the turn, -1 if there's none
 * @param {string} phaseId
 * @param {string} subPhaseId
 */
export function subPhaseToIndex(phaseId, subPhaseId) {
  return getAllSubPhases().findIndex(
    (s) => s.phase.id === phaseId && s.subPhase.id === subPhaseId,
  );
}
