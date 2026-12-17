/**
 * Reading a list's unit, its kit: what the unit and each model carry, the
 * items it names, its command group and detachments
 */

import { RANGED_WEAPONS, COMBAT_WEAPONS } from "../../data/weapons.js";
import { ARMOUR } from "../../data/equipment.js";
import { resolveWeapons, resolveShootingWeapons } from "../weapons.js";
import { resolveSpecialRules, resolveStats, itemKey } from "../resolve.js";
import {
  withoutArmyTag,
  withoutFootnote,
  withoutBrackets,
} from "../../utils/kit.js";
import { MAGIC_ITEM_NAMES } from "./items.js";

/**
 * The unit's command group: General, BSB, standard, musician, champion
 * @param {string[]} command - its members' names
 */
export function commandFlagsOf(command) {
  const active = command.map((name) => name.toLowerCase());
  return {
    isGeneral: active.includes("general"),
    isBSB: active.includes("battle standard bearer"),
    hasChampion: active.some(
      (n) =>
        !n.includes("standard bearer") &&
        !n.includes("musician") &&
        !n.includes("general"),
    ),
    hasStandard: active.some((n) => n.includes("standard bearer")),
    hasMusician: active.some((n) => n.includes("musician")),
  };
}

/**
 * A detachment (the beasts in a Wood Elf Beast Pack)
 * @param {import("../../types").ListDetachment} det
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function parseDetachment(det, ruleset) {
  return {
    id: det.id,
    name: det.name,
    strength: det.strength,
    points: det.points,
    stats: resolveStats(det.id, det.name, ruleset),
    weapons: resolveWeapons(det.equipment, [], ruleset),
    specialRules: resolveSpecialRules(det.rules.join(", "), ruleset),
  };
}

/**
 * Kit a list gives one model of a unit, named in brackets after it:
 * "Dragonblade (Prince Ulther), Great weapon (Borri Forkbeard)". Parts whose
 * bracket names one of the unit's profiles go to that profile; the rest
 * ("Hand weapons (Hooves)", "Sword of Might (Champion)") stay the unit's.
 * @param {string[]} equipment - the list's kit strings
 * @param {import("../../data/types").UnitProfile[]} stats - the unit's profiles
 * @returns {{ shared: string[], byModel: Record<string, string[]> }}
 */
function splitModelKit(equipment, stats) {
  const bare = (/** @type {string} */ n) => withoutBrackets(n).toLowerCase();
  // the unit's own models, not a mount's line (T "-" or "(+N)", Ld "-"):
  // "Horns of Stone (Stonehorn)" is the mount's weapon, as before
  const models = stats.filter(
    (l) => !(l.Ld === "-" && (l.T === "-" || String(l.T).startsWith("(+"))),
  );
  const profileFor = (/** @type {string} */ owner) =>
    models.find((l) => {
      const name = bare(l.Name ?? "");
      // or the last words of its name, plural: "(Warriors)", "(Horsemen)"
      // for a Royal Host Warrior, a Royal Host Horseman
      const one = owner.replace(/men$/, "man").replace(/s$/, "");
      return (
        name &&
        (name.startsWith(owner) ||
          owner.startsWith(name) ||
          name.endsWith(` ${one}`))
      );
    })?.Name;
  /** @type {Record<string, string[]>} */
  const byModel = {};
  const shared = equipment
    .map((e) =>
      e
        .split(/,(?![^()]*\))/)
        .map((p) => p.trim())
        .filter((part) => {
          const m = part.match(/^(.+?)\s*\(([^)]+)\)$/);
          const profile = m && profileFor(m[2].trim().toLowerCase());
          if (!profile) return true;
          (byModel[profile] ??= []).push(m[1]);
          return false;
        })
        .join(", "),
    )
    .filter(Boolean);
  return { shared, byModel };
}

/**
 * A unit's magic items by name: the unit's, those named among its gear
 * (named characters), then its command group's ("Sword of Might
 * (Champion)"). A magic weapon in a unit (not a character) is its
 * champion's: only characters and champions carry them (Battle Builder
 * lists a Marauder Headman's Taskmaster's Scourge as the unit's)
 * @param {import("../../types").ListUnit} u
 * @param {string[]} kit - its equipment and armour
 */
export function listItemsOf(u, kit) {
  const items = u.items.map((i) =>
    !i.holder && i.type === "weapon" && u.category !== "characters"
      ? { ...i, holder: "Champion" }
      : i,
  );
  const magicItemNames = items.filter((i) => !i.holder).map((i) => i.name);
  for (const part of kit.flatMap((e) => e.split(",").map((s) => s.trim())))
    if (MAGIC_ITEM_NAMES.has(itemKey(part))) magicItemNames.push(part);
  /** @type {Set<string>} */
  const commandItems = new Set();
  for (const item of items.filter((i) => i.holder)) {
    magicItemNames.push(`${item.name} (${item.holder})`);
    // without a footnote mark ("Rune of Fury*"), as its item is named
    commandItems.add(withoutFootnote(item.name).toLowerCase());
  }
  return { items, magicItemNames, commandItems };
}

/**
 * Each model's own weapons, by profile name (a magic one replaces its
 * mundane weapons); not the hand weapon a model with none would default to
 * @param {Record<string, string[]>} byModel - the kit the list gives each model
 * @param {import("../resolve.js").Ruleset} ruleset
 * @param {string} army
 * @param {Record<string, import("../../types").CountedOption[]>} [counted] -
 *   kit some of a profile's models carry ("Packmaster, Whip" ×1)
 */
export function modelKitOf(byModel, ruleset, army, counted = {}) {
  /** @type {Record<string, any[]>} */
  const modelKit = {};
  for (const [profile, parts] of Object.entries(byModel)) {
    const magic = parts.filter((p) => MAGIC_ITEM_NAMES.has(itemKey(p)));
    const own = resolveWeapons(parts, magic, ruleset, { army }).filter(
      (w) =>
        w.name !== "Hand Weapon" || parts.some((p) => /hand weapon/i.test(p)),
    );
    if (own.length) modelKit[profile] = own;
  }
  for (const [profile, parts] of Object.entries(counted))
    for (const { name, count } of parts)
      for (const w of resolveWeapons([name], [], ruleset, { army }))
        if (w.name !== "Hand Weapon")
          (modelKit[profile] ??= []).push({ ...w, models: count });
  return modelKit;
}

/**
 * A name a weapon or armour table has, as a whole word ("Light armour",
 * not "Veteran")
 * @param {string} name
 */
const namesKit = (name) => {
  const lower = withoutArmyTag(name).toLowerCase();
  return [COMBAT_WEAPONS, RANGED_WEAPONS, ARMOUR].some((table) =>
    Object.keys(table).some((k) =>
      new RegExp(
        `\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:e?s)?\\b`,
      ).test(lower),
    ),
  );
};

/**
 * The weapons and armour the list gives the unit, a piece each ("Thrusting
 * spears"), as the army list sheet shows them: its equipment and armour
 * (its profile's when the list names none), and the options that are kit
 * ("Light armour"); not its magic items
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 * @returns {string[]}
 */
export function kitOf(u, stats) {
  const pieces = (/** @type {string[]} */ list) =>
    list.flatMap((e) => e.split(",").map((p) => p.trim())).filter(Boolean);
  const equipment =
    u.equipment.length === 0 && stats.length === 1
      ? (stats[0]?.equipment ?? [])
      : u.equipment;
  return [
    ...pieces([...equipment, ...u.armour]),
    ...pieces(u.options).filter(namesKit),
    // kit some of its models carry: "Pistols ×3"
    ...(u.counted ?? [])
      .filter((c) => namesKit(c.name))
      .map((c) => (c.count < u.strength ? `${c.name} ×${c.count}` : c.name)),
  ].filter(
    (p) =>
      !MAGIC_ITEM_NAMES.has(itemKey(p)) &&
      // a list's armour can be its save ("4+", "No armour")
      !/^(\d\+|no armour|armour value\b.*)$/i.test(p),
  );
}

/**
 * The list's kit: what the unit shares (shared), with its profile's kit
 * when the list names none (equipment), and what one model has
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 */
export function listKitSplit(u, stats) {
  // kit the list gives one model ("Dragonblade (Prince Ulther)") is that
  // model's alone
  const listKit = [...u.equipment, ...u.options];
  const { shared, byModel } = stats[0]?.perModelKit
    ? splitModelKit(listKit, stats)
    : { shared: listKit, byModel: {} };
  // combat weapons from the shared kit; shooting from all of it (a
  // "Harpoon launcher (Ogre Crew)" still shoots)
  const equipment = [...shared];
  // A list that names no equipment at all (Battle Builder's Merwyrm): the
  // unit's own kit from its profile (a single-profile unit only: a Squig
  // Herd's kit is split between herders and squigs)
  if (u.equipment.length === 0 && stats.length === 1 && stats[0]?.equipment)
    equipment.push(...stats[0].equipment);
  // each profile's own kit, from its data (a Squig Herd's Herders' hand
  // weapons, its Squigs' huge gobs), with what the list gives it
  for (const l of stats)
    if (l.profileKit && l.equipment)
      byModel[l.Name] = [...l.equipment, ...(byModel[l.Name] ?? [])];
  return { shared, equipment, byModel };
}

/**
 * The unit's weapons, then those some of its models carry, each saying
 * how many (a Motley Crew's 5 additional hand weapons, 3 pistols); not a
 * weapon the whole unit has
 * @param {{ counted: import("../../types").CountedOption[], strength: number }} kitCounts
 *   - its counts that are kit, and its models (countedModelsOf)
 * @param {{ weapons: import("../../types").ResolvedWeapon[], shootingWeapons: import("../../types").ResolvedShootingWeapon[] }} whole - the unit's own
 * @param {{ ruleset: import("../resolve.js").Ruleset, army: string }} of
 */
export function withCountedWeapons(
  { counted, strength },
  whole,
  { ruleset, army },
) {
  const weapons = [...whole.weapons];
  const shootingWeapons = [...whole.shootingWeapons];
  for (const { name, count } of counted) {
    const lower = name.toLowerCase();
    // how many carry it, unless every model does (4 great weapons, 4 Minotaurs)
    const some = count < strength ? { models: count } : {};
    // only a name a weapon has: resolveWeapons gives a model with none a
    // hand weapon
    if (Object.keys(ruleset.combatWeapons).some((k) => lower.includes(k)))
      for (const w of resolveWeapons([name], [], ruleset, { army }))
        if (!weapons.some((x) => x.name === w.name))
          weapons.push({ ...w, ...some });
    for (const w of resolveShootingWeapons([name], ruleset))
      if (!shootingWeapons.some((x) => x.name === w.name))
        shootingWeapons.push({ ...w, ...some });
  }
  return { weapons, shootingWeapons };
}
