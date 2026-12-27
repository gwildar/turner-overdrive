/**
 * Old World Builder (.owb.json) exports to the app's army list format
 * (ListArmy): its units in category lists, options and kit flagged active,
 * a Wizard's level nested under a "Wizard" option, points from each
 * option's cost, a composition's own rules. armyFromList does the rest.
 */

import { wizardLevelIn } from "./list/casting.js";
import { LORES } from "../data/spells.js";
import { findAnyRule } from "../data/special-rules.js";

/**
 * The app's key for a lore Old World Builder names: "lore-of-the-wilds" →
 * "the-wilds"
 * @param {string} id
 */
function loreKey(id) {
  const bare = id.replace(/^lore-of-/, "");
  return !LORES[id] && LORES[bare] ? bare : id;
}

/**
 * A Wizard's Level of Wizardry: from the active "Level N Wizard" option
 * (under "Wizard"), or a fixed level in the rules text ("Level 4 Wizard",
 * "Level 3 (or 4) Wizard": the first); null if neither says
 * @param {import("./types").OwbOption[] | undefined} options
 * @param {string} rulesText
 * @returns {number | null}
 */
function levelOfWizardry(options, rulesText) {
  /**
   * @param {import("./types").OwbOption[] | undefined} opts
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
 * nameless option is left out), each followed by the choices active in it
 * ("Mark of Chaos": "Mark of Khorne"; "Formation": "Open Order"), but not a
 * choice of nothing ("None")
 * @param {import("./types").OwbOption[] | null | undefined} arr
 * @returns {string[]}
 */
function collectActive(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.flatMap((item) =>
    item.active && item.name_en
      ? [
          item.name_en,
          ...collectActive(item.options).filter((n) => n !== "None"),
        ]
      : [],
  );
}

/**
 * Options some of a unit's models take, with how many ("Any model may
 * take…": Old World Builder's stackable options, 3 Pistols)
 * @param {...(import("./types").OwbOption[] | null | undefined)} groups
 * @returns {{ name: string, count: number }[]}
 */
function collectCounted(...groups) {
  return groups.flatMap((arr) =>
    Array.isArray(arr)
      ? arr.flatMap((item) =>
          item.stackable && countOf(item) > 0 && item.name_en
            ? [{ name: item.name_en, count: countOf(item) }]
            : [],
        )
      : [],
  );
}

/**
 * How many an option is taken, as Old World Builder counts it: its count,
 * else its minimum (an untouched cohort's 10 Warriors, which the list
 * doesn't record)
 * @param {import("./types").OwbOption} item
 */
const countOf = (item) => Number(item.stackableCount) || item.minimum || 0;

/**
 * The points of a list's options: active ones (per model if they say so),
 * and those taken several times
 * @param {import("./types").OwbOption[] | null | undefined} items
 * @param {number} strength - the unit's models
 * @param {boolean} [recurse] - count active options' own options too
 * @returns {number}
 */
function optionPoints(items, strength, recurse = false) {
  if (!Array.isArray(items)) return 0;
  let pts = 0;
  for (const item of items) {
    if (item.active && item.points)
      pts += item.perModel ? item.points * strength : item.points;
    else if (item.stackable && item.points) pts += item.points * countOf(item);
    if (recurse && item.active && Array.isArray(item.options))
      pts += optionPoints(item.options, strength, true);
  }
  return pts;
}

/**
 * Its command group's points: each model, what it's given (a Grail Monk's
 * Blessed Triptych) and its magic items
 * @param {import("./types").OwbUnit} raw
 * @param {number} strength
 */
function commandPoints(raw, strength) {
  let pts = 0;
  for (const cmd of Array.isArray(raw.command) ? raw.command : []) {
    if (!cmd.active) continue;
    pts += (cmd.points || 0) + optionPoints(cmd.options, strength);
    for (const item of Array.isArray(cmd.magic?.selected)
      ? cmd.magic.selected
      : [])
      pts += item.points || 0;
  }
  return pts;
}

/**
 * Its magic items' points (some per model)
 * @param {import("./types").OwbUnit} raw
 * @param {number} strength
 */
function itemPoints(raw, strength) {
  let pts = 0;
  for (const slot of Array.isArray(raw.items) ? raw.items : [])
    for (const item of Array.isArray(slot.selected) ? slot.selected : [])
      pts +=
        item.perModel && item.perModelPoints != null
          ? item.perModelPoints * strength
          : (item.points || 0) * (item.amount || 1);
  return pts;
}

/**
 * Calculate unit points from OWB raw data
 * @param {import("./types").OwbUnit} raw
 */
function calculateUnitPoints(raw) {
  const strength = raw.strength || 1;
  const activeMounts = Array.isArray(raw.mounts)
    ? raw.mounts.filter((m) => m.active)
    : [];
  return (
    (raw.points || 0) * strength +
    optionPoints(raw.equipment, strength) +
    optionPoints(raw.armor, strength) +
    optionPoints(raw.options, strength, true) +
    optionPoints(raw.mounts, strength) +
    // mount options (barding)
    activeMounts.reduce((n, m) => n + optionPoints(m.options, strength), 0) +
    commandPoints(raw, strength) +
    itemPoints(raw, strength) +
    // detachments (the beasts in a Wood Elf Beast Pack)
    (raw.detachments || []).reduce(
      (n, det) => n + (det.points || 0) * (det.strength || 1),
      0,
    )
  );
}

/**
 * Every item chosen in the unit's slots
 * @param {import("./types").OwbUnit} raw
 * @returns {import("./types").OwbItem[]}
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
 * @param {import("./types").OwbUnit} raw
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
 * The options the unit took: its own, an exclusive "command" entry it
 * picked (a Renegade Crowns character's Infamous Origin, not a model), and
 * what a command model is given that is a rule (a Grail Monk's Blessed
 * Triptych; not a champion's choice of weapon)
 * @param {import("./types").OwbUnit} raw
 * @param {NonNullable<import("./types").OwbUnit["command"]>} commandGroup
 */
function optionsOf(raw, commandGroup) {
  const upgrades = (raw.command ?? []).filter((cmd) => cmd.exclusive);
  return [
    ...collectActive(raw.options),
    ...collectActive(upgrades),
    ...commandGroup.flatMap((cmd) =>
      collectActive(cmd.options).filter(findAnyRule),
    ),
  ];
}

/**
 * The armour, shield and barding the unit paid points for
 * @param {import("./types").OwbUnit} raw
 */
const paidArmour = (raw) =>
  [raw.armor, raw.equipment, raw.options]
    .flatMap((group) => (Array.isArray(group) ? group : []))
    .filter((o) => o.active && o.points)
    .map((o) => o.name_en ?? "")
    .filter((name) => /armour|shield|barding/i.test(name));

/**
 * One unit of an Old World Builder list as the app's list format
 * @param {import("./types").OwbUnit} raw
 * @param {import("../types").UnitCategory} category
 * @param {string} composition
 * @returns {import("../types").ListUnit}
 */
function owbUnit(raw, category, composition) {
  // an exclusive "command" entry is an upgrade the unit picks one of (a
  // Renegade Crowns character's Infamous Origin), not a model
  const commandGroup = (raw.command ?? []).filter(
    (cmd) => cmd.active && !cmd.exclusive,
  );
  const options = optionsOf(raw, commandGroup);
  const listed = rulesTextOf(raw, composition, []);
  const ridden = raw.mounts?.find?.((m) => m.active);
  const mount = ridden?.name_en;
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
    paidArmour: paidArmour(raw),
    options,
    counted: collectCounted(raw.equipment, raw.armor, raw.options),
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
    mountOptions: collectActive(ridden?.options),
    command: commandGroup.map((cmd) => cmd.name_en ?? ""),
    lores: (raw.lores || []).map(loreKey),
    activeLore: raw.activeLore ? loreKey(raw.activeLore) : null,
    wizardLevel: levelOfWizardry(
      raw.options,
      rulesTextOf(raw, composition, options),
    ),
    detachments: (raw.detachments || []).map((det) => ({
      id: det.id ?? "",
      name: det.name_en ?? "Detachment",
      strength: det.strength || 1,
      points: det.points || 0,
      // ticked, or counted (a Warherd's Gors: "Hand weapons, Shields" ×11)
      equipment: [
        ...collectActive(det.equipment),
        ...collectCounted(det.equipment).map((c) => c.name),
      ],
      rules: det.specialRules?.name_en ? [det.specialRules.name_en] : [],
    })),
  };
}

/**
 * An Old World Builder list as the app's list format
 * @param {import("./types").OwbList} json - the parsed .owb.json file
 *   (checked by checkOwbList)
 * @returns {import("../types").ListArmy}
 */
export function owbToList(json) {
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
