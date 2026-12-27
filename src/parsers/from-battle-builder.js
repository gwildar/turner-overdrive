/**
 * Battle Builder (oldworldrankings.com/builder) .bb.json import.
 *
 * A .bb.json export holds only ids: unit entries, the options picked in each
 * selection group, and traits (magic items and the like). This turns one
 * into the app's army list format (ListArmy) with the compact catalog built
 * by scripts/build-battle-builder-catalog.mjs; armyFromList does the rest.
 * The converted list is stored beside the file, so the catalog is only
 * needed when the file is converted.
 */

import { LORES, LORE_NAME_TO_KEY } from "../data/spells.js";
import { RANGED_WEAPONS, COMBAT_WEAPONS, getWeapon } from "../data/weapons.js";
import { findAnyRule } from "../data/special-rules.js";
import { ruleKey } from "../utils/rules.js";
import { resolveStats, CORE_RULESET } from "./resolve.js";
import { wizardLevelIn } from "./list/casting.js";
import { singular } from "../utils/kit.js";

/**
 * A unit in a .bb.json list: its catalog entry, size, and what was picked
 * @typedef {{ unitEntryId: string, quantity?: number, customName?: string,
 *   categoryOverride?: string, traitIds?: string[],
 *   modelQuantities?: Record<string, number>,
 *   selectedOptions?: { groupId: string, optionId: string, quantity?: number }[] }} BbListUnit
 */

/** @param {any} json */
export function isBattleBuilderList(json) {
  return (
    typeof json?.factionId === "string" &&
    Array.isArray(json?.units) &&
    json.units.every(
      (/** @type {any} */ u) => typeof u?.unitEntryId === "string",
    )
  );
}

/** @type {string[]} */
const CATEGORIES = [
  "characters",
  "core",
  "special",
  "rare",
  "mercenaries",
  "allies",
];

/**
 * Battle Builder unit entries whose slug differs from the app's unit key
 * (stats are looked up by the key at the front of a unit's id)
 * @type {Record<string, string>}
 */
const UNIT_KEYS = {
  // The VC Renegade draft's Vampire Lord (its Vampire Count)
  "tow/vampire-counts/vampire-lord": "vampire-count-renegade",
  // Wild Herd's Centigor Chieftain is the Warhoof
  "tow/beastmen-brayherds/centigor-chieftain": "warhoof",
  "tow/daemons-of-chaos/herald-of-khorne": "daemonic-herald-of-khorne",
  "tow/daemons-of-chaos/herald-of-nurgle": "daemonic-herald-of-nurgle",
  "tow/daemons-of-chaos/herald-of-slaanesh": "daemonic-herald-of-slaanesh",
  "tow/daemons-of-chaos/herald-of-tzeentch": "daemonic-herald-of-tzeentch",
  "tow/daemons-of-chaos/herald-of-khorne-renegade":
    "daemonic-herald-of-khorne-renegade",
  "tow/daemons-of-chaos/herald-of-nurgle-renegade":
    "daemonic-herald-of-nurgle-renegade",
  "tow/daemons-of-chaos/herald-of-slaanesh-renegade":
    "daemonic-herald-of-slaanesh-renegade",
  "tow/daemons-of-chaos/herald-of-tzeentch-renegade":
    "daemonic-herald-of-tzeentch-renegade",
  "tow/daemons-of-chaos/daemon-prince": "daemon-prince-daemons-of-chaos",
  "tow/warriors-of-chaos/daemon-princes": "daemon-prince-warriors-of-chaos",
  "tow/warriors-of-chaos/galrauch-the-great-drake": "galrauch",
  "tow/warriors-of-chaos/gigantic-spawn": "gigantic-spawn-of-chaos",
  "tow/dark-elves/dark-elf-crossbowmen": "repeater-crossbowmen",
  "tow/dwarfen-mountain-holds/bolt-thrower": "bolt-thrower-dwarfs",
  "tow/dwarfen-mountain-holds/cannon": "cannon-dwarfs",
  "tow/dwarfen-mountain-holds/dwarf-engineer": "engineer",
  "tow/dwarfen-mountain-holds/dwarf-engineer-sappers": "engineer-sapper",
  // "engineer" is the Dwarf Engineer's key
  "tow/empire-of-man/engineer": "empire-engineer",
  "tow/empire-of-man/great-cannon": "great-cannon-empire",
  "tow/empire-of-man/mortar": "mortar-empire",
  "tow/kingdom-of-bretonnia/sergeants-at-arms": "sergeant-at-arms",
  "tow/kingdom-of-bretonnia/battle-pilgrims-grail-reliquae": "battle-pilgrims",
  "tow/kingdom-of-bretonnia/yeoman-guard": "yeomen-guard",
  "tow/tomb-kings-of-khemri/skeleton-warriors": "skeleton-warriors-tomb-kings",
  "tow/vampire-counts/skeleton-warriors": "skeleton-warriors-vampire-counts",
  "tow/wood-elf-realms/treemen": "treeman",
  "tow/wood-elf-realms/treemen-ancients": "treeman-ancient",
  "tow/wood-elf-realms/araloth": "araloth-lord-of-talsyn",
  "tow/chaos-dwarfs/chaos-dwarf-despot": "despot",
  "tow/chaos-dwarfs/k-daai-fireborn": "k'daai-fireborn",
  "tow/chaos-dwarfs/taur-ruk": "bull-centaur-taur'ruk",
};

/**
 * Units shown by another name ("Dark Elf Crossbowmen" carry repeaters)
 * @type {Record<string, string>}
 */
const UNIT_NAMES = {
  "tow/dark-elves/dark-elf-crossbowmen": "Repeater Crossbowmen",
};

/**
 * The app's lore key for a lore option, by its name with or without "Lore
 * of" ("Lore of the Wilds" → "the-wilds", "Lore of Daemonology" →
 * "daemonology")
 * @param {string} id - the option's id
 * @param {string} name - the option's name
 */
function loreKey(id, name) {
  if (LORES[id]) return id;
  const n = name.toLowerCase();
  const bare = n.replace(/^lore of /, "");
  return (
    LORE_NAME_TO_KEY[n] ??
    LORE_NAME_TO_KEY[`lore of ${n}`] ??
    LORE_NAME_TO_KEY[bare] ??
    LORE_NAME_TO_KEY[`lore of ${bare}`] ??
    id
  );
}

/**
 * A weapon's name with its army tag when the app has a version of that
 * weapon for the army: "Fiery breath" in a Dark Elves list is
 * "Fiery breath {dark elves}" (the War Hydra's, unlike the Salamander's, is
 * as strong as its remaining Wounds)
 * @param {string} name
 * @param {string} army - e.g. "dark-elves"
 */
function withFactionTag(name, army) {
  const tag = (OWB_TAGS[army] ?? army).replace(/-/g, " ");
  const tagged = `${name.toLowerCase()} {${tag}}`;
  return RANGED_WEAPONS[tagged] || COMBAT_WEAPONS[tagged]
    ? `${name} {${tag}}`
    : name;
}

/** Factions Old World Builder tags by another name ("Steam gun {dwarfs}") */
/** @type {Record<string, string>} */
const OWB_TAGS = { "dwarfen-mountain-holds": "dwarfs" };

/** Armour and shields can sit in "equipment" groups */
const ARMOUR_RE = /armour|shield|barding|armor/i;

/**
 * A unit entry as the list's force template changes it (Renegade costs,
 * options and rules): the template's changed fields replace the entry's;
 * changed option groups replace whole groups, null removing one.
 * @param {any} entry - a catalog unit entry
 * @param {any} override - the template's changes to it
 * @returns {any}
 */
function withOverrides(entry, override) {
  if (!entry || !override) return entry;
  const merged = { ...entry, ...override };
  for (const k of Object.keys(override))
    if (override[k] === null) delete merged[k];
  if (override.g) {
    merged.g = { ...entry.g };
    for (const [id, group] of Object.entries(override.g)) {
      if (group === null) delete merged.g[id];
      else merged.g[id] = group;
    }
  }
  return merged;
}

/**
 * "tow/dark-elves/de-renegade-v1" → "de-renegade"; grand army → the army.
 * @param {string | null | undefined} forceTemplateId
 * @param {string} army
 */
function compositionOf(forceTemplateId, army) {
  const id =
    String(forceTemplateId ?? "")
      .split("/")
      .pop() ?? "";
  if (!id || id === "grand-army") return army;
  return id.replace(/-v\d+$/, "");
}

/**
 * Kit a group gives some of a unit's models, named for them as an Old World
 * Builder list does ("Warbows (Archers)", "Great weapon (Borri Forkbeard)"),
 * so it goes to their profile: the group's id names the models
 * ("skeleton-infantry-cohorts-archer-weapons"), a profile it counts or one
 * of its command group (Borri)
 * @param {string} kit
 * @param {string} groupId
 * @param {import("../types").ListUnit} unit - its counted profiles so far
 * @param {any} entry - its catalog entry: its command options
 */
function ownersKit(kit, groupId, unit, entry) {
  const words = groupId.split("-");
  const word = words.at(-2) ?? "";
  const one = singular(word);
  // not the unit's own name ("chaos-marauders-marauders-weapons")
  if (words.slice(0, -2).some((w) => singular(w) === one)) return kit;
  // a command model the group names ("primal-warherds-foe-render-…")
  const commander = Object.values(entry.g)
    .filter((/** @type {any} */ g) => g.l === "command")
    .flatMap((/** @type {any} */ g) => Object.keys(g.o))
    .find((id) => groupId.includes(`-${id}-`));
  const named =
    commander ||
    // a profile it counts ("royal host archer", "gor")
    (unit.counted ?? []).some((c) => {
      const n = singular(c.name.toLowerCase());
      return n === one || n.endsWith(` ${one}`);
    }) ||
    // a command model, by first name ("borri-forkbeard")
    Object.values(entry.g).some(
      (/** @type {any} */ g) =>
        g.l === "command" &&
        Object.keys(g.o).some((id) => id.startsWith(`${word}-`)),
    );
  if (!named) return kit;
  const who = commander ?? word;
  const owner = who.charAt(0).toUpperCase() + who.slice(1);
  return kit
    .split(/,\s*/)
    .map((k) => `${k} (${owner})`)
    .join(", ");
}

/**
 * The weapon a kit name is ("Long spears": the Long Spear), if the app
 * knows it
 * @param {string} name
 */
const weaponNamed = (name) => {
  const key = name.trim().toLowerCase();
  return getWeapon(COMBAT_WEAPONS, key) ?? getWeapon(RANGED_WEAPONS, key);
};

/**
 * An option's kit: the catalog's, with the weapons the option's name gives
 * that it leaves out ("Hand weapons, Long spears" lists a hand weapon only)
 * @param {any} opt
 * @returns {string[]}
 */
function optionKit(opt) {
  // less what it says it replaces ("Skullcracker (replaces Steam Cannonade)")
  if (!opt.e?.length) return [opt.n.replace(/\s*\(replaces [^)]*\)$/i, "")];
  const has = new Set(
    opt.e.map((/** @type {string} */ e) => weaponNamed(e)?.name),
  );
  const named = opt.n
    .split(/,\s*|\s+and\s+|\s+&\s+/)
    .filter((/** @type {string} */ part) => {
      const weapon = weaponNamed(part);
      return weapon && !has.has(weapon.name);
    });
  return [...opt.e, ...named];
}

/**
 * The rules an option lists for the unit, less its weapons' own: a long
 * spear's Strike First is the spear's (against charging enemies only)
 * @param {any} opt
 * @param {string[]} kit - the option's kit
 * @returns {string[]}
 */
function unitRulesOf(opt, kit) {
  const weaponRules = new Set(
    kit.flatMap((k) => (weaponNamed(k)?.rules ?? []).map((r) => ruleKey(r))),
  );
  return (opt.r ?? []).filter(
    (/** @type {string} */ r) => !weaponRules.has(ruleKey(r)),
  );
}

/**
 * An attachment that is a unit of its own in the data, as the unit's
 * detachment (as Old World Builder gives it): a Weapon Team, its group
 * "clanrats-weapon-team" naming the data's weapon-team, with the weapon
 * the option names and the rules it lists. Null for any other option
 * @param {import("../types").ListUnit} unit
 * @param {{ groupId: string, quantity?: number }} sel
 * @param {any} opt
 * @returns {import("../types").ListDetachment | null}
 */
function attachmentOf(unit, sel, opt) {
  const [key, n] = unit.id.split(".");
  if (!opt.c || !sel.groupId.startsWith(`${key}-`)) return null;
  const own = sel.groupId.slice(key.length + 1);
  const stats = resolveStats(own, undefined, CORE_RULESET);
  if (!stats.length) return null;
  const weapon = weaponNamed(opt.n);
  const kit = [
    ...(stats[0].equipment ?? []).filter((e) => weaponNamed(e)),
    ...(weapon ? [opt.n] : []),
  ];
  return {
    id: `${own}.${n}`,
    // a weapon names the team's kit, not the team ("Ratling Gun")
    name: weapon
      ? own
          .split("-")
          .map((w) => w[0].toUpperCase() + w.slice(1))
          .join(" ")
      : opt.n,
    strength: sel.quantity || 1,
    points: opt.c,
    equipment: kit.length ? [kit.join(", ")] : [],
    rules: [...new Set(/** @type {string[]} */ (opt.r ?? []))],
  };
}

/**
 * Adds the option as the unit's detachment, if it's an attachment that is a
 * unit of its own (attachmentOf)
 * @param {import("../types").ListUnit} unit - changed in place
 * @param {any} entry - the unit's catalog entry
 * @param {{ groupId: string, optionId: string, quantity?: number }} sel
 * @returns {boolean} whether it was
 */
function withAttachment(unit, entry, sel) {
  const group = entry.g[sel.groupId];
  const opt = group?.o[sel.optionId];
  const attachment =
    group?.l === "attachment" && opt && attachmentOf(unit, sel, opt);
  if (!attachment) return false;
  unit.detachments.push(attachment);
  unit.points += attachment.points * attachment.strength;
  return true;
}

/**
 * Adds an option that is a crewman with kit of his own (an Ogre Crew's
 * harpoon launcher): to the mount that carries him, which the group's id
 * names ("tyrant-stonehorn-ogre-crew"), else as the unit's kit, named his
 * @param {import("../types").ListUnit} unit - changed in place
 * @param {any} entry - the unit's catalog entry
 * @param {{ groupId: string, optionId: string }} sel
 * @returns {boolean} whether it was
 */
function withCrew(unit, entry, sel) {
  const opt = entry.g[sel.groupId]?.o[sel.optionId];
  if (!opt?.e?.length || !/ crew$/i.test(opt.n)) return false;
  const onMount = Object.values(entry.g).some(
    (/** @type {any} */ g) =>
      g?.l === "mount" &&
      Object.keys(g.o).some((id) => sel.groupId.includes(`-${id}-`)),
  );
  if (onMount) (unit.mountOptions ??= []).push(opt.n);
  else
    unit.equipment.push(
      opt.e.map((/** @type {string} */ e) => `${e} (${opt.n})`).join(", "),
    );
  unit.points += opt.c || 0;
  return true;
}

/**
 * What an option is: its group's kind, or armour or a weapon by its kit. A
 * command group member is one, whatever kit the catalog lists with it
 * (Battle Builder gives the Mounted Yeomen's musician a shield)
 * @param {any} group
 * @param {any} opt
 */
const kindOf = (group, opt) =>
  !opt.e?.length || group.l === "mount" || group.l === "command"
    ? group.l
    : opt.e.every((/** @type {string} */ e) => ARMOUR_RE.test(e))
      ? "armour"
      : "weapon";

/**
 * One option a Battle Builder unit takes, added to the unit: its mount,
 * command, armour, kit, lore or upgrade, and its points
 * @param {import("../types").ListUnit} unit - changed in place
 * @param {any} entry - the unit's catalog entry
 * @param {{ groupId: string, optionId: string, quantity?: number }} sel -
 *   the option picked (how many models take it, if some do)
 * @param {{ strength: number, army: string }} of - the unit's size and army
 * @returns {number | null} the Wizard level the option gives, if any
 */
function withOption(unit, entry, sel, { strength, army }) {
  const group = entry.g[sel.groupId];
  const opt = group?.o[sel.optionId];
  if (!opt) return null; // an option from an older catalog version
  // taken by some of its models, each paid for: 2 Additional Hand Weapons
  if (sel.quantity) {
    (unit.counted ??= []).push({ name: opt.n, count: sel.quantity });
    unit.points += (opt.c || 0) * sel.quantity;
    return null;
  }
  const cost = (opt.c || 0) * (opt.pm ? strength : 1);
  const kit = optionKit(opt);
  const kitName = ownersKit(kit.join(", "), sel.groupId, unit, entry);
  switch (kindOf(group, opt)) {
    case "mount":
      if (sel.optionId === "on-foot") return null;
      // a rule its mount takes, not a mount (an Imperial Griffon's Two Heads)
      if (findAnyRule(opt.n)) (unit.mountOptions ??= []).push(opt.n);
      else unit.mount ??= opt.n;
      unit.points += cost;
      return null; // the mount's own rules come with the mount
    case "role":
    case "command":
      unit.command.push(opt.n);
      unit.points += opt.c || 0;
      return null;
    case "armour":
      unit.armour.push(kitName);
      if (cost && /armour|shield|barding/i.test(kitName))
        (unit.paidArmour ??= []).push(kitName);
      (unit.grantedRules ??= []).push(...(opt.r || []));
      unit.points += cost;
      return null;
    case "weapon":
    case "equipment":
      unit.equipment.push(withFactionTag(kitName, army));
      (unit.grantedRules ??= []).push(...unitRulesOf(opt, kit));
      unit.points += cost;
      return null;
    case "magic":
      if (group.lore) {
        unit.lores = Object.entries(group.o).map(([id, o]) => loreKey(id, o.n));
        unit.activeLore = loreKey(sel.optionId, opt.n);
        return null;
      }
      // the Wizard's Level of Wizardry ("Wizard", as Old World Builder
      // lists it, so its rules read the same)
      unit.options.push(
        withFactionTag(
          /^level \d+ wizard/i.test(opt.n) ? "Wizard" : opt.n,
          army,
        ),
      );
      unit.points += cost;
      return wizardLevelIn(opt.n);
    default:
      // upgrades, attachments: named options, plus the rules they grant
      // (less the one named like the option, which its name gives)
      unit.options.push(withFactionTag(opt.n, army));
      (unit.grantedRules ??= []).push(
        ...(opt.r || []).filter(
          (/** @type {string} */ r) => r.toLowerCase() !== opt.n.toLowerCase(),
        ),
      );
      unit.points += cost;
      return wizardLevelIn(opt.n);
  }
}

/**
 * Default kit outside the option groups (a Gargantuan Treeman's fists and
 * root eruption), unless an option already gave it; and a hand weapon
 * swapped for another weapon is still carried
 * @param {import("../types").ListUnit} unit - changed in place
 * @param {any} entry - the unit's catalog entry
 * @param {string} army
 */
function withDefaultKit(unit, entry, army) {
  /** @param {string} name */
  const has = (name) =>
    [...unit.equipment, ...unit.armour].some((e) =>
      e.toLowerCase().includes(name.toLowerCase()),
    );
  for (const name of entry.e || []) {
    if (has(name)) continue;
    if (ARMOUR_RE.test(name)) unit.armour.push(name);
    else unit.equipment.push(withFactionTag(name, army));
  }
  const hasHandWeaponOption = Object.values(entry.g).some(
    (g) => g.l === "weapon" && g.o["hand-weapon"],
  );
  if (
    hasHandWeaponOption &&
    !unit.equipment.some((e) => /hand weapon/i.test(e))
  )
    unit.equipment.unshift(withFactionTag("Hand weapon", army));
}

/**
 * Magic items and the like (some cost per model: a unit's Chaotic Traits)
 * @param {import("../types").ListUnit} unit - changed in place
 * @param {BbListUnit} u - the list's unit
 * @param {BbList} list
 * @param {number} strength
 */
function withTraits(unit, u, { catalog, template }, strength) {
  for (const id of u.traitIds || []) {
    const t = catalog.traits[id];
    if (!t) continue;
    const cost = template.t?.[id] ?? t.c;
    // taken again (three Runes of Fury): counted, as Old World Builder does
    const again = unit.items.find((i) => i.name === t.n && !i.holder);
    if (again) again.count = (again.count ?? 1) + 1;
    else unit.items.push({ name: t.n, type: t.k });
    unit.points += t.pm ? cost * strength : cost;
  }
}

/**
 * The list a unit is read from: its army, the catalog, and the list's
 * force template (which changes the catalog's entries)
 * @typedef {{ army: string, catalog: any, template: any }} BbList
 */

/**
 * What its models cost: each kind's own (a Squig Herd's Herders 3, Cave
 * Squigs 10) when the list counts them, else the unit's per model
 * @param {{ b: number, mp?: Record<string, number> }} entry
 * @param {{ modelQuantities?: Record<string, number> }} u
 * @param {number} strength
 */
const modelsCost = (entry, u, strength) =>
  entry.mp && u.modelQuantities
    ? Object.entries(u.modelQuantities).reduce(
        (sum, [key, n]) => sum + (entry.mp?.[key] ?? entry.b) * n,
        0,
      )
    : entry.b * strength;

/**
 * A name from an id: a profile's modelQuantities key
 * "skeleton-infantry-cohorts/royal-host-warrior" is "Royal Host Warrior", an
 * option's "reserve-move" is "Reserve Move"
 * @param {string} key
 */
const nameFromId = (key) =>
  (key.split("/").pop() ?? key)
    .split(/[^a-z0-9]+/i)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

/**
 * The options and items a unit took that the catalog doesn't have: newer
 * than it, or gone from it. Not the kit every one of them has
 * ("war-hydra-default-armour"), which the rules data gives
 * @param {NonNullable<BbListUnit["selectedOptions"]>} chosen
 * @param {BbListUnit} u
 * @param {any} entry
 * @param {any} catalog
 */
const unknownChoices = (chosen, u, entry, catalog) =>
  [
    ...chosen
      .filter(
        ({ groupId, optionId }) =>
          !entry.g[groupId]?.o[optionId] && !groupId.includes("-default-"),
      )
      .map((sel) => sel.optionId),
    ...(u.traitIds ?? []).filter((id) => !catalog.traits[id]),
  ].map(nameFromId);

/**
 * One unit of a Battle Builder list as the app's list format
 * @param {BbListUnit} u - the list's unit: its entry id, options and traits
 * @param {any} entry - its catalog entry, as the force template changes it
 * @param {number} index - its place in the list (for a unique id)
 * @param {BbList} list
 * @returns {import("../types").ListUnit}
 */
function bbUnit(u, entry, index, list) {
  const { army } = list;
  const strength = u.quantity || 1;
  /** @type {import("../types").ListUnit} */
  const unit = {
    id: `${UNIT_KEYS[u.unitEntryId] ?? u.unitEntryId.split("/").pop()}.bb${index}`,
    name: UNIT_NAMES[u.unitEntryId] ?? entry.n,
    ...(u.customName ? { customName: u.customName } : {}),
    category: CATEGORIES.includes(u.categoryOverride ?? "")
      ? u.categoryOverride
      : CATEGORIES.includes(entry.c)
        ? entry.c
        : "core",
    strength,
    points: modelsCost(entry, u, strength),
    equipment: [],
    armour: [],
    options: [],
    rules: [...entry.r],
    items: [],
    mount: null,
    command: [],
    lores: [],
    activeLore: null,
    wizardLevel: null,
    detachments: [],
  };
  // the models of each profile it counts (a cohort's 11 Warriors)
  for (const [key, count] of Object.entries(u.modelQuantities ?? {}))
    (unit.counted ??= []).push({ name: nameFromId(key), count });
  /** @type {number | null} */
  let level = null;
  const chosen = chosenOptions(u.selectedOptions || [], entry);
  for (const sel of chosen) {
    if (withAttachment(unit, entry, sel) || withCrew(unit, entry, sel))
      continue;
    const optionLevel = withOption(unit, entry, sel, { strength, army });
    level ??= optionLevel;
  }
  withDefaultKit(unit, entry, army);
  withTraits(unit, u, list, strength);
  const unknown = unknownChoices(chosen, u, entry, list.catalog);
  if (unknown.length) unit.unknown = unknown;

  unit.rules = [...new Set(unit.rules)];
  unit.wizardLevel =
    level ?? wizardLevelIn([...unit.rules, unit.options.join(", ")].join(", "));
  return unit;
}

/**
 * The options a unit took. A group named after an option ("the-noble-outlaw-
 * options") holds that option's choices: the list keeps them when another
 * option is taken, and they don't count then.
 * @param {NonNullable<BbListUnit["selectedOptions"]>} selected
 * @param {{ g: Record<string, { o: Record<string, any> }> }} entry
 */
function chosenOptions(selected, entry) {
  const offered = new Set(
    Object.values(entry.g ?? {}).flatMap((group) => Object.keys(group.o)),
  );
  const taken = new Set(selected.map((sel) => sel.optionId));
  return selected.filter((sel) => {
    const parent = sel.groupId.replace(/-(options|level)$/, "");
    return parent === sel.groupId || !offered.has(parent) || taken.has(parent);
  });
}

/**
 * A Battle Builder list as the app's list format
 * @param {any} json - a .bb.json export
 * @param {{ units: Record<string, any>, traits: Record<string, any>, forceTemplates?: Record<string, { v?: string, u?: Record<string, any>, t?: Record<string, number> }> }} catalog
 * @returns {import("../types").ListArmy}
 */
export function bbToList(json, catalog) {
  if (!isBattleBuilderList(json))
    throw new Error("Not a Battle Builder (.bb.json) army list.");
  const army = json.factionId.split("/").pop();
  const template = catalog.forceTemplates?.[json.forceTemplateId] ?? {};
  /** @type {string[]} */
  const unknown = [];
  /** @type {import("../types").ListUnit[]} */
  const units = [];
  json.units.forEach(
    (/** @type {BbListUnit} */ u, /** @type {number} */ index) => {
      const entry = withOverrides(
        catalog.units[u.unitEntryId],
        template.u?.[u.unitEntryId],
      );
      if (!entry) unknown.push(u.unitEntryId);
      else units.push(bbUnit(u, entry, index, { army, catalog, template }));
    },
  );
  if (unknown.length)
    throw new Error(
      `This list has units the importer doesn't know: ${unknown.join(", ")}. The Battle Builder catalog may need updating.`,
    );
  return {
    format: "list",
    name: json.name || "Unknown Army",
    army,
    composition: compositionOf(json.forceTemplateId, army),
    points: json.pointsLimit || 0,
    // the Renegade rules version the list was built for, e.g. "v1.5.3.1"
    supplementVersion: template.v ?? null,
    // in category order, as an army lists them (stable within each)
    units: CATEGORIES.flatMap((c) => units.filter((x) => x.category === c)),
  };
}
