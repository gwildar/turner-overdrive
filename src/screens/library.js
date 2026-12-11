/**
 * The army library (/): the saved armies, in their folders, and the upload
 * box to add more. With none saved, it's the upload box, as the first
 * screen always was. Playing an army copies its file into the active
 * army's slot (importArmy) and opens it (/army).
 */
import {
  importArmy,
  convertArmyFile,
  getCasters,
  parseArmyList,
} from "../army.js";
import { validateArmy } from "../army-validation.js";
import {
  saveSpellSelections,
  resetGame,
  saveFirstTurn,
  saveActiveLibraryId,
  getActiveLibraryId,
  hasGameInProgress,
} from "../state.js";
import { listEntries, getEntry, addArmy, displayName } from "../library.js";
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { homeShell, bindHomeShell, setCurrentWarnings } from "./setup.js";
import { renderUploadSection, bindUpload } from "./upload.js";

/** @typedef {import("../library.js").ArmyEntry} ArmyEntry */

/**
 * Make a saved army the one being played: its file in the active slot, a
 * fresh game. Callers confirm ending a game first.
 * @param {ArmyEntry} entry
 */
export async function playArmy(entry) {
  const json = await convertArmyFile(entry.file);
  const army = importArmy(json, entry.file);
  setCurrentWarnings(validateArmy(json, army));
  /** @type {import("../types").SpellSelections} */
  const selections = {};
  for (const c of getCasters(army)) selections[c.id] = {};
  saveSpellSelections(selections);
  resetGame();
  saveFirstTurn(null);
  saveActiveLibraryId(entry.id);
}

/**
 * Whether playing another army may go ahead: no game to lose, or the user
 * agrees to end it
 */
async function mayEndGame() {
  if (!hasGameInProgress()) return true;
  const id = getActiveLibraryId();
  const active = id ? await getEntry(id) : null;
  const name =
    active?.type === "army" ? displayName(active) : "your current army";
  return confirm(`This ends your current game with ${name}.`);
}

/**
 * An uploaded file: checked, saved to the library, then played (after the
 * game warning) and opened
 * @param {any} original - the file as uploaded
 */
export async function handleUpload(original) {
  // throws on a file that isn't an army list: nothing is saved
  parseArmyList(await convertArmyFile(original));
  const entry = await addArmy(original);
  if (!(await mayEndGame())) {
    await renderLibraryScreen();
    return;
  }
  await playArmy(entry);
  navigate("/army");
}

/** The army library screen */
export async function renderLibraryScreen() {
  await listEntries();
  const wasRecovered = sessionStorage.getItem("tow-recovered");
  sessionStorage.removeItem("tow-recovered");
  renderScreen(() => {
    getApp().innerHTML = homeShell(`
      ${wasRecovered ? `<p class="text-wh-red text-sm text-center mt-4 mb-2">Your saved army couldn't be loaded and has been cleared. Please re-upload your army.</p>` : ""}
      ${renderUploadSection()}`);
    bindHomeShell();
    bindUpload(handleUpload);
  });
}
