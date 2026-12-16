/**
 * This device's settings, kept whatever army or game: the storage
 * version, the saved army being played, supplement versions, the blast
 * template tool
 */
import { KEYS, load, save } from "./storage.js";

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

/** @returns {string | null} the library entry of the army being played */
export function getActiveLibraryId() {
  return load(KEYS.activeLibraryId, null);
}

/** @param {string | null} id */
export function saveActiveLibraryId(id) {
  save(KEYS.activeLibraryId, id);
}

/** @type {import("../types").TemplateToolSettings} */
const DEFAULT_TEMPLATE_TOOL = {
  files: 5,
  ranks: 4,
  base: "25x25",
  size: 3,
  legacy: false,
};

/** @returns {import("../types").TemplateToolSettings} */
export function getTemplateToolSettings() {
  return { ...DEFAULT_TEMPLATE_TOOL, ...load(KEYS.templateTool, {}) };
}

/**
 * @param {import("../types").TemplateToolSettings} settings
 */
export function saveTemplateToolSettings(settings) {
  save(KEYS.templateTool, settings);
}

// Community supplement versions, chosen per army composition on the army summary:
// { "de-renegade": "v1.5.2.2", ... }. A composition with no entry uses its
// default version (see SUPPLEMENT_VERSIONS in data/supplements/index.js).

/** @returns {import("../types").SupplementVersions} */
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
