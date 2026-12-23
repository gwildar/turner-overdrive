/**
 * The army being played and its setup: its list, lores, spells,
 * characters joined and formations
 */
import { KEY_SCOPES, KEYS, load, save, removeAll } from "./storage.js";
import { getFirstTurn } from "./game.js";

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

// Lores chosen per caster on the spell selection screen: { [unitId]: [loreKey, ...] }
// (one loreKey, not a list, in games saved when it could only be one).
// Kept separate from the army so the army itself is never edited after import.
/**
 * @returns {Record<string, string | string[]>}
 */
function getActiveLores() {
  return load(KEYS.activeLores, {});
}

/**
 * @param {string} unitId
 * @param {string[]} lores
 */
export function saveChosenLores(unitId, lores) {
  save(KEYS.activeLores, { ...getActiveLores(), [unitId]: lores });
}

/**
 * @param {import("../types").Army} army
 * @returns {import("../types").Army}
 */
export function applyActiveLores(army) {
  const saved = getActiveLores();
  for (const unit of army.units) {
    if (!saved[unit.id]) continue;
    unit.chosenLores = [saved[unit.id]].flat();
    unit.activeLore = unit.chosenLores[0] ?? null;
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
