/**
 * The game: where it is, its score, timings and scenario
 */
import { KEY_SCOPES, KEYS, load, save, removeAll } from "./storage.js";

const DEFAULT_SCENARIO = {
  domination: false,
  baggageTrains: false,
  strategicLocations: { enabled: false, count: 3 },
  specialFeatures: false,
  // The Winds of Magic rules in use
  winds: "none",
};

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
  // saved up to 5.55.0 as two settings, Channelling and the Disastrous
  // Miscast table
  const { channelling, disastrousMiscasts, ...saved } = load(
    KEYS.scenario,
    /** @type {any} */ ({}),
  );
  const winds = channelling
    ? "channelling"
    : disastrousMiscasts
      ? "ploys"
      : DEFAULT_SCENARIO.winds;
  // Options saved before a setting existed get its default
  return { ...DEFAULT_SCENARIO, winds, ...saved };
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
