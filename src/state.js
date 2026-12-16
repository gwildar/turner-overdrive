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
};

const KEYS = {
  ...KEY_SCOPES.army,
  ...KEY_SCOPES.units,
  ...KEY_SCOPES.game,
  ...KEY_SCOPES.device,
};

/** @param {Record<string, string>} keys */
const removeAll = (keys) => {
  for (const key of Object.values(keys)) localStorage.removeItem(key);
};

const DEFAULT_SCENARIO = {
  domination: false,
  baggageTrains: false,
  strategicLocations: { enabled: false, count: 3 },
  specialFeatures: false,
  // Use the Disastrous Miscast table instead of the Miscast table
  disastrousMiscasts: false,
  // Channelling the Winds of Magic: each Wizard has a pool of Channelling dice
  channelling: false,
};

/**
 * The version of what's saved in the browser. Changing it wipes everything
 * saved (the army and any game in progress) when the app next loads, so
 * only bump it when saved game state changes shape: armies are re-read
 * from their original file on every load, so parser and data changes
 * don't need it. The saved-army library (IndexedDB, library.js) isn't
 * affected.
 */
export const STORAGE_VERSION = "13";

/**
 * @returns {string | null}
 */
export function getStorageVersion() {
  return load(KEYS.storageVersion, null);
}

/**
 * @param {string} v
 */
export function saveStorageVersion(v) {
  save(KEYS.storageVersion, v);
}

/**
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
function load(key, fallback) {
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
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Army
// The imported file is stored as-is and re-parsed on every load (see
// loadStoredArmy in army.js), so data and settings changes apply without a
// re-import.
/**
 * @returns {any} the uploaded list file
 */
export function getArmySource() {
  return load(KEYS.armySource, null);
}

/**
 * @param {any} json
 */
export function saveArmySource(json) {
  save(KEYS.armySource, json);
}

/**
 * @returns {any}
 */
export function getArmySourceConverted() {
  return load(KEYS.armySourceConverted, null);
}

/**
 * @param {any} json
 */
export function saveArmySourceConverted(json) {
  save(KEYS.armySourceConverted, json);
}

/** @returns {string | null} the library entry of the army being played */
export function getActiveLibraryId() {
  return load(KEYS.activeLibraryId, null);
}

/** @param {string | null} id */
export function saveActiveLibraryId(id) {
  save(KEYS.activeLibraryId, id);
}

/**
 * Whether playing another army would lose something: a game started, or
 * any of its setup (spells, lores, characters joined, formations,
 * scenario) chosen
 */
export function hasGameInProgress() {
  const some = (/** @type {object} */ o) => Object.keys(o).length > 0;
  return (
    getFirstTurn() != null ||
    localStorage.getItem(KEYS.scenario) != null ||
    some(getCharacterAssignments()) ||
    some(getFormations()) ||
    some(getFormationModes()) ||
    some(getActiveLores()) ||
    Object.values(getSpellSelections()).some((s) => some(s ?? {}))
  );
}

/** Forget the army: its list, its setup, and its units' state */
export function clearArmy() {
  removeAll(KEY_SCOPES.army);
  removeAll(KEY_SCOPES.units);
}

// Core lore chosen per caster on the spell selection screen: { [unitId]: loreKey }.
// Kept separate from the army so the army itself is never edited after import.
/**
 * @returns {Record<string, string>}
 */
function getActiveLores() {
  return load(KEYS.activeLores, {});
}

/**
 * @param {string} unitId
 * @param {string} loreKey
 */
export function saveActiveLore(unitId, loreKey) {
  save(KEYS.activeLores, { ...getActiveLores(), [unitId]: loreKey });
}

/**
 * @param {import("./types").Army} army
 * @returns {import("./types").Army}
 */
export function applyActiveLores(army) {
  const chosen = getActiveLores();
  for (const unit of army.units) {
    if (chosen[unit.id]) unit.activeLore = chosen[unit.id];
  }
  return army;
}

// Character assignments: { [characterId]: unitId }
/**
 * @returns {import("./types").CharacterAssignments}
 */
export function getCharacterAssignments() {
  return load(KEYS.assignments, {});
}

/**
 * @param {import("./types").CharacterAssignments} assignments
 */
export function saveCharacterAssignments(assignments) {
  save(KEYS.assignments, assignments);
}

// Spell selections: { [unitId]: [spellKey, ...] }
/**
 * @returns {import("./types").SpellSelections}
 */
export function getSpellSelections() {
  return load(KEYS.spellSelections, {});
}

/**
 * @param {import("./types").SpellSelections} selections
 */
export function saveSpellSelections(selections) {
  save(KEYS.spellSelections, selections);
}

// Phase navigation
/**
 * @returns {number}
 */
export function getPhaseIndex() {
  return load(KEYS.phaseIndex, 0);
}

/**
 * @param {number} index
 */
export function savePhaseIndex(index) {
  save(KEYS.phaseIndex, index);
}

// Round
/**
 * @returns {number}
 */
export function getRound() {
  return load(KEYS.round, 1);
}

/**
 * @param {number} round
 */
export function saveRound(round) {
  save(KEYS.round, round);
}

// Opponent turn
/**
 * @returns {boolean}
 */
export function getIsOpponentTurn() {
  return load(KEYS.opponentTurn, false);
}

/**
 * @param {boolean} value
 */
export function saveIsOpponentTurn(value) {
  save(KEYS.opponentTurn, value);
}

// First turn (who goes first: 'you' or 'opponent')
/**
 * @returns {import("./types").FirstTurn}
 */
export function getFirstTurn() {
  return load(KEYS.firstTurn, null);
}

/**
 * @param {import("./types").FirstTurn} value
 */
export function saveFirstTurn(value) {
  save(KEYS.firstTurn, value);
}

// Scores: { [round]: { you: { you: N, opponent: N }, opponent: { you: N, opponent: N } } }
/**
 * @returns {import("./types").Scores}
 */
export function getScores() {
  return load(KEYS.scores, {});
}

/**
 * @param {import("./types").Scores} scores
 */
function saveScores(scores) {
  save(KEYS.scores, scores);
}

/**
 * @param {number} round
 * @param {boolean} isOpponentTurn
 * @param {"you" | "opponent"} player
 * @param {number} score
 */
export function updateScore(round, isOpponentTurn, player, score) {
  const turnKey = isOpponentTurn ? "opponent" : "you";
  const scores = getScores();
  if (!scores[round]) {
    scores[round] = {
      you: { you: 0, opponent: 0 },
      opponent: { you: 0, opponent: 0 },
    };
  }
  scores[round][turnKey][player] = score;
  saveScores(scores);
}

// Timings: { [round]: { you: { [phaseIdx]: duration }, opponent: { [phaseIdx]: duration } } }
/**
 * @returns {import("./types").Timings}
 */
export function getTimings() {
  return load(KEYS.timings, {});
}

/**
 * @param {import("./types").Timings} timings
 */
export function saveTimings(timings) {
  save(KEYS.timings, timings);
}

/**
 * @param {number} round
 * @param {boolean} isOpponentTurn
 * @param {number} phaseIdx
 * @param {number} duration
 */
function recordTiming(round, isOpponentTurn, phaseIdx, duration) {
  const turnKey = isOpponentTurn ? "opponent" : "you";
  const timings = getTimings();
  if (!timings[round]) {
    timings[round] = {
      you: {},
      opponent: {},
    };
  }
  if (!timings[round][turnKey][phaseIdx]) {
    timings[round][turnKey][phaseIdx] = 0;
  }
  timings[round][turnKey][phaseIdx] += duration;
  saveTimings(timings);
}

/**
 * @returns {number | null}
 */
export function getStartTime() {
  return load(KEYS.startTime, null);
}

/**
 * @param {number | null} time
 */
function saveStartTime(time) {
  save(KEYS.startTime, time);
}

export function resetStartTime() {
  saveStartTime(Date.now());
}

/**
 * @param {boolean} isOpponentTurn
 */
export function recordCurrentPhaseTime(isOpponentTurn) {
  const startTime = getStartTime();
  if (startTime) {
    recordTiming(
      getRound(),
      isOpponentTurn,
      getPhaseIndex(),
      Date.now() - startTime,
    );
  }
  resetStartTime();
}

// Deployment time (ms elapsed during deployment screen)
/**
 * @returns {number | null}
 */
export function getDeploymentTime() {
  return load(KEYS.deploymentTime, null);
}

/**
 * @param {number} ms
 */
export function saveDeploymentTime(ms) {
  save(KEYS.deploymentTime, ms);
}

// Can we go back to the previous turn?
/**
 * @returns {boolean}
 */
export function canGoBackToPreviousTurn() {
  const round = getRound();
  const firstTurn = getFirstTurn();
  const isOpponentTurn = getIsOpponentTurn();
  if (round === 1) {
    if (firstTurn === "you" && !isOpponentTurn) return false;
    if (firstTurn === "opponent" && isOpponentTurn) return false;
  }
  return true;
}

// Scenario options
/**
 * @returns {import("./types").ScenarioOptions}
 */
export function getScenarioOptions() {
  // Options saved before a setting existed get its default
  return { ...DEFAULT_SCENARIO, ...load(KEYS.scenario, DEFAULT_SCENARIO) };
}

/**
 * @param {Partial<import("./types").ScenarioOptions>} opts
 */
export function saveScenarioOptions(opts) {
  save(KEYS.scenario, opts);
}

/** A new game with the same army: back to round 1, nobody gone first */
export function resetGame() {
  removeAll(KEY_SCOPES.game);
  removeAll(KEY_SCOPES.units);
}

// ─── Unit status: fleeing, destroyed, standard lost ─────────────────────────

/** @returns {Record<string, import("./types").UnitStatus>} */
export function getUnitStatuses() {
  return load(KEYS.unitStatus, {});
}

/**
 * @param {string} unitId
 * @param {keyof import("./types").UnitStatus} flag
 * @param {boolean} on
 */
export function saveUnitStatus(unitId, flag, on) {
  const all = getUnitStatuses();
  all[unitId] = { ...all[unitId], [flag]: on };
  save(KEYS.unitStatus, all);
}

// ─── Blessings of the Lady ──────────────────────────────────────────────────

/**
 * The Blessing of the Lady as saved: whether the army prayed, and the
 * units that gained or lost it
 * @typedef {{ prayed?: boolean, gained?: string[], lost?: string[] }} SavedBlessing
 */

/** @returns {SavedBlessing | null} */
const loadBlessing = () =>
  load(KEYS.blessing, /** @type {SavedBlessing | null} */ (null));

/**
 * Whether the army knelt and prayed this game, or null if not chosen yet
 * @returns {boolean | null}
 */
export function getPrayed() {
  return loadBlessing()?.prayed ?? null;
}

/** @param {boolean} prayed */
export function savePrayed(prayed) {
  save(KEYS.blessing, { lost: [], ...load(KEYS.blessing, {}), prayed });
}

/** @returns {Set<string>} Exiles units that have gained the Blessing (Reclaimed Glory) */
export function getBlessingGained() {
  return new Set(loadBlessing()?.gained ?? []);
}

/** @param {string} unitId */
export function saveBlessingGained(unitId) {
  const ids = getBlessingGained();
  ids.add(unitId);
  save(KEYS.blessing, { ...load(KEYS.blessing, {}), gained: [...ids] });
}

/** @returns {Set<string>} units that have lost the Blessing this game */
export function getBlessingLost() {
  return new Set(loadBlessing()?.lost ?? []);
}

/**
 * @param {string} unitId
 * @param {boolean} lost
 */
export function saveBlessingLost(unitId, lost) {
  const ids = getBlessingLost();
  if (lost) ids.add(unitId);
  else ids.delete(unitId);
  save(KEYS.blessing, { ...load(KEYS.blessing, {}), lost: [...ids] });
}

// ─── Formations, casualties and disruption ──────────────────────────────────

/** @returns {Record<string, number>} models wide, by unit id */
export function getFormations() {
  return load(KEYS.formations, {});
}

/**
 * @param {string} unitId
 * @param {number} width - models per rank
 */
export function saveFormationWidth(unitId, width) {
  save(KEYS.formations, { ...getFormations(), [unitId]: width });
}

/** @returns {Record<string, string>} the formation chosen, by unit id ("close-order", "skirmish"…) */
export function getFormationModes() {
  return load(KEYS.formationModes, {});
}

/**
 * @param {string} unitId
 * @param {string} mode - a formation ("lance", "close-order"…)
 */
export function saveFormationMode(unitId, mode) {
  save(KEYS.formationModes, { ...getFormationModes(), [unitId]: mode });
}

/** @returns {Record<string, number>} blunted Lances: the width they reformed at */
export function getBlunted() {
  return load(KEYS.blunted, {});
}

/**
 * @param {string} unitId
 * @param {number | null} width - the Close Order width it reformed at, or
 *   null when it forms a Lance again
 */
export function saveBlunted(unitId, width) {
  const blunted = { ...getBlunted() };
  if (width == null) delete blunted[unitId];
  else blunted[unitId] = width;
  save(KEYS.blunted, blunted);
}

/** @returns {Record<string, number>} models lost this game, by unit id */
export function getCasualties() {
  return load(KEYS.casualties, {});
}

/**
 * @param {string} unitId
 * @param {number} lost
 */
export function saveCasualties(unitId, lost) {
  save(KEYS.casualties, { ...getCasualties(), [unitId]: lost });
}

/** The combat phase now: a unit is Disrupted only for the one it was set in */
function currentCombatPhase() {
  return `${getRound()}:${getIsOpponentTurn() ? "opponent" : "you"}`;
}

/** @returns {Set<string>} ids of units Disrupted in this combat phase */
export function getDisruptedUnits() {
  const saved = load(
    KEYS.disrupted,
    /** @type {{ phase: string, unitIds: string[] } | null} */ (null),
  );
  return new Set(saved?.phase === currentCombatPhase() ? saved.unitIds : []);
}

/**
 * @param {string} unitId
 * @param {boolean} disrupted
 */
export function saveDisrupted(unitId, disrupted) {
  const ids = getDisruptedUnits();
  if (disrupted) ids.add(unitId);
  else ids.delete(unitId);
  save(KEYS.disrupted, { phase: currentCombatPhase(), unitIds: [...ids] });
}

// Clear all app state, including keys earlier versions used
export function clearAll() {
  for (const key of Object.keys(localStorage))
    if (key.startsWith("tow-")) localStorage.removeItem(key);
}

/** @type {import("./types").TemplateToolSettings} */
const DEFAULT_TEMPLATE_TOOL = {
  files: 5,
  ranks: 4,
  base: "25x25",
  size: 3,
  legacy: false,
};

/** @returns {import("./types").TemplateToolSettings} */
export function getTemplateToolSettings() {
  return { ...DEFAULT_TEMPLATE_TOOL, ...load(KEYS.templateTool, {}) };
}

/**
 * @param {import("./types").TemplateToolSettings} settings
 */
export function saveTemplateToolSettings(settings) {
  save(KEYS.templateTool, settings);
}

// Community supplement versions, chosen per army composition on the army summary:
// { "de-renegade": "v1.5.2.2", ... }. A composition with no entry uses its
// default version (see SUPPLEMENT_VERSIONS in data/supplements/index.js).

/** @returns {import("./types").SupplementVersions} */
function getSupplementVersions() {
  return load(KEYS.supplementVersions, {});
}

/**
 * @returns {string | null} the chosen version id, or null for the default
 * @param {string} composition
 */
export function getSupplementVersion(composition) {
  return (composition && getSupplementVersions()[composition]) || null;
}

/**
 * @param {string} composition
 * @param {string} versionId
 */
export function saveSupplementVersion(composition, versionId) {
  save(KEYS.supplementVersions, {
    ...getSupplementVersions(),
    [composition]: versionId,
  });
}

// ─── Abilities and spells in effect ─────────────────────────────────────────

/**
 * @typedef {{ id: string, source: "ability" | "spell", name: string,
 *   effect: string, ownerId: string, unitId: string,
 *   until: "turn" | "next-start" | "dispelled" | "moves",
 *   round: number, moves?: true }} ActiveEffect - moves: it changes how
 *   the unit moves (shown on the Movement and Charge panels)
 */

/** @returns {ActiveEffect[]} */
export function getActiveEffects() {
  return load(KEYS.effects, []);
}

/** @param {ActiveEffect[]} effects */
export function saveActiveEffects(effects) {
  save(KEYS.effects, effects);
}

// ─── The game, as the rules read it ─────────────────────────────────────────

/**
 * The saved game, as the rules read it: a rules function takes one (a
 * test or a "what if" passes its own), else reads this. Each field is
 * read from the browser when it's used, so a rule reads only what it needs
 */
export function currentGame() {
  return {
    get round() {
      return getRound();
    },
    get isOpponentTurn() {
      return getIsOpponentTurn();
    },
    get firstTurn() {
      return getFirstTurn();
    },
    get scores() {
      return getScores();
    },
    get scenarioOptions() {
      return getScenarioOptions();
    },
    get casualties() {
      return getCasualties();
    },
    get unitStatuses() {
      return getUnitStatuses();
    },
    get prayed() {
      return getPrayed();
    },
    get blessingGained() {
      return getBlessingGained();
    },
    get blessingLost() {
      return getBlessingLost();
    },
    get characterAssignments() {
      return getCharacterAssignments();
    },
    get spellSelections() {
      return getSpellSelections();
    },
    get formations() {
      return getFormations();
    },
    get formationModes() {
      return getFormationModes();
    },
    get blunted() {
      return getBlunted();
    },
    get disruptedUnits() {
      return getDisruptedUnits();
    },
    get activeEffects() {
      return getActiveEffects();
    },
    /** @param {string} composition */
    supplementVersion: (composition) => getSupplementVersion(composition),
  };
}

/** @typedef {ReturnType<typeof currentGame>} GameState */
