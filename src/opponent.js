/**
 * The opponent's list, for the charge odds: saved beside your army and read
 * with a game of its own, so neither changes the other
 */
import { convertArmyFile, parseArmyList } from "./army.js";
import { ownGame } from "./fight/rules/own-game.js";
import { getSupplementVersion } from "./state.js";
import { KEYS, KEY_SCOPES, load, removeAll, save } from "./state/storage.js";

/**
 * Its army. In the rules version its file names, or else the one you play
 * that army with
 * @param {any} list - as parseArmyList reads it
 */
function armyOf(list) {
  const army = parseArmyList(
    list,
    ownGame({
      version:
        list?.supplementVersion ??
        getSupplementVersion(list?.composition ?? list?.armyComposition),
    }),
  );
  if (!army.units.length) throw new Error("This army list has no units.");
  return army;
}

/**
 * Keep an uploaded file as the opponent's list
 * @param {any} file
 * @throws {Error} with what's wrong with the file; the last list stays
 */
export async function saveOpponent(file) {
  const list = await convertArmyFile(file);
  const army = armyOf(list);
  // the converted list too, in case the file no longer converts
  save(KEYS.opponentList, list === file ? { file } : { file, list });
  return army;
}

/**
 * The opponent's army, or null without one (or one that no longer reads)
 * @returns {Promise<import("./types").Army | null>}
 */
export async function loadOpponent() {
  /** @type {{ file?: any, list?: any }} */
  const saved = load(KEYS.opponentList, {});
  if (!saved.file) return null;
  try {
    return armyOf(await convertArmyFile(saved.file));
  } catch (err) {
    console.warn("Opponent's list couldn't be read from its file:", err);
  }
  try {
    return saved.list ? armyOf(saved.list) : null;
  } catch {
    return null;
  }
}

export const removeOpponent = () => removeAll(KEY_SCOPES.opponent);
