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
  getArmySource,
} from "../state.js";
import {
  listEntries,
  getEntry,
  addArmy,
  displayName,
  toggleFolder,
} from "../library.js";
import { dataOf } from "../dom.js";
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { homeShell, bindHomeShell, setCurrentWarnings } from "./setup.js";
import { renderUploadSection, bindUpload } from "./upload.js";

/** @typedef {import("../library.js").ArmyEntry} ArmyEntry */
/** @typedef {import("../library.js").FolderEntry} FolderEntry */
/** @typedef {import("../library.js").LibraryEntry} LibraryEntry */

/**
 * A name from a file or typed by the user, as text in the page
 * @param {string} s
 */
const escapeHtml = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** The library entry being played, if its army is still in the slot */
const activeId = () => (getArmySource() ? getActiveLibraryId() : null);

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

/**
 * Open a saved army: the one in play opens as it is; another is played
 * (after the game warning)
 * @param {ArmyEntry} entry
 */
async function openArmy(entry) {
  if (entry.id !== activeId()) {
    if (!(await mayEndGame())) return;
    await playArmy(entry);
  }
  navigate("/army");
}

/**
 * An army's row: its name (tap to play), army and points
 * @param {ArmyEntry} e
 * @param {boolean} inFolder
 */
function armyRow(e, inFolder) {
  const inPlay = e.id === activeId();
  return `
    <div data-army-id="${e.id}" class="flex items-center gap-2 p-2 rounded bg-wh-card ${inFolder ? "ml-5" : ""}">
      <button type="button" data-play class="flex-1 min-w-0 text-left">
        <span class="block text-wh-text font-semibold truncate">${escapeHtml(displayName(e))}</span>
        <span class="block text-xs text-wh-muted">${escapeHtml(e.faction)}${e.points != null ? ` · ${e.points} pts` : ""}</span>
      </button>
      ${inPlay ? `<span class="text-[11px] px-1.5 py-0.5 rounded border border-wh-phase-movement text-wh-phase-movement">in play</span>` : ""}
    </div>`;
}

/**
 * A folder's row (tap to open or close it), then its armies when open
 * @param {FolderEntry} f
 * @param {ArmyEntry[]} armies
 */
function folderRows(f, armies) {
  return `
    <div data-folder-id="${f.id}" class="flex items-center gap-2 p-2 rounded border border-wh-border">
      <button type="button" data-toggle-folder aria-expanded="${f.open}" class="flex-1 text-left text-sm font-semibold text-wh-accent">
        ${f.open ? "\u25BE" : "\u25B8"} ${escapeHtml(f.name)} <span class="text-wh-muted font-normal">(${armies.length})</span>
      </button>
    </div>
    ${f.open ? armies.map((a) => armyRow(a, true)).join("") : ""}`;
}

/**
 * The saved armies: folders and armies at the top level in order, each
 * folder's armies under it
 * @param {LibraryEntry[]} entries
 */
function renderList(entries) {
  const folders = /** @type {FolderEntry[]} */ (
    entries.filter((e) => e.type === "folder")
  );
  const folderIds = new Set(folders.map((f) => f.id));
  const armies = /** @type {ArmyEntry[]} */ (
    entries.filter((e) => e.type === "army")
  );
  const top = entries.filter(
    (e) => e.type === "folder" || !e.folderId || !folderIds.has(e.folderId),
  );
  return `<div class="space-y-1">${top
    .map((e) =>
      e.type === "folder"
        ? folderRows(
            e,
            armies.filter((a) => a.folderId === e.id),
          )
        : armyRow(e, false),
    )
    .join("")}</div>`;
}

/**
 * The game under way, with its army and Resume
 * @param {LibraryEntry[]} entries
 */
function renderGameInProgress(entries) {
  const active = entries.find((e) => e.id === activeId());
  if (!hasGameInProgress() || active?.type !== "army") return "";
  return `
    <div id="game-in-progress" class="flex items-center justify-between gap-2 p-3 mb-4 rounded-lg border border-wh-accent bg-wh-surface">
      <div class="min-w-0">
        <p class="text-xs uppercase tracking-wide text-wh-muted">Game in progress</p>
        <p class="text-wh-text font-semibold truncate">${escapeHtml(displayName(active))}</p>
        <p class="text-xs text-wh-muted">${escapeHtml(active.faction)}${active.points != null ? ` · ${active.points} pts` : ""}</p>
      </div>
      <button id="resume-btn" class="bg-wh-accent text-wh-bg px-4 py-2 rounded-lg font-semibold hover:bg-wh-accent-dim transition-colors">Resume</button>
    </div>`;
}

const BUTTON =
  "px-3 py-1.5 rounded-lg border border-wh-border text-sm text-wh-muted hover:border-wh-accent hover:text-wh-accent transition-colors";

/** The army library screen */
export async function renderLibraryScreen() {
  const entries = await listEntries();
  const hasArmies = entries.some((e) => e.type === "army");
  const wasRecovered = sessionStorage.getItem("tow-recovered");
  sessionStorage.removeItem("tow-recovered");
  renderScreen(() => {
    getApp().innerHTML = homeShell(`
      ${wasRecovered ? `<p class="text-wh-red text-sm text-center mt-4 mb-2">Your saved army couldn't be loaded and has been cleared. Please re-upload your army.</p>` : ""}
      ${renderGameInProgress(entries)}
      ${
        entries.length
          ? `<div class="flex items-center justify-between gap-2 mb-2">
              <h2 class="text-sm font-bold text-wh-accent">Your armies</h2>
              <div class="flex gap-2">
                <button id="add-army-btn" class="${BUTTON}">+ Add army</button>
                <button id="add-folder-btn" class="${BUTTON}">+ Folder</button>
              </div>
            </div>
            ${renderList(entries)}`
          : ""
      }
      <div id="upload-section" class="${hasArmies ? "hidden" : ""}">${renderUploadSection()}</div>`);
    bindHomeShell();
    bindUpload(handleUpload);
    bindList(entries);
  });
}

/**
 * @param {LibraryEntry[]} entries
 */
function bindList(entries) {
  const app = getApp();
  const byId = new Map(entries.map((e) => [e.id, e]));
  app.querySelector("#add-army-btn")?.addEventListener("click", () => {
    app.querySelector("#upload-section")?.classList.toggle("hidden");
  });
  app.querySelector("#resume-btn")?.addEventListener("click", () => {
    navigate("/army");
  });
  for (const btn of app.querySelectorAll("[data-play]")) {
    const rowEl = /** @type {HTMLElement} */ (btn.closest("[data-army-id]"));
    const entry = byId.get(dataOf(rowEl, "armyId"));
    if (entry?.type === "army")
      btn.addEventListener("click", () => openArmy(entry));
  }
  for (const btn of app.querySelectorAll("[data-toggle-folder]")) {
    const rowEl = /** @type {HTMLElement} */ (btn.closest("[data-folder-id]"));
    btn.addEventListener("click", async () => {
      await toggleFolder(dataOf(rowEl, "folderId"));
      await renderLibraryScreen();
    });
  }
}
