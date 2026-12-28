/**
 * The app's state, kept in the browser, by scope (see state/storage.js):
 * the army and its setup, its units this game, the game, this device's
 * settings. Rules read the game through currentGame
 */
import {
  getCharacterAssignments,
  getSpellSelections,
  getFormations,
  getFormationModes,
} from "./state/army.js";
import {
  getRound,
  getIsOpponentTurn,
  getPhaseIndex,
  getFirstTurn,
  getScores,
  getScenarioOptions,
} from "./state/game.js";
import {
  getCasualties,
  getUnitStatuses,
  getTracked,
  getUses,
  getChannelling,
  getPrayed,
  getBlessingGained,
  getBlessingLost,
  getBlunted,
  getDisruptedUnits,
  getActiveEffects,
} from "./state/units.js";
import { getSupplementVersion } from "./state/device.js";

export { KEY_SCOPES, clearAll } from "./state/storage.js";
export * from "./state/army.js";
export * from "./state/game.js";
export * from "./state/units.js";
export * from "./state/device.js";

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
    get stepIndex() {
      return getPhaseIndex();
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
    get tracked() {
      return getTracked();
    },
    get uses() {
      return getUses();
    },
    get channelling() {
      return getChannelling();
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
