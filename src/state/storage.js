/**
 * Every key saved in the browser, by what it belongs to: clearing an army
 * or starting a new game clears by scope, so a key added here is cleared
 * with the rest of its scope
 */
export const KEY_SCOPES = {
  /** The army being played and its setup: cleared with the army */
  army: {
    armySource: "tow-army-source",
    // A Battle Builder list converted at import: used if the catalog can't
    // be loaded to convert the stored original afresh (see army.js)
    armySourceConverted: "tow-army-source-converted",
    spellSelections: "tow-spell-selections",
    activeLores: "tow-active-lores",
    assignments: "tow-character-assignments",
    // Models wide per unit, set on the Formations screen: { [unitId]: width }
    formations: "tow-formations",
    // Formation per unit that may form a Lance: { [unitId]: "lance" | "ranks" }
    formationModes: "tow-formation-modes",
  },
  /** What happened to the army's units this game: cleared with either */
  units: {
    // Losses per unit this game: models for a unit, Wounds for a single
    // model (character, monster…): { [unitId]: count }
    casualties: "tow-casualties",
    // Per unit this game: { [unitId]: { fleeing, destroyed, standardLost } }
    unitStatus: "tow-unit-status",
    // Units Disrupted in the current combat phase: { phase, unitIds }
    disrupted: "tow-disrupted",
    // Lances blunted this game, and the width they reformed at: { [unitId]: width }
    blunted: "tow-blunted",
    // Bretonnia: { prayed: boolean, lost: unitId[], gained: unitId[] } (the
    // Blessings of the Lady; gained: Exiles' Reclaimed Glory)
    blessing: "tow-blessing",
    // abilities and spells in effect (Eternal Taskmaster, Oaken Shield…)
    effects: "tow-active-effects",
    // Chaos Rewards taken this game (narrative play): { [unitId]: [{ roll, d3? }] }
    chaosRewards: "tow-chaos-rewards",
    // A weapon's roll before the first turn (a Darkforged weapon): { [unitId]: roll }
    weaponRolls: "tow-weapon-rolls",
    // A Wizard's Sorcerous Ruse, as rolled before spells: { [unitId]: roll }
    ruses: "tow-ruses",
    // What changes a unit for the rest of the game (the Armour of Dust's lost
    // Toughness), and how often it has: { [unitId]: { [item]: count } }
    tracked: "tow-tracked",
    // Single-use items and once-per-game rules: the rounds each was used in:
    // { [unitId]: { [item]: round[] } }
    uses: "tow-uses",
    // Channelling dice each Wizard has left: { [unitId]: dice }
    channelling: "tow-channelling",
    // Arcane Magic ploys drawn: [{ roll, used?: { round, opponentTurn, phaseId } }]
    ploys: "tow-ploys",
  },
  /** The game: where it is, its score and its scenario; cleared by a new game */
  game: {
    phaseIndex: "tow-phase-index",
    round: "tow-round",
    opponentTurn: "tow-opponent-turn",
    firstTurn: "tow-first-turn",
    scores: "tow-scores",
    timings: "tow-timings",
    startTime: "tow-start-time",
    deploymentTime: "tow-deployment-time",
    scenario: "tow-scenario",
  },
  /** This device's settings, kept whatever army or game */
  device: {
    // (the key keeps its old name: renaming it would wipe saved games)
    storageVersion: "tow-schema-version",
    supplementVersions: "tow-supplement-versions",
    // Blast template tool: formation, base and template last used
    templateTool: "tow-template-tool",
    // The saved army (library entry, in IndexedDB) being played
    activeLibraryId: "tow-active-library-id",
  },
  /** The opponent's list, for the charge odds; kept until it's changed */
  opponent: {
    // as uploaded; with a Battle Builder list, as converted too
    opponentList: "tow-opponent-list",
  },
};

export const KEYS = {
  ...KEY_SCOPES.army,
  ...KEY_SCOPES.units,
  ...KEY_SCOPES.game,
  ...KEY_SCOPES.device,
  ...KEY_SCOPES.opponent,
};

/** @param {Record<string, string>} keys */
export const removeAll = (keys) => {
  for (const key of Object.values(keys)) localStorage.removeItem(key);
};

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
/**
 * @param {string} key
 * @param {unknown} value
 */
export function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Clear all app state, including keys earlier versions used
export function clearAll() {
  for (const key of Object.keys(localStorage))
    if (key.startsWith("tow-")) localStorage.removeItem(key);
}
