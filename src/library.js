/**
 * The saved-army library: every army file uploaded, and the folders they
 * sit in, kept on the device in IndexedDB (localStorage is too small to
 * share with a game). Playing an army copies its file into the active
 * army's slot in localStorage (see screens/library.js); nothing else reads
 * the library.
 *
 *   const entry = await addArmy(file);
 *   for (const e of await listEntries()) …
 */
import { isBattleBuilderList } from "./parsers/from-battle-builder.js";
import { formatSlug } from "./utils/format.js";

const DB_NAME = "turner-overdrive";
/** Changed only when records change shape: a change wipes the library */
const DB_VERSION = 1;
const STORE = "library";

/**
 * @typedef {{ id: string, type: "army", name: string,
 *   customName: string | null, faction: string, points: number | null,
 *   format: "owb" | "bb", sourceId: string | null, file: any,
 *   folderId: string | null, order: number, addedAt: string,
 *   updatedAt: string }} ArmyEntry
 * @typedef {{ id: string, type: "folder", name: string, open: boolean,
 *   order: number }} FolderEntry
 * @typedef {ArmyEntry | FolderEntry} LibraryEntry
 */

/** @returns {Promise<IDBDatabase>} */
function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // a new shape: the old records go (no fallbacks)
      if (db.objectStoreNames.contains(STORE)) db.deleteObjectStore(STORE);
      db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Run some work on the store in one transaction
 * @template T
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => Promise<T> | T} work
 * @returns {Promise<T>}
 */
async function withStore(mode, work) {
  const db = await open();
  try {
    const tx = db.transaction(STORE, mode);
    const done = new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    // both awaited together: a failed transaction is never left unhandled
    const [result] = await Promise.all([work(tx.objectStore(STORE)), done]);
    return result;
  } finally {
    db.close();
  }
}

/**
 * @template T
 * @param {IDBRequest<T>} req
 * @returns {Promise<T>}
 */
const request = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/**
 * What the list shows of an army file: its name, army, points, format and
 * its own id (to spot a re-upload)
 * @param {any} file
 * @returns {{ name: string, faction: string, points: number | null,
 *   format: "owb" | "bb", sourceId: string | null }}
 */
export function armyMeta(file) {
  const bb = isBattleBuilderList(file);
  const slug = bb
    ? String(file.factionId ?? "")
        .split("/")
        .pop()
    : file.army;
  const points = bb ? file.pointsLimit : file.points;
  return {
    name:
      typeof file.name === "string" && file.name ? file.name : "Unnamed army",
    faction: slug ? formatSlug(slug) : "Unknown Faction",
    points: typeof points === "number" ? points : null,
    format: bb ? "bb" : "owb",
    sourceId: file.id ?? null,
  };
}

/** @param {ArmyEntry} entry - the name the list shows */
export const displayName = (entry) => entry.customName ?? entry.name;

/** @returns {Promise<LibraryEntry[]>} everything, in the user's order */
export async function listEntries() {
  const all = await withStore("readonly", (s) =>
    request(/** @type {IDBRequest<LibraryEntry[]>} */ (s.getAll())),
  );
  return all.sort((a, b) => a.order - b.order);
}

/**
 * @param {string} id
 * @returns {Promise<LibraryEntry | null>}
 */
export async function getEntry(id) {
  const e = await withStore("readonly", (s) => request(s.get(id)));
  return e ?? null;
}

/**
 * The saved army uploaded from this file before (the file's own id)
 * @param {string | null} sourceId
 * @returns {Promise<ArmyEntry | null>}
 */
export async function findBySourceId(sourceId) {
  if (!sourceId) return null;
  const all = await listEntries();
  return (
    /** @type {ArmyEntry | undefined} */ (
      all.find((e) => e.type === "army" && e.sourceId === sourceId)
    ) ?? null
  );
}

/** @param {LibraryEntry} entry */
const put = (entry) =>
  withStore("readwrite", (s) => request(s.put(entry))).then(() => entry);

/** The next place at the end of the list */
async function nextOrder() {
  const all = await listEntries();
  return all.reduce((max, e) => Math.max(max, e.order), -1) + 1;
}

/**
 * Save an uploaded army file, last in the list
 * @param {any} file
 * @returns {Promise<ArmyEntry>}
 */
export async function addArmy(file) {
  const now = new Date().toISOString();
  /** @type {ArmyEntry} */
  const entry = {
    id: `army-${crypto.randomUUID()}`,
    type: "army",
    ...armyMeta(file),
    customName: null,
    file,
    folderId: null,
    order: await nextOrder(),
    addedAt: now,
    updatedAt: now,
  };
  return /** @type {Promise<ArmyEntry>} */ (put(entry));
}

/**
 * @param {string} id
 * @returns {Promise<LibraryEntry>}
 */
async function mustGet(id) {
  const e = await getEntry(id);
  if (!e) throw new Error(`No saved army or folder ${id}`);
  return e;
}

/**
 * A new file for a saved army: its name, place and folder stay
 * @param {string} id
 * @param {any} file
 * @returns {Promise<ArmyEntry>}
 */
export async function replaceArmy(id, file) {
  const old = /** @type {ArmyEntry} */ (await mustGet(id));
  return /** @type {Promise<ArmyEntry>} */ (
    put({
      ...old,
      ...armyMeta(file),
      file,
      updatedAt: new Date().toISOString(),
    })
  );
}

/** @param {string} id */
export async function deleteEntry(id) {
  await withStore("readwrite", (s) => request(s.delete(id)));
}

/**
 * An army's own name in the list (its file keeps its name), or a
 * folder's name
 * @param {string} id
 * @param {string} name
 */
export async function renameEntry(id, name) {
  const e = await mustGet(id);
  await put(e.type === "army" ? { ...e, customName: name } : { ...e, name });
}

/**
 * Put an army in a folder (or none), last there
 * @param {string} id
 * @param {string | null} folderId
 */
export async function moveArmy(id, folderId) {
  const e = /** @type {ArmyEntry} */ (await mustGet(id));
  await put({ ...e, folderId, order: await nextOrder() });
}

/**
 * @param {string} name
 * @returns {Promise<FolderEntry>}
 */
export async function addFolder(name) {
  return /** @type {Promise<FolderEntry>} */ (
    put({
      id: `folder-${crypto.randomUUID()}`,
      type: "folder",
      name,
      open: true,
      order: await nextOrder(),
    })
  );
}

/**
 * Delete a folder, and its armies too or not (they go to the top level)
 * @param {string} id
 * @param {{ deleteArmies: boolean }} opts
 */
export async function deleteFolder(id, { deleteArmies }) {
  const inside = (await listEntries()).filter(
    (e) => e.type === "army" && e.folderId === id,
  );
  // requests issued together: no awaiting inside the transaction
  await withStore("readwrite", (s) => {
    for (const e of inside)
      if (deleteArmies) s.delete(e.id);
      else s.put({ ...e, folderId: null });
    s.delete(id);
  });
}

/**
 * Open or close a folder
 * @param {string} id
 */
export async function toggleFolder(id) {
  const e = /** @type {FolderEntry} */ (await mustGet(id));
  await put({ ...e, open: !e.open });
}
