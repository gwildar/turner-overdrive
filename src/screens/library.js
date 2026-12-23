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
  loadStoredArmy,
} from "../army.js";
import { validateArmy } from "../army-validation.js";
import {
  saveSpellSelections,
  resetGame,
  saveActiveLibraryId,
  getActiveLibraryId,
  hasGameInProgress,
  getArmySource,
  clearArmy,
} from "../state.js";
import {
  listEntries,
  getEntry,
  addArmy,
  displayName,
  toggleFolder,
  addFolder,
  renameEntry,
  deleteEntry,
  deleteFolder,
  moveArmy,
  armyMeta,
  findBySourceId,
  replaceArmy,
} from "../library.js";
import { dataOf } from "../dom.js";
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { homeShell, bindHomeShell, setCurrentWarnings } from "./setup.js";
import { renderUploadSection, bindUpload } from "./upload.js";

/** The screen's own state: it lasts from one render to the next */
const ui = {
  /** A dropped file being saved: a second drop is ignored */
  uploading: false,
  /** A problem to show at the top of the library on its next render */
  problem: "",
  /** An army being opened: a double tap does nothing */
  busy: false,
};

/** Whether a tap's work is still being done (tests wait for it) */
export const isBusy = () => ui.busy;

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
 * fresh game. Callers confirm ending a game first. An entry with no id is
 * an upload the library couldn't save (no browser database).
 * @param {{ id: string | null, file: any }} entry
 */
export async function playArmy(entry) {
  const json = await convertArmyFile(entry.file);
  // anything that throws does so before the slot or the game change
  validateArmy(json, parseArmyList(json));
  const army = importArmy(json, entry.file);
  setCurrentWarnings(validateArmy(json, army));
  /** @type {import("../state/types").SpellSelections} */
  const selections = {};
  for (const c of getCasters(army)) selections[c.id] = {};
  saveSpellSelections(selections);
  resetGame();
  saveActiveLibraryId(entry.id);
}

/**
 * Whether playing another army may go ahead: no game to lose, or the user
 * agrees to end it
 */
async function mayEndGame() {
  if (!hasGameInProgress()) return true;
  const id = getActiveLibraryId();
  const active = id ? await getEntry(id).catch(() => null) : null;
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
  if (ui.uploading) return; // a second drop while the first is saved
  ui.uploading = true;
  try {
    await saveAndPlay(original);
  } finally {
    ui.uploading = false;
  }
}

/** Ask the browser to keep the library under storage pressure */
function keepLibrary() {
  navigator.storage?.persist?.().catch(() => {});
}

/** @param {any} original */
async function saveAndPlay(original) {
  // throws on a file that isn't an army list: nothing is saved
  parseArmyList(await convertArmyFile(original));
  // without the browser database, the upload is played unsaved
  const existing = await findBySourceId(armyMeta(original).sourceId).catch(
    () => null,
  );
  let replace = false;
  if (existing) {
    replace = confirm(
      `You already have ${displayName(existing)}. Replace it with this list?`,
    );
    if (!replace && !confirm("Keep both, as two armies?")) {
      await renderLibraryScreen();
      return;
    }
  }
  // the army in play, mid-game: nothing changes unless the game may end
  const replacesActive = replace && existing?.id === activeId();
  if (replacesActive && !(await mayEndGame())) {
    await renderLibraryScreen();
    return;
  }
  /** @type {{ id: string | null, file: any }} */
  let entry;
  try {
    entry =
      replace && existing
        ? await replaceArmy(existing.id, original)
        : await addArmy(original);
    keepLibrary();
  } catch (err) {
    console.warn("Army not saved to the library:", err);
    entry = { id: null, file: original };
  }
  if (!replacesActive && !(await mayEndGame())) {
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
 * An army's row: its name (tap to play), army and points, and its menu
 * @param {ArmyEntry} e
 * @param {boolean} inFolder
 * @param {FolderEntry[]} folders - where it can move to
 */
function armyRow(e, inFolder, folders) {
  const inPlay = e.id === activeId();
  return `
    <div data-army-id="${e.id}" class="flex items-center gap-2 p-2 rounded bg-wh-card ${inFolder ? "ml-5" : ""}">
      <button type="button" data-play class="flex-1 min-w-0 text-left">
        <span class="block text-wh-text font-semibold truncate">${escapeHtml(displayName(e))}</span>
        <span class="block text-xs text-wh-muted">${escapeHtml(e.faction)}${e.points != null ? ` · ${e.points} pts` : ""}</span>
      </button>
      ${inPlay ? `<span class="text-[11px] px-1.5 py-0.5 rounded border border-wh-phase-movement text-wh-phase-movement">in play</span>` : ""}
      ${rowMenu(`
        ${folders
          .filter((f) => f.id !== e.folderId)
          .map((f) =>
            menuItem(`data-move-to="${f.id}"`, `Move to ${escapeHtml(f.name)}`),
          )
          .join("")}
        ${e.folderId ? menuItem(`data-move-to=""`, "No folder") : ""}
        ${menuItem("data-rename", "Rename")}
        ${menuItem("data-delete", "Delete", true)}`)}
    </div>`;
}

/**
 * A row's ⋯ menu
 * @param {string} items
 */
const rowMenu = (items) => `
      <details data-menu class="relative">
        <summary class="list-none cursor-pointer px-2 text-wh-muted hover:text-wh-text" aria-label="More">\u22EF</summary>
        <div class="absolute right-0 z-10 mt-1 min-w-[10rem] p-1 rounded-lg border border-wh-border bg-wh-surface shadow-lg">${items}</div>
      </details>`;

/**
 * @param {string} attr - what the item does (data-rename…)
 * @param {string} label
 * @param {boolean} [danger]
 */
const menuItem = (attr, label, danger = false) =>
  `<button type="button" ${attr} class="block w-full text-left px-2 py-1 rounded text-sm ${danger ? "text-wh-red" : "text-wh-text"} hover:bg-wh-card">${label}</button>`;

/**
 * A folder's row (tap to open or close it) and its menu, then its armies
 * when open
 * @param {FolderEntry} f
 * @param {ArmyEntry[]} armies
 * @param {FolderEntry[]} folders - where its armies can move to
 */
function folderRows(f, armies, folders) {
  return `
    <div data-folder-id="${f.id}" class="flex items-center gap-2 p-2 rounded border border-wh-border">
      <button type="button" data-toggle-folder aria-expanded="${f.open}" class="flex-1 text-left text-sm font-semibold text-wh-accent">
        ${f.open ? "\u25BE" : "\u25B8"} ${escapeHtml(f.name)} <span class="text-wh-muted font-normal">(${armies.length})</span>
      </button>
      ${rowMenu(`${menuItem("data-rename", "Rename")}${menuItem("data-delete", "Delete", true)}`)}
    </div>
    ${f.open ? armies.map((a) => armyRow(a, true, folders)).join("") : ""}`;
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
            folders,
          )
        : armyRow(e, false, folders),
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

/**
 * Rename an army (its name in the list) or a folder
 * @param {LibraryEntry} entry
 */
async function rename(entry) {
  const now = entry.type === "army" ? displayName(entry) : entry.name;
  const name = prompt("Rename", now)?.trim();
  if (name) await renameEntry(entry.id, name);
}

/** The army being played is gone: clear it and its game */
function clearActive() {
  clearArmy();
  resetGame();
  saveActiveLibraryId(null);
}

/**
 * Delete a saved army: the one in play mid-game warns about the game
 * @param {ArmyEntry} entry
 */
async function deleteArmy(entry) {
  const active = entry.id === activeId();
  const ok = confirm(
    active && hasGameInProgress()
      ? `Delete ${displayName(entry)}? This ends your current game.`
      : `Delete ${displayName(entry)}?`,
  );
  if (!ok) return;
  await deleteEntry(entry.id);
  if (active) clearActive();
}

/**
 * Delete a folder, and its armies too or not
 * @param {FolderEntry} folder
 * @param {LibraryEntry[]} entries
 */
async function removeFolder(folder, entries) {
  if (!confirm(`Delete ${folder.name}?`)) return;
  const inside = entries.filter(
    (e) => e.type === "army" && e.folderId === folder.id,
  );
  const n = inside.length;
  const deleteArmies =
    n > 0 &&
    confirm(
      `Also delete its ${n} ${n === 1 ? "army" : "armies"}? Cancel keeps them.`,
    );
  const losesActive = deleteArmies && inside.some((e) => e.id === activeId());
  if (losesActive && hasGameInProgress() && !(await mayEndGame())) return;
  await deleteFolder(folder.id, { deleteArmies });
  if (losesActive) clearActive();
}

const BUTTON =
  "px-3 py-1.5 rounded-lg border border-wh-border text-sm text-wh-muted hover:border-wh-accent hover:text-wh-accent transition-colors";

/**
 * Run a tap's work; if it fails, say so on the library rather than with
 * the app's error overlay (a saved file that no longer loads, a failed
 * save)
 * @param {() => Promise<unknown>} work
 * @param {string | (() => string)} message - (a function: worded when it
 *   fails, online or not)
 */
async function guarded(work, message) {
  if (ui.busy) return; // a double tap
  ui.busy = true;
  try {
    await work();
  } catch (err) {
    console.warn(message, err);
    ui.problem = typeof message === "function" ? message() : message;
    ui.busy = false;
    await renderLibraryScreen();
  } finally {
    ui.busy = false;
  }
}

/** The army library screen */
export async function renderLibraryScreen() {
  // an army in play that no longer loads is cleared, with its game
  if (getArmySource() && !loadStoredArmy() && !getArmySource()) clearActive();
  const path = location.pathname;
  /** @type {LibraryEntry[]} */
  let entries = [];
  try {
    entries = await listEntries();
  } catch (err) {
    console.warn("Army library unavailable:", err);
    ui.problem ||=
      "Saved armies aren't available in this browser: an army you upload can't be saved, but you can still play it.";
  }
  // left for another screen while the library loaded
  if (location.pathname !== path) return;
  const shown = ui.problem;
  ui.problem = "";
  const hasArmies = entries.some((e) => e.type === "army");
  const wasRecovered = sessionStorage.getItem("tow-recovered");
  sessionStorage.removeItem("tow-recovered");
  renderScreen(() => {
    getApp().innerHTML = homeShell(`
      ${wasRecovered ? `<p class="text-wh-red text-sm text-center mt-4 mb-2">Your saved army couldn't be loaded and has been cleared. Please re-upload your army.</p>` : ""}
      ${shown ? `<p id="library-error" role="alert" class="text-wh-red text-sm mb-3">${escapeHtml(shown)}</p>` : ""}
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
    const box = app.querySelector("#upload-section");
    if (box?.classList.toggle("hidden") === false)
      box.scrollIntoView?.({ behavior: "smooth", block: "start" });
  });
  app.querySelector("#resume-btn")?.addEventListener("click", () => {
    navigate("/army");
  });
  for (const btn of app.querySelectorAll("[data-play]")) {
    const rowEl = /** @type {HTMLElement} */ (btn.closest("[data-army-id]"));
    const entry = byId.get(dataOf(rowEl, "armyId"));
    if (entry?.type === "army")
      btn.addEventListener("click", () =>
        guarded(
          () => openArmy(entry),
          () =>
            navigator.onLine
              ? `${displayName(entry)} couldn't be loaded. Delete it and upload its file again.`
              : `${displayName(entry)} couldn't be loaded offline. Try again with a connection.`,
        ),
      );
  }
  app.querySelector("#add-folder-btn")?.addEventListener("click", () =>
    guarded(async () => {
      const name = prompt("Folder name", "New folder")?.trim();
      if (!name) return;
      await addFolder(name);
      await renderLibraryScreen();
    }, "The folder couldn't be saved."),
  );
  for (const el of app.querySelectorAll("[data-army-id], [data-folder-id]")) {
    const rowEl = /** @type {HTMLElement} */ (el);
    const entry = byId.get(
      rowEl.dataset.armyId ?? rowEl.dataset.folderId ?? "",
    );
    if (!entry) continue;
    /**
     * @param {string} sel
     * @param {(btn: HTMLElement) => Promise<unknown>} act
     */
    const on = (sel, act) => {
      for (const btn of rowEl.querySelectorAll(`[data-menu] ${sel}`))
        btn.addEventListener("click", () =>
          guarded(async () => {
            await act(/** @type {HTMLElement} */ (btn));
            await renderLibraryScreen();
          }, "That change couldn't be saved."),
        );
    };
    on("[data-rename]", () => rename(entry));
    on("[data-delete]", () =>
      entry.type === "army" ? deleteArmy(entry) : removeFolder(entry, entries),
    );
    on("[data-move-to]", (btn) =>
      moveArmy(entry.id, dataOf(btn, "moveTo") || null),
    );
  }
  for (const btn of app.querySelectorAll("[data-toggle-folder]")) {
    const rowEl = /** @type {HTMLElement} */ (btn.closest("[data-folder-id]"));
    btn.addEventListener("click", () =>
      guarded(async () => {
        await toggleFolder(dataOf(rowEl, "folderId"));
        await renderLibraryScreen();
      }, "That change couldn't be saved."),
    );
  }
}
