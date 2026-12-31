/**
 * A game that has only just begun, for one side of a fight: no losses,
 * spells or statuses, so the saved game neither changes it nor is changed
 */

/** @typedef {import("../../state.js").GameState} GameState */

/**
 * @param {{
 *   formations?: Record<string, number>,
 *   formationModes?: Record<string, string>,
 *   characterAssignments?: Record<string, string>,
 *   version?: string | null,
 * }} setup - version: the rules version the army is read with
 * @returns {GameState}
 */
export const ownGame = ({
  formations = {},
  formationModes = {},
  characterAssignments = {},
  version = null,
}) => ({
  round: 1,
  isOpponentTurn: false,
  stepIndex: 0,
  firstTurn: null,
  scores: {},
  scenarioOptions: {
    domination: false,
    baggageTrains: false,
    strategicLocations: { enabled: false, count: 0 },
    specialFeatures: false,
    winds: "none",
  },
  casualties: {},
  tracked: {},
  uses: {},
  channelling: {},
  ploys: [],
  unitStatuses: {},
  prayed: null,
  blessingGained: new Set(),
  blessingLost: new Set(),
  characterAssignments,
  spellSelections: {},
  formations,
  formationModes,
  blunted: {},
  disruptedUnits: new Set(),
  activeEffects: [],
  supplementVersion: () => version,
});
