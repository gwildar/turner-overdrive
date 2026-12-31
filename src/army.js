import { checkOwbList, owbToList } from "./parsers/from-owb.js";
import {
  isBattleBuilderList,
  bbToList,
} from "./parsers/from-battle-builder.js";
import { armyFromList } from "./parsers/army-from-list.js";
import {
  currentGame,
  getArmySource,
  saveArmySource,
  getArmySourceConverted,
  saveArmySourceConverted,
  clearArmy,
  applyActiveLores,
  saveSupplementVersion,
  getChaosRewards,
  getWeaponRolls,
  getRuses,
  getTracked,
} from "./state.js";
import { applyChaosRewards } from "./parsers/chaos-rewards.js";
import { applyGainedRules } from "./parsers/tracked.js";
import { applyRuses } from "./parsers/ruses.js";
import { applyWeaponRolls } from "./parsers/weapon-rolls.js";
import { rulesFromRolls } from "./core/rules/table-rolls.js";
import { SUPPLEMENT_VERSIONS } from "./data/supplements/index.js";

/**
 * An army list to the Army every screen reads: the app's own list format
 * (a converted Battle Builder list), or an Old World Builder (.owb.json)
 * export, which has "army" and category arrays (characters, core, …)
 * @param {any} json
 * @param {import("./state.js").GameState} [game] - the saved game; another
 *   for a list that isn't the player's own (their opponent's)
 * @returns {import("./types").Army}
 */
export function parseArmyList(json, game = currentGame()) {
  // New Recruit / BattleScribe rosters were supported in earlier versions
  if (json?.roster?.forces) {
    throw new Error(
      "New Recruit files are no longer supported. Export your list from Old World Builder (.owb.json) or Battle Builder (.bb.json) instead.",
    );
  }

  if (json?.format === "list") return armyFromList(json, game);

  if (isBattleBuilderList(json)) {
    throw new Error(
      "Battle Builder lists must be converted first (convertArmyFile).",
    );
  }

  // Old World Builder (also a Battle Builder list converted by an older
  // version of the app, still stored beside its file)
  if (
    json?.army !== undefined ||
    json?.characters !== undefined ||
    json?.core !== undefined
  ) {
    checkOwbList(json);
    return armyFromList(owbToList(json), game);
  }

  throw new Error(
    "Unrecognised army list format. Expected an Old World Builder (.owb.json) or Battle Builder (.bb.json) export.",
  );
}

/**
 * An uploaded army file in a form parseArmyList reads: Old World Builder
 * exports as they are; Battle Builder (.bb.json) exports converted to the
 * app's list format with its catalog (loaded only for those).
 * @param {any} json
 * @returns {Promise<any>}
 */
export async function convertArmyFile(json) {
  if (!isBattleBuilderList(json)) return json;
  const { default: catalog } =
    await import("./data/battle-builder-catalog.json");
  return bbToList(json, catalog);
}

/**
 * A stored Battle Builder list, converted with the current catalog when the
 * app started (prepareStoredArmy) or at import, so catalog fixes reach
 * lists imported before them.
 * @type {import("./parsers/types").OwbList | null}
 */
let convertedBattleBuilderList = null;

/**
 * Before the first screen: convert a stored Battle Builder list with the
 * current catalog. If the catalog can't be loaded (offline, not cached),
 * the copy converted at import is used instead.
 */
export async function prepareStoredArmy() {
  const source = getArmySource();
  if (!isBattleBuilderList(source)) return;
  try {
    convertedBattleBuilderList = await convertArmyFile(source);
    saveArmySourceConverted(convertedBattleBuilderList);
  } catch (err) {
    console.warn("Battle Builder list kept as converted at import:", err);
  }
}

/**
 * The stored list in the shape parseArmyList reads
 * @param {any} source
 */
function storedListToParse(source) {
  if (!isBattleBuilderList(source)) return source;
  return convertedBattleBuilderList ?? getArmySourceConverted();
}

/**
 * Parse a newly imported army file and store the file itself. Clears any
 * previous army along with its spell, lore and character choices.
 * @param {any} json - the list as parseArmyList reads it
 * @param {any} [original] - the file as uploaded, when it was converted
 *   (a Battle Builder list): that's what's stored, so it can be converted
 *   again as the catalog improves
 */
export function importArmy(json, original = json) {
  // A Battle Builder list names its Renegade rules version: use it, when
  // the app has that version, before parsing
  const composition =
    json?.format === "list" ? json.composition : json?.armyComposition;
  const versions = SUPPLEMENT_VERSIONS[composition] ?? [];
  if (versions.some((v) => v.id === json?.supplementVersion))
    saveSupplementVersion(composition, json.supplementVersion);
  const army = parseArmyList(json);
  clearArmy();
  saveArmySource(original);
  if (original !== json) {
    saveArmySourceConverted(json);
    convertedBattleBuilderList = json;
  }
  return army;
}

/**
 * Load the stored army by re-parsing the imported file, so the current data
 * and settings always apply.
 *
 * If the stored file no longer parses (e.g. a format the app has dropped),
 * the army is cleared and the setup screen asks the user to re-upload,
 * rather than every screen failing.
 */
export function loadStoredArmy() {
  const source = getArmySource();
  if (!source) return null;
  const list = storedListToParse(source);
  if (!list) return null; // a Battle Builder list not converted yet
  try {
    const army = applyActiveLores(parseArmyList(list));
    applyChaosRewards(army, getChaosRewards());
    applyWeaponRolls(army, getWeaponRolls());
    applyRuses(army, getRuses());
    return applyGainedRules(army, getTracked(), rulesFromRolls(currentGame()));
  } catch (err) {
    console.warn("Stored army could not be parsed and was cleared:", err);
    clearArmy();
    sessionStorage.setItem("tow-recovered", "1");
    return null;
  }
}

/** @param {import("./types").Army} army */
export function getCasters(army) {
  if (!army) return [];
  return army.units.filter((u) => u.isCaster);
}
