/**
 * Old World Builder (.owb.json) exports to the app's army list format
 * (ListArmy): its units in category lists, options and kit flagged active,
 * a Wizard's level nested under a "Wizard" option, points from each
 * option's cost, a composition's own rules. armyFromList does the rest.
 */

import { armyFromList, wizardLevelIn } from "./army-from-list.js";

/**
 * A Wizard's Level of Wizardry: from the active "Level N Wizard" option
 * (under "Wizard"), or a fixed level in the rules text ("Level 4 Wizard",
 * "Level 3 (or 4) Wizard": the first); null if neither says
 * @param {import("../types").OwbOption[] | undefined} options
 * @param {string} rulesText
 * @returns {number | null}
 */
function levelOfWizardry(options, rulesText) {
  /**
   * @param {import("../types").OwbOption[] | undefined} opts
   * @returns {number | null}
   */
  const fromOptions = (opts) => {
    for (const o of opts || []) {
      if (!o?.active) continue;
      /** @type {number | null} */
      const level = wizardLevelIn(o.name_en ?? "") ?? fromOptions(o.options);
      if (level) return level;
    }
    return null;
  };
  return fromOptions(options) ?? wizardLevelIn(rulesText);
}

/**
 * The names of the active options in a list (none if it isn't a list; a
 * nameless option is left out)
 * @param {import("../types").OwbOption[] | null | undefined} arr
 * @returns {string[]}
 */
function collectActive(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.flatMap((item) =>
    item.active && item.name_en ? [item.name_en] : [],
  );
}

/**
 * Calculate unit points from OWB raw data
 * @param {import("../types").OwbUnit} raw
 */
function calculateUnitPoints(raw) {
  let pts = (raw.points || 0) * (raw.strength || 1);

  /**
   * @param {import("../types").OwbOption[] | null | undefined} items
   * @param {boolean} [recurse] - count active options' own options too
   */
  const addActivePoints = (items, recurse = false) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item.active && item.points) {
        pts += item.perModel ? item.points * (raw.strength || 1) : item.points;
      } else if (item.stackableCount && item.points) {
        pts += item.points * item.stackableCount;
      }
      if (recurse && item.active && Array.isArray(item.options)) {
        addActivePoints(item.options, true);
      }
    }
  };

  addActivePoints(raw.equipment);
  addActivePoints(raw.armor);
  addActivePoints(raw.options, true);
  addActivePoints(raw.mounts);

  // Mount options (e.g. barding)
  if (Array.isArray(raw.mounts)) {
    for (const mount of raw.mounts) {
      if (mount.active) {
        addActivePoints(mount.options);
      }
    }
  }

  if (Array.isArray(raw.command)) {
    for (const cmd of raw.command) {
      if (cmd.active) {
        if (cmd.points) pts += cmd.points;
        // what the model is given: a Grail Monk's Blessed Triptych
        addActivePoints(cmd.options);
        if (Array.isArray(cmd.magic?.selected)) {
          for (const item of cmd.magic.selected) {
            pts += item.points || 0;
          }
        }
      }
    }
  }

  if (Array.isArray(raw.items)) {
    for (const slot of raw.items) {
      if (Array.isArray(slot.selected)) {
        for (const item of slot.selected) {
          if (item.perModel && item.perModelPoints != null) {
            pts += item.perModelPoints * (raw.strength || 1);
          } else {
            pts += (item.points || 0) * (item.amount || 1);
          }
        }
      }
    }
  }

  // Detachments (e.g. beasts in a Wood Elf Beast Pack)
  for (const det of raw.detachments || []) {
    pts += (det.points || 0) * (det.strength || 1);
  }

  return pts;
}

/**
 * Every item chosen in the unit's slots
 * @param {import("../types").OwbUnit} raw
 * @returns {import("../types").OwbItem[]}
 */
const selectedItems = (raw) =>
  Array.isArray(raw.items)
    ? raw.items.flatMap((slot) =>
        Array.isArray(slot.selected) ? slot.selected : [],
      )
    : [];

/**
 * The unit's special rules text: the composition's own if it has one
 * (ok-renegade overrides), then its active options' names (Ambushers,
 * Scouts, The Grail Vow)
 * @param {import("../types").OwbUnit} raw
 * @param {string} armyComposition
 * @param {string[]} activeOptions
 */
function rulesTextOf(raw, armyComposition, activeOptions) {
  const compositionRules =
    armyComposition &&
    typeof raw.armyComposition === "object" &&
    raw.armyComposition?.[armyComposition]?.specialRules?.name_en;
  return [
    compositionRules || raw.specialRules?.name_en || "",
    activeOptions.join(", "),
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * The list's unit categories, in the order they're read
 * @type {("characters" | "core" | "special" | "rare" | "mercenaries" | "allies" | "lords" | "heroes")[]}
 */
const OWB_CATEGORIES = [
  "characters",
  "core",
  "special",
  "rare",
  "mercenaries",
  "allies",
  "lords",
  "heroes",
];

/**
 * Check an Old World Builder list has what the parser relies on: its units
 * in category lists, each a unit with a name. A file that isn't one fails
 * here with a message saying what's wrong, not deep inside the parser.
 * @param {any} json
 */
export function checkOwbList(json) {
  const notOwb = "This doesn't look like an Old World Builder list";
  if (!json || typeof json !== "object" || Array.isArray(json))
    throw new Error(`${notOwb}.`);
  for (const category of OWB_CATEGORIES) {
    const units = json[category];
    if (units === undefined) continue;
    if (!Array.isArray(units))
      throw new Error(`${notOwb}: its "${category}" isn't a list of units.`);
    units.forEach((unit, i) => {
      if (!unit || typeof unit !== "object" || typeof unit.name_en !== "string")
        throw new Error(
          `${notOwb}: unit ${i + 1} in "${category}" has no name.`,
        );
    });
  }
  if (!OWB_CATEGORIES.some((c) => json[c]?.length))
    throw new Error("This army list has no units.");
}

/**
 * One unit of an Old World Builder list as the app's list format
 * @param {import("../types").OwbUnit} raw
 * @param {import("../types").UnitCategory} category
 * @param {string} composition
 * @returns {import("../types").ListUnit}
 */
function owbUnit(raw, category, composition) {
  const options = collectActive(raw.options);
  const listed = rulesTextOf(raw, composition, []);
  const mount = raw.mounts?.find?.((m) => m.active)?.name_en;
  const commandGroup = (raw.command ?? []).filter((cmd) => cmd.active);
  return {
    id: raw.id || "unknown",
    // checkOwbList made sure every unit has one
    name: raw.name_en ?? "",
    ...(raw.name ? { customName: raw.name } : {}),
    category,
    strength: raw.strength || 1,
    points: calculateUnitPoints(raw),
    equipment: collectActive(raw.equipment),
    armour: collectActive(raw.armor),
    options,
    rules: listed ? [listed] : [],
    // (a nameless item is left out)
    items: [
      ...selectedItems(raw).flatMap((item) =>
        item.name_en
          ? [
              {
                name: item.name_en,
                type: item.type,
                ...((item.amount ?? 1) > 1 ? { count: item.amount } : {}),
              },
            ]
          : [],
      ),
      // a command group's items, carried by that model
      ...commandGroup.flatMap((cmd) =>
        Array.isArray(cmd.magic?.selected)
          ? cmd.magic.selected.flatMap((mi) =>
              mi.name_en ? [{ name: mi.name_en, holder: cmd.name_en }] : [],
            )
          : [],
      ),
    ],
    mount: mount && mount !== "On foot" ? mount : null,
    command: commandGroup.map((cmd) => cmd.name_en ?? ""),
    lores: [...(raw.lores || [])],
    activeLore: raw.activeLore || null,
    wizardLevel: levelOfWizardry(
      raw.options,
      rulesTextOf(raw, composition, options),
    ),
    detachments: (raw.detachments || []).map((det) => ({
      id: det.id ?? "",
      name: det.name_en ?? "Detachment",
      strength: det.strength || 1,
      points: det.points || 0,
      equipment: collectActive(det.equipment),
      rules: det.specialRules?.name_en ? [det.specialRules.name_en] : [],
    })),
  };
}

/**
 * An Old World Builder list as the app's list format
 * @param {import("../types").OwbList} json - the parsed .owb.json file
 *   (checked by checkOwbList)
 * @returns {import("../types").ListArmy}
 */
function owbToList(json) {
  const composition = json.armyComposition || "";
  return {
    format: "list",
    name: json.name ?? "",
    army: json.army ?? "",
    composition,
    points: json.points ?? 0,
    units: OWB_CATEGORIES.flatMap((category) =>
      Array.isArray(json[category])
        ? json[category].map((raw) =>
            // (an older list's "lords" and "heroes" go through as they are)
            owbUnit(raw, /** @type {any} */ (category), composition),
          )
        : [],
    ),
  };
}

/**
 * Convert OWB export JSON to the app's Army
 * @param {any} json
 * @returns {import("../types").Army}
 */
export function fromOwb(json) {
  return armyFromList(owbToList(json));
}
