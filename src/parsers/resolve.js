import { COMBAT_WEAPONS, RANGED_WEAPONS } from "../data/weapons.js";
import { CORE_MAGIC_ITEMS } from "../data/magic-items.js";
import { CORE_RULES, findRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../helpers.js";
import {
  findSupplementVersion,
  SUPPLEMENT_VERSIONS,
} from "../data/supplements/index.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { UNIT_STATS, UNIT_ALIASES } from "../data/units.js";

// Index: lowercased id/alias → rule object. O(1) lookup in resolveSpecialRules.
/** @param {import("../types").SpecialRule[]} rules */
function buildRuleIndex(rules) {
  const map = new Map();
  for (const rule of rules) {
    map.set(rule.id.toLowerCase(), rule);
    if (rule.aliases) {
      for (const alias of rule.aliases) map.set(alias.toLowerCase(), rule);
    }
  }
  return map;
}

/**
 * An item's lookup key: lower case, no accents, no leading "The" (lists
 * write "The Axe of Abandon" and "Axe of Abandon" alike)
 * @param {string} name
 */
export const itemKey = (name) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^the\s+/, "");

/**
 * Add items to a name → item map, keeping the first item for each name.
 * Callers add higher-priority items first.
 * @param {Record<string, import("../types").MagicItem>} map
 * @param {import("../types").MagicItem[]} items
 */
function addItems(map, items) {
  for (const item of items) {
    for (const name of [item.name, ...(item.aliases ?? [])]) {
      const key = itemKey(name);
      if (!map[key]) map[key] = item;
    }
  }
  return map;
}

/**
 * The data an army's lookups use: the core rules, items, weapons and units,
 * with the chosen supplement version's layers over them. Standard armies
 * (and compositions without supplements) get the core data alone, so
 * supplement rules can never leak into them.
 *
 * @typedef {object} Ruleset
 * @property {string} composition - "" for the core ruleset
 * @property {string | null} version - supplement version id, null if none
 * @property {Map<string, any>} ruleIndex - lowercased id/alias → rule
 * @property {Record<string, any>} items - item key → magic item
 * @property {Record<string, any>} combatWeapons
 * @property {Record<string, any>} rangedWeapons
 * @property {Record<string, import("../types").UnitEntry>} [fallbackUnits] -
 *   every version's units of the composition (newest winning), for a unit
 *   the chosen version has no profile for
 * @property {Record<string, import("../types").UnitEntry>} units -
 *   supplement unit entries, checked before UNIT_STATS
 * @property {Record<string, string>} loreRemaps
 */

/** @type {Map<string, Ruleset>} */
const rulesets = new Map();

/**
 * @param {string | null} [composition] - the army's armyComposition
 * @param {string | null} [versionId] - the chosen supplement version;
 *   unknown or missing means the composition's default
 * @returns {Ruleset}
 */
export function getRuleset(composition = "", versionId = null) {
  const comp = composition || "";
  const version = findSupplementVersion(comp, versionId);
  // Every army without a supplement version shares the core ruleset
  const cacheKey = version ? `${comp}|${version.id}` : "";
  const cached = rulesets.get(cacheKey);
  if (cached) return cached;

  const layers = version?.layers ?? []; // highest priority first
  const lowestFirst = [...layers].reverse();
  /** @type {Partial<import("../types").ArmyComposition>} */
  const compConfig = ARMY_COMPOSITIONS[comp] || {};

  /** @type {Ruleset} */
  const ruleset = {
    composition: version ? comp : "",
    version: version?.id ?? null,
    // Later entries win, so supplement rules replace core rules of the same id
    ruleIndex: buildRuleIndex([
      ...CORE_RULES,
      ...lowestFirst.flatMap((l) => l.specialRules || []),
    ]),
    items: addItems(
      addItems(
        {},
        layers.flatMap((l) => l.magicItems || []),
      ),
      CORE_MAGIC_ITEMS,
    ),
    combatWeapons: Object.assign(
      {},
      COMBAT_WEAPONS,
      ...lowestFirst.map((l) => l.combat_weapons || {}),
    ),
    rangedWeapons: Object.assign(
      {},
      RANGED_WEAPONS,
      ...lowestFirst.map((l) => l.ranged_weapons || {}),
    ),
    units: Object.assign({}, ...lowestFirst.map((l) => l.units || {})),
    // every version's units, the newest winning: a profile for a unit the
    // chosen version doesn't have (v1.5 has no Skaven Dregs, the drafts do)
    fallbackUnits: Object.assign(
      {},
      ...(SUPPLEMENT_VERSIONS[comp] ?? []).flatMap((v) =>
        [...v.layers].reverse().map((l) => l.units || {}),
      ),
    ),
    loreRemaps: version?.loreRemaps ?? compConfig.loreRemaps ?? {},
  };
  rulesets.set(cacheKey, ruleset);
  return ruleset;
}

/** Core data only: what every standard army uses. */
export const CORE_RULESET = getRuleset();

// Maps canonical mount name (lowercase) → units.js key.
// Used for mounts whose slug doesn't directly match a units.js key.
/** @type {Record<string, string>} */
const MOUNT_KEY_OVERRIDES = {
  griffon: "griffon-empire",
  manticore: "manticore-dark-elves",
  "skeletal steed": "skeletal-steed-vampire-counts",
};

/**
 * What a mount is, from its troop type: it decides how the rider's
 * characteristics change (rulebook, Characters: split profiles).
 * - cavalry (incl. monstrous cavalry): add the (+N) printed on the mount;
 *   armour value is the rider's
 * - monster (ridden monster): add the (+N) printed on the mount; better
 *   armour value of the two
 * - chariot, and howdah (a behemoth with Howdah follows the chariot split
 *   profile): Wounds = rider's + chariot's, Toughness = the higher, better
 *   armour value of the two
 * @param {string | null | undefined} troopType
 * @param {string[] | null | undefined} rules
 * @returns {import("../types").MountKind}
 */
function mountKindOf(troopType, rules) {
  if (troopType === "LCh" || troopType === "HCh") return "chariot";
  if ((rules || []).some((r) => /^howdah\b/i.test(r))) return "howdah";
  if (troopType === "MCr" || troopType === "Be") return "monster";
  return "cavalry";
}

/**
 * What a mount is: "cavalry", "chariot", "howdah" or "monster"; null on foot
 * @param {import("../types").Mount | null | undefined} mount
 */
export function mountKind(mount) {
  if (!mount) return null;
  return mount.kind ?? mountKindOf(mount.troopType, mount.rules);
}

/**
 * The rider's Toughness and Wounds once mounted.
 * @param {number} riderT
 * @param {number} riderW
 * @param {import("../types").Mount | null | undefined} mount
 */
export function mountedTW(riderT, riderW, mount) {
  if (!mount) return { t: riderT, w: riderW };
  const kind = mount.kind ?? mountKindOf(mount.troopType, mount.rules);
  if (kind === "chariot" || kind === "howdah")
    return { t: Math.max(riderT, mount.t ?? 0), w: riderW + (mount.w ?? 0) };
  return { t: riderT + (mount.tBonus || 0), w: riderW + (mount.wBonus || 0) };
}

/**
 * A mount that is its own fighting model (monster, chariot, howdah) or that
 * improves the rider's characteristics: the rider and mount are shown as one
 * big model with the mount's attacks and crew.
 * @param {import("../types").Mount | null | undefined} mount
 * @returns {boolean}
 */
export function isBigMount(mount) {
  if (!mount) return false;
  const kind = mount.kind ?? mountKindOf(mount.troopType, mount.rules);
  return kind !== "cavalry" || mount.wBonus > 0 || mount.tBonus > 0;
}

// Unit Strength per model, from the Troop Type table (rulebook p. 105).
// "W" = as the model's starting Wounds.
/** @type {Record<string, number | "W">} */
const TROOP_STRENGTH_PER_MODEL = {
  RI: 1, // Regular Infantry
  HI: 1, // Heavy Infantry
  MI: 3, // Monstrous Infantry
  Sw: 3, // Swarms
  LC: 2, // Light Cavalry
  HC: 2, // Heavy Cavalry
  MCa: 3, // Monstrous Cavalry
  WB: 1, // War Beasts
  LCh: 3, // Light Chariots
  HCh: 5, // Heavy Chariots
  MCr: "W", // Monstrous Creatures
  Be: "W", // Behemoths
  WM: "W", // War Machines
};

/**
 * Unit Strength per model for a troop type and the model's profile.
 * @param {string} troopType
 * @param {{ W?: string } | null | undefined} profile
 * @returns {number}
 */
function usPerModelFor(troopType, profile) {
  const us = TROOP_STRENGTH_PER_MODEL[troopType] ?? 1;
  if (us !== "W") return us;
  return parseInt(profile?.W ?? "", 10) || 1;
}

const TROOP_TYPE_MARKERS = new Set(["Ch", "NCh"]);

/**
 * A unit's companion profiles: models beside the first, in the same unit
 * (Orion's Hounds)
 * @param {{ stats?: any[] }} unit
 * @returns {any[]}
 */
export function companionsOf(unit) {
  return (unit.stats ?? []).slice(1).filter((s) => s.companion);
}

/**
 * A companion model's Unit Strength, by its troop type
 * @param {any} s - its profile
 */
export function companionUS(s) {
  const type = (s.troopType ?? []).find(
    (/** @type {string} */ t) => !TROOP_TYPE_MARKERS.has(t),
  );
  return type !== undefined ? usPerModelFor(type, s) : 1;
}

/**
 * Compute unit strength for a canonical unit.
 * For a character on a monster mount (mount.wBonus > 0), returns mount US + 1.
 * Otherwise derives US per model from the unit's primary troop type × model count.
 * @param {Pick<import("../types").Unit, "mount" | "stats" | "strength" | "detachments">} unit
 */
export function computeUnitStrength(unit) {
  const mount = unit.mount;

  // A mounted character takes the mount's troop type. A ridden monster or a
  // howdah behemoth has Unit Strength as its starting Wounds (rider and mount
  // combined); a chariot uses the Troop Type table.
  if (mount) {
    const kind = mount.kind ?? mountKindOf(mount.troopType, mount.rules);
    const baseW = parseInt(unit.stats?.[0]?.W) || 1;
    if (kind === "monster" || kind === "howdah")
      return mountedTW(0, baseW, { ...mount, kind }).w;
    if (kind === "chariot")
      return usPerModelFor(mount.troopType ?? "HCh", null);
  }

  const typeArr = unit.stats?.[0]?.troopType ?? [];
  const primaryType = typeArr.find((t) => !TROOP_TYPE_MARKERS.has(t));
  const isCharacter = typeArr.some((t) => TROOP_TYPE_MARKERS.has(t));

  // Character on a cavalry mount (wBonus = 0): use mount's troop type US
  if (mount?.troopType && isCharacter) {
    const mountUS = usPerModelFor(mount.troopType, null);
    return mountUS * (unit.strength || 1);
  }

  const usPerModel =
    primaryType !== undefined ? usPerModelFor(primaryType, unit.stats?.[0]) : 1;

  let baseUS = usPerModel * (unit.strength || 1);

  // Add detachment US contributions (e.g. Beast Pack animals)
  for (const d of unit.detachments || []) {
    const dTypeArr = d.stats?.[0]?.troopType ?? [];
    const dPrimary = dTypeArr.find((t) => !TROOP_TYPE_MARKERS.has(t));
    const dUsPerModel =
      dPrimary !== undefined ? usPerModelFor(dPrimary, d.stats?.[0]) : 1;
    baseUS += dUsPerModel * (d.strength || 1);
  }

  // models fighting beside the first, in its unit (Orion's Hounds)
  for (const s of companionsOf(unit)) baseUS += companionUS(s) * (s.count ?? 1);

  return baseUS;
}

/**
 * @param {import("../types").UnitEntry} entry
 * @returns {import("../types").UnitProfile[]}
 */
export function resolveUnitEntry(entry) {
  return Array.isArray(entry)
    ? entry
    : entry.stats.map(
        // shared + per-line fields together form a full profile
        // (checked by "every unit profile is complete" in data-validity.test.js)
        (s) =>
          /** @type {import("../types").UnitProfile} */ ({
            ...entry.shared,
            ...s,
          }),
      );
}

/**
 * @param {string | null | undefined} id
 * @param {string | null | undefined} name
 * @param {Ruleset} [ruleset]
 * @returns {import("../types").UnitProfile[]}
 */
export function resolveStats(id, name, ruleset = CORE_RULESET) {
  const baseId = (id || "").split(".")[0];
  const slug = name?.replace(/[{}]/g, "").toLowerCase().replace(/\s+/g, "-");
  const keys = [
    baseId,
    baseId.replace(/s$/, ""),
    baseId + "s",
    slug,
    slug?.replace(/s$/, ""),
  ];
  // and the entries they're another name for ("vampire-lord-renegade" is the
  // Vampire Count): looked up like the rest, so a supplement version's own
  // entry ("vampire-count-renegade") wins over the core one
  keys.push(...keys.map((k) => (k ? UNIT_ALIASES[k] : undefined)));
  // The supplement version's own unit entries come first ("war-hydra" →
  // "war-hydra-renegade"), then the core units.
  for (const key of keys) {
    if (!key) continue;
    const entry = ruleset.units[key] ?? ruleset.units[key + "-renegade"];
    if (entry) return resolveUnitEntry(entry);
  }
  for (const key of keys) {
    if (key && UNIT_STATS[key]) return resolveUnitEntry(UNIT_STATS[key]);
  }
  // Army lists sometimes give a Renegade unit its own id
  // ("repeater-crossbowmen-renegade") with no profile of its own: use the
  // version's entry or the plain unit.
  const plain = keys.flatMap((k) =>
    k?.endsWith("-renegade") ? [k.replace(/-renegade$/, "")] : [],
  );
  // e.g. "war-hydra-special-renegade" / "War Hydra {renegade}" → "war-hydra"
  for (const k of plain) {
    const found = resolveStats(k, undefined, ruleset);
    if (found.length) return found;
  }
  // a unit the chosen version has no profile for: another version's
  for (const key of keys) {
    const entry =
      key &&
      (ruleset.fallbackUnits?.[key] ??
        ruleset.fallbackUnits?.[key + "-renegade"]);
    if (entry) return resolveUnitEntry(entry);
  }
  // a variant the list gives its own id: the unit it's a version of, by
  // the longest known start of its id ("empire-knights-morr", Empire
  // Knights of a Knightly Order → "empire-knights")
  const parts = baseId.split("-");
  for (let n = parts.length - 1; n >= 2; n--) {
    const key = parts.slice(0, n).join("-");
    const entry = ruleset.units[key] ?? UNIT_STATS[key];
    // marked, so the unit keeps the list's fuller name
    if (entry) return Object.assign(resolveUnitEntry(entry), { variant: true });
  }
  return [];
}

/** The bonus in a characteristic: "(+1)" → 1 @param {unknown} val */
function parseBonusInt(val) {
  return parseInt(String(val ?? "").match(/\(\+(\d+)\)/)?.[1] ?? "0", 10);
}

/**
 * Whether an M value is a dice roll (Random Movement): "3D6", "2D6+1"
 * @param {unknown} m
 */
export function isDiceMovement(m) {
  return /^\d*D\d+(?:\s*[+-]\s*\d+)?$/i.test(String(m ?? "").trim());
}

/**
 * @param {string | import("../types").Mount | null | undefined} name
 * @param {Ruleset} [ruleset]
 * @returns {import("../types").Mount | null}
 */
export function findMount(name, ruleset = CORE_RULESET) {
  if (!name) return null;
  if (typeof name === "object") return name;

  // a model count isn't part of the name: "Skink Crew (x5)"
  const lower = name
    .replace(/\s*\(x?\d+\)$/i, "")
    .trim()
    .toLowerCase();
  const normalised = lower.replace(/[{}]/g, "");
  const key = MOUNT_KEY_OVERRIDES[lower] ?? normalised.replace(/\s+/g, "-");
  // "Flamespyre Phoenix {mount}" → the Flamespyre Phoenix entry, whose
  // mountT/mountW give the ridden bonus; "Cauldron of Blood {renegade}" → the
  // version's own entry, else the plain one. A version's variant of a mount
  // ("carnosaur-renegade") comes before the core entry.
  const candidates = [
    ...new Set([
      key,
      key.replace(/-mount$/, ""),
      key.replace(/-renegade$/, ""),
    ]),
  ];
  /** @type {import("../types").UnitEntry | null} */
  let entry = null;
  for (const c of candidates) {
    entry = ruleset.units[c + "-renegade"] ?? ruleset.units[c] ?? UNIT_STATS[c];
    if (entry) break;
  }
  if (!entry) return null;

  const profiles = resolveUnitEntry(entry);
  const profile = profiles[0];
  if (!profile) return null;

  // For crewed units (chariots), the first profile is the vehicle body (M: "-").
  // Find the motive power profile — the first profile with a valid M value.
  const motiveProfile =
    profiles.find((p) => p.M && p.M !== "-" && !isNaN(parseInt(p.M, 10))) ??
    profile;

  const armourBaneRule = profile.rules?.find((r) => /^Armour Bane/i.test(r));
  const armourBane = armourBaneRule
    ? parseInt(armourBaneRule.match(/\((\d+)/)?.[1] ?? "0", 10)
    : null;

  const equipment = (profile.equipment ?? []).map((e) => e.toLowerCase());

  // Crew profiles: subsequent stat lines with actual attacks (A != "-")
  const crewProfiles = profiles
    .slice(1)
    .filter((p) => p.A && p.A !== "-" && p.Name)
    .map((p) => ({
      name: p.Name,
      i: p.I,
      ws: p.WS,
      bs: p.BS,
      s: p.S,
      a: p.A,
      equipment: p.equipment || [],
    }));

  return {
    // The army list's name ("Scourgerunner Chariot", not the profile line's
    // "Chariot"; "Flamespyre Phoenix", not "Flamespyre Phoenix (Mount)")
    name: name.replace(/\s*\{[^}]*\}/g, "").trim(),
    // A random mover's M is dice ("3D6"): no fixed Movement
    m: isDiceMovement(motiveProfile.M) ? null : parseInt(motiveProfile.M, 10),
    mDice: isDiceMovement(motiveProfile.M) ? motiveProfile.M : null,
    stomp: profile.Stomps ?? null,
    impactHits: profile["Impact-Hits"] ?? null,
    tBonus: parseBonusInt(profile.mountT ?? profile.T),
    wBonus: parseBonusInt(profile.mountW ?? profile.W),
    // The mount's own Toughness and Wounds (chariots and howdahs)
    t: /^\d+$/.test(String(profile.T)) ? parseInt(profile.T, 10) : null,
    w: /^\d+$/.test(String(profile.W)) ? parseInt(profile.W, 10) : null,
    kind: mountKindOf(
      profile.troopType?.find((t) => !TROOP_TYPE_MARKERS.has(t)),
      profile.rules,
    ),
    ws: profile.WS,
    s: profile.S,
    i: profile.I,
    a: profile.A,
    as: profile.as ?? (profile.AS ? parseInt(profile.AS, 10) : null),
    weapons: equipment,
    crew: crewProfiles.length > 0 ? crewProfiles : null,
    troopType: profile.troopType?.[0] ?? null,
    armourBane,
    f: profile.Fly ? parseInt(profile.Fly, 10) : null,
    breath: equipment.find((e) => ruleset.rangedWeapons[e]) ?? null,
    footprint: profile.footprint ?? null,
    mayJoin: profile.joins ?? [],
    rules: profile.rules ?? [],
  };
}

/**
 * Normalize an item name for lookup in MAGIC_ITEM_MAP
 * @param {string} name
 */
function normaliseItemName(name) {
  return itemKey(name.replace(/\s*\(.*$/, "").replace(/\*$/, ""));
}

/**
 * @param {string} name
 * @param {Ruleset} ruleset
 */
function lookupItem(name, ruleset) {
  return ruleset.items[normaliseItemName(name)] ?? null;
}

/**
 * Resolve combat weapons from equipment strings
 * @param {string[]} equipmentStrings - e.g. ["Hand weapon", "Lance", "Shield"]
 * @param {string[]} magicItemNames - magic item names that may include weapons
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedWeapon[]} - resolved weapons
 */
export function resolveWeapons(
  equipmentStrings,
  magicItemNames,
  ruleset = CORE_RULESET,
  { army = "" } = {},
) {
  const weaponMap = ruleset.combatWeapons;
  const weapons = [];
  const seen = new Set();

  // Check for magic weapons first (skip champion-only items)
  for (const itemName of magicItemNames) {
    if (itemName.toLowerCase().includes("(champion)")) continue;
    const mi = lookupItem(itemName, ruleset);
    if (mi?.type === "weapon" && mi.s && mi.phases?.includes("combat")) {
      const weapon = {
        name: mi.name,
        s: mi.s,
        ap: mi.ap || "—",
        rules: mi.effect ? [mi.effect] : [],
        magical: true,
        attacks: mi.attacks || null,
        reservedAttacks: mi.reservedAttacks || null,
      };
      weapons.push(weapon);
      seen.add(mi.name);
      return weapons; // Magic weapon replaces mundane weapons
    }
  }

  // Then check equipment strings for mundane weapons
  for (const equipStr of equipmentStrings) {
    const lower = equipStr.toLowerCase();
    // A key inside a longer matching key is the same weapon named more
    // fully ("bloodflail" also contains "flail"): keep only the longest.
    const matched = Object.keys(weaponMap).filter((key) => lower.includes(key));
    const longest = matched.filter(
      (key) => !matched.some((other) => other !== key && other.includes(key)),
    );
    for (const key of longest) {
      // a weapon of the same name that's different in this army's list
      const weapon = {
        ...weaponMap[key],
        ...(weaponMap[key].byArmy?.[army] ?? {}),
      };
      if (seen.has(weapon.name)) continue;
      seen.add(weapon.name);
      // a weapon with two profiles (a polearm): a row each, the unit
      // choosing one when its combat is chosen
      if (weapon.profiles) {
        for (const p of weapon.profiles)
          weapons.push({
            name: p.name,
            s: p.s,
            ap: p.ap || "—",
            rules: [...(p.rules || []), ...(weapon.rules || [])],
            magical: false,
            attacks: null,
            reservedAttacks: null,
            choiceOf: weapon.name,
          });
        continue;
      }
      {
        weapons.push({
          name: weapon.name,
          s: weapon.s,
          ap: weapon.ap || "—",
          rules: weapon.rules || [],
          magical: false,
          attacks: weapon.attacks || null,
          reservedAttacks: weapon.reservedAttacks || null,
          ...(weapon.attacksFrom ? { attacksFrom: weapon.attacksFrom } : {}),
          ...(weapon.bonusAttacks ? { bonusAttacks: weapon.bonusAttacks } : {}),
          ...(weapon.optionalAttacks
            ? { optionalAttacks: weapon.optionalAttacks }
            : {}),
          ...(weapon.autoHit ? { autoHit: true } : {}),
        });
      }
    }
  }

  // Default to hand weapon if nothing matched; and a model whose weapons
  // only work on the turn it charges (a lance) has its hand weapon for the
  // other rounds: Old World Builder lists some lords with just "Lance"
  /** @param {{ rules: string[] }} w */
  const chargeOnly = (w) => w.rules.some((r) => /charge turn only/i.test(r));
  if (weapons.length === 0 || weapons.every(chargeOnly)) {
    weapons.unshift({
      name: "Hand Weapon",
      s: "S",
      ap: "—",
      rules: [],
      magical: false,
      attacks: null,
      reservedAttacks: null,
    });
  }

  return weapons;
}

/**
 * The longest key of a weapon table that the text contains ("" if none):
 * "repeater crossbow" is the repeater crossbow, not a crossbow
 * @param {string} text - lower-case
 * @param {Record<string, any>} table
 */
export function longestKeyIn(text, table) {
  let best = "";
  for (const key of Object.keys(table))
    if (key.length > best.length && text.includes(key)) best = key;
  return best;
}

/**
 * Resolve shooting weapons from equipment strings
 * @param {string[]} equipmentStrings
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedShootingWeapon[]} - resolved ranged weapons
 */
export function resolveShootingWeapons(
  equipmentStrings,
  ruleset = CORE_RULESET,
) {
  const weaponMap = ruleset.rangedWeapons;
  const weapons = [];
  const seen = new Set();

  for (const equipStr of equipmentStrings) {
    const parts = equipStr.split(",").map((s) => s.trim().toLowerCase());
    for (const part of parts) {
      // Use longest-key matching to avoid substring false positives
      // e.g. "repeater crossbow" must not also match "crossbow"
      const bestWeapon = weaponMap[longestKeyIn(part, weaponMap)];
      if (bestWeapon && !seen.has(bestWeapon.name)) {
        seen.add(bestWeapon.name);
        weapons.push({
          ...bestWeapon,
          ap: bestWeapon.ap || "—",
          rules: bestWeapon.rules || [],
          magical: false,
          attacks: bestWeapon.attacks || null,
        });
      }
    }
  }

  return weapons;
}

/**
 * Shooting profiles for magic weapons used in the Shooting phase (e.g.
 * Hunter's Scorn, the Dragon Bow). Uses the weapon profile the app has for
 * the item where there is one, otherwise the item's own range, S and AP.
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {Ruleset} [ruleset]
 */
export function resolveMagicShootingWeapons(
  magicItems,
  ruleset = CORE_RULESET,
) {
  const weapons = [];
  for (const item of magicItems) {
    if (item.type !== "weapon" || !item.phases?.includes("shooting")) continue;
    // listed for the Shooting phase for another reason (the Spelleater
    // Axe's Magic Resistance) but only used in combat
    if (item.subPhases && !item.subPhases.includes("shoot")) continue;
    // a rune is inscribed on a weapon, not one (parsers/runes.js), unless
    // it's thrown (the Master Rune of Flight)
    if (item.rune && !item.ranged) continue;
    const profile =
      ruleset.rangedWeapons[item.name.toLowerCase()] ??
      ruleset.rangedWeapons[normaliseItemName(item.name)];
    // 'Range 24"', 'Ranged (12"):' or '9" range'
    const range =
      profile?.range ??
      item.effect
        ?.match(/Range(?:d)? \(?(\d+)"|(\d+)" range/i)
        ?.slice(1)
        .find(Boolean) ??
      null;
    weapons.push({
      ...(profile ?? {}),
      name: item.name,
      // its own ranged profile, if its data has one (a combat weapon's s
      // and ap are for combat: the Staff of the Lost Sun)
      range:
        profile?.range ?? item.ranged?.range ?? (range ? `${range}"` : "—"),
      s: profile?.s ?? item.ranged?.s ?? item.s ?? "S",
      ap: profile?.ap ?? item.ranged?.ap ?? item.ap ?? "—",
      rules: profile
        ? [...(profile.rules || []), item.effect].filter(Boolean)
        : [...(item.ranged?.rules ?? []), item.effect],
      magical: true,
      attacks: profile?.attacks ?? null,
    });
  }
  return weapons;
}

/**
 * Resolve magic items by name
 * @param {string[]} itemNames - magic item names
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedMagicItem[]} - full magic item objects
 */
export function resolveMagicItems(itemNames, ruleset = CORE_RULESET) {
  const items = [];

  for (const name of itemNames) {
    const mi = lookupItem(name, ruleset);
    if (mi) {
      items.push(mi);
    }
  }

  return items;
}

/**
 * Resolve special rules from a comma-separated rules string
 * @param {string} rulesString - e.g. "Killing Blow, Hatred (Elves), Armoured Hide (1)"
 * @param {Ruleset} [ruleset] - the army's rules data (supplement-aware)
 * @returns {import("../types").ResolvedRule[]} - resolved rule objects
 */
export function resolveSpecialRules(rulesString, ruleset = CORE_RULESET) {
  if (!rulesString || !rulesString.trim()) return [];

  const index = ruleset.ruleIndex;
  const rules = [];
  // commas inside brackets belong to the rule: "Hatred (enemy Wizards, Orcs
  // & Goblins)" is one rule
  const parts = rulesString.split(/,(?![^()]*\))/).map((s) => s.trim());

  for (const rawPart of parts) {
    // Strip * or ** before or after ("*Giant Attacks", "Aquatic**"): OWB's
    // footnote markers for conditional rules
    // and quotes round a rule's name ("“Hold the Line!”")
    const part = rawPart
      .replace(/^\*+|\*+$/g, "")
      .trim()
      .replace(/^[\u201C"]+|[\u201D"]+$/g, "")
      // and before a bracket: '"Fight Me!" (Giant Slayer)', its opening
      // quote already gone
      .replace(/[\u201D"]+(?=\s*\()/g, "")
      .trim();
    // Strip {annotation} (e.g. "{renegade}", "{dark elves}") for fallback lookup
    const cleanPart = part.replace(/\s*\{[^}]*\}/g, "").trim();

    // Look up in rule index. Check annotated form first (so variant-specific
    // aliases like "Murderous {renegade}" resolve before falling back to the standard
    // "Murderous" entry), then clean form.
    // and an ellipsis however it's spaced ("If One Head is Severed …
    // Another Takes Its Place")
    const ellipses = (/** @type {string} */ n) => {
      const bare = n.replace(/\s*(?:\u2026|\.\.\.)\s*/g, "\u2026");
      return bare === n
        ? []
        : [
            bare,
            bare.replace(/\u2026/g, "... "),
            bare.replace(/\u2026/g, "..."),
          ];
    };
    const found =
      [part, cleanPart, ...ellipses(cleanPart)]
        .map((n) => index.get(n.toLowerCase()))
        .find(Boolean) ?? null;

    if (found) {
      rules.push(found);
    } else {
      // Keep unrecognised rules as bare entries (use clean name for display)
      rules.push({
        id: null,
        displayName: cleanPart || part,
        phases: [],
      });
    }
  }

  return rules;
}

/**
 * Resolve a mount by name
 * @param {string} mountName
 * @param {Ruleset} [ruleset]
 * @returns {import("../types").Mount | null} - full mount object or null
 */
export function resolveMount(mountName, ruleset = CORE_RULESET) {
  if (!mountName) return null;
  return findMount(mountName, ruleset);
}

/**
 * Mundane armour's save, best match first: [words, save]
 * @type {[string[], number][]}
 */
const ARMOUR_BASES = [
  [["gromril"], 4],
  [["full plate", "chaos armour"], 4],
  [["heavy"], 5],
  [["light"], 6],
];

/**
 * The save of the first armour named (lower-case strings), or null
 * @param {string[]} armour
 * @param {{ gromril?: boolean }} [opts] - gromril: count Gromril armour
 * @returns {number | null}
 */
export function armourBaseOf(armour, { gromril = true } = {}) {
  for (const a of armour)
    for (const [words, save] of ARMOUR_BASES)
      if (
        (gromril || words[0] !== "gromril") &&
        words.some((w) => a.includes(w))
      )
        return save;
  return null;
}

/** An armour value as a save, 2+ at best and 6+ at worst @param {number} n */
export const clampSave = (n) => Math.max(2, Math.min(6, n));

/**
 * Compute armour save from equipment, armour, magic items, mount, special
 * rules, and stats
 * @param {string[]} equipmentStrings
 * @param {string[]} armourStrings
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").Mount | null | undefined} mount
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {import("../types").UnitProfile[] | null | undefined} stats
 * @returns {string | null} - "4+", or null with no armour
 */
export function computeArmourSave(
  equipmentStrings,
  armourStrings,
  magicItems,
  mount,
  specialRules,
  stats,
) {
  /** @type {number | null} */
  let baseAS = null;

  // Natural armour save from the unit's stat line — the "Armour Value" field for
  // vehicles, monsters, and crewed units (e.g. Thundertusk AS:"5", Bastiladon AS:"3").
  // This is distinct from lowercase `as` which stores the equipment-derived save
  // pre-computed by OWB (e.g. as:6 for light armour).
  if (stats && stats[0]?.AS) {
    baseAS = parseInt(stats[0].AS);
  }

  // Equipment from units.js stat profile — fallback source for armour/barding when OWB
  // export omits armor[] entries (e.g. Knights of the Realm on Foot have heavy armour in
  // units.js but no armor[] array in the OWB export).
  const statsEquipment = (stats?.[0]?.equipment ?? []).map((e) =>
    e.toLowerCase(),
  );

  // Check armour base from armour strings and units.js stat profile equipment
  const allArmourSources = [
    ...armourStrings.map((s) => s.toLowerCase()),
    ...statsEquipment,
  ];
  const worn = armourBaseOf(allArmourSources);
  if (worn !== null && (baseAS === null || worn < baseAS)) baseAS = worn;

  // Apply magic item modifiers
  let modifier = 0;
  for (const item of magicItems) {
    if (item.armourBase !== undefined) {
      if (baseAS === null || item.armourBase < baseAS) baseAS = item.armourBase;
    }
    if (item.armourMod) modifier += item.armourMod;
  }

  // Shield bonus (magic shield, equipment, or armour strings — at most once).
  // A magic shield (e.g. Charmed Shield, Enchanted Shield) and a mundane shield are
  // mutually exclusive; only one -1 applies regardless of how many sources detect a shield.
  const hasMagicShield = magicItems.some(
    (item) => item.type === "armour" && item.effect?.startsWith("Shield."),
  );
  // the unit's kit: its list's equipment and armour, and its profile's
  const kit = [
    ...equipmentStrings.map((e) => e.toLowerCase()),
    ...armourStrings.map((a) => a.toLowerCase()),
    ...statsEquipment,
  ];
  /** @param {string} word */
  const kitHas = (word) => kit.some((k) => k.includes(word));
  if (hasMagicShield || kitHas("shield")) modifier -= 1;
  if (kitHas("barding") || mount?.weapons?.includes("barding")) modifier -= 1;

  // Rules that always change the armour value (e.g. the Chaos Dwarf draft's
  // Blackshard Armour: "improves their armour value by 1"). Conditional
  // bonuses (Lion Cloak vs shooting) stay in the rule text instead.
  for (const rule of specialRules) {
    if (rule.armourMod && baseAS !== null) modifier += rule.armourMod;
  }

  // Armoured Hide from special rules — use displayName regex (rule may be unrecognised)
  for (const rule of specialRules) {
    const match = (rule.displayName || "").match(/Armoured Hide\s*\((\d+)\)/i);
    if (match) {
      if (baseAS === null) {
        // No armour: Armoured Hide alone gives a base save of 7-X
        baseAS = 7 - parseInt(match[1]);
      } else {
        modifier -= parseInt(match[1]);
      }
    }
  }

  // Ridden monster, chariot or howdah: use the mount's armour value if it's
  // better than the rider's (including any shield or equipment bonus already
  // accumulated in modifier). A cavalry mount uses the rider's armour value.
  // Exception: magic armour items provide a specific save that takes precedence.
  const mountKind =
    mount && (mount.kind ?? mountKindOf(mount.troopType, mount.rules));
  if (mount?.as && mountKind !== "cavalry") {
    const hasMagicArmourItem = magicItems.some(
      (item) => item.armourBase !== undefined,
    );
    if (!hasMagicArmourItem) {
      const riderFinalAS = baseAS !== null ? baseAS + modifier : null;
      if (riderFinalAS === null || mount.as < riderFinalAS)
        return `${clampSave(mount.as)}+`;
    }
  }

  return baseAS === null ? null : `${clampSave(baseAS + modifier)}+`;
}

/**
 * Extract a number from a rule string like "Magic Resistance (-1)"
 * @param {string | null} str
 * @returns {number | null}
 */
const extractNumber = (str) => {
  if (str === null) return null;
  const match = str.match(/\(([-+]?\d+(?:\.\d+)?)\)/);
  return match ? parseInt(match[1], 10) : null;
};

/**
 * Base value of a ward string: "5+" → 5, "5+ (4+ vs S5+)" → 5. Lower is better.
 * @param {unknown} ward
 */
function wardValue(ward) {
  const match = String(ward).match(/(\d)\+/);
  return match ? parseInt(match[1], 10) : Infinity;
}

/**
 * Compute ward save from magic items and special rules. Wards don't stack —
 * the model uses the single best one available.
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @returns {string | null}
 */
export function computeWard(magicItems, specialRules) {
  /** @type {string | null} */
  let best = null;
  for (const source of [...magicItems, ...specialRules]) {
    const ward =
      source.ward ??
      wardFromRuleName("displayName" in source ? source.displayName : null);
    if (ward && (best === null || wardValue(ward) < wardValue(best))) {
      best = ward;
    }
  }
  return best;
}

/**
 * A rule whose Ward save the army list gives in brackets ("Chaos Armour
 * (5+)", "Celestial Forged Armour (5+)": its data sets wardInBrackets).
 * These resolve as bare entries (the bracket isn't part of the rule id), so
 * the value is read from the name.
 * @param {string | null | undefined} name
 */
function wardFromRuleName(name) {
  if (!name || !findRule(normaliseRuleName(name))?.wardInBrackets) return null;
  return name.match(/\((\d\+)\)/)?.[1] ?? null;
}

/**
 * Compute regeneration from magic items and special rules
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 */
export function computeRegen(magicItems, specialRules) {
  // Check magic items
  for (const item of magicItems) {
    if (item.regen) return item.regen;
  }

  // Check special rules
  for (const rule of specialRules) {
    const match = rule.displayName?.match(/Regeneration\s*\((\d\+)\)/i);
    if (match) return match[1];
  }

  return null;
}

/**
 * Compute magic resistance from stats, magic items, special rules, and mount.
 *
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {import("../types").Mount | null | undefined} mount
 * @returns {string|null} The strongest Magic Resistance, e.g. "-2", or null.
 */
export function computeMR(magicItems, specialRules, mount) {
  // Magic Resistance is negative: the most negative is the best. From
  // different sources it doesn't add up (the best counts), except items
  // that stack: two Obsidian Lodestones give -2, three -3.
  /** @type {number[]} */
  const values = [];

  // 1. From mount rules (if a mount is present)
  for (const rule of mount?.rules ?? []) {
    if (typeof rule === "string" && rule.includes("Magic Resistance")) {
      const val = extractNumber(rule);
      if (val !== null) values.push(val);
    }
  }

  // 2. From special rules
  for (const rule of specialRules ?? []) {
    const name = rule.displayName || rule.id || "";
    if (name.includes("Magic Resistance")) {
      const val = extractNumber(name);
      if (val !== null) values.push(val);
    }
  }

  // 3. From magic items (stacking ones added together)
  let stacked = 0;
  for (const item of magicItems ?? []) {
    const val = parseInt(String(item?.mr), 10);
    if (isNaN(val)) continue;
    if (item.mrStacks) stacked += val * (item.count ?? 1);
    else values.push(val);
  }
  if (stacked) values.push(stacked);

  return values.length ? `${Math.min(...values)}` : null;
}

/**
 * Whether a weapon name ("javelins", "shortbows") is a ranged weapon,
 * judged by the ruleset's own weapon tables: the longest key it contains,
 * across ranged and combat weapons, decides (as in resolveShootingWeapons,
 * so "throwing spear" counts as combat and "great throwing spear" as ranged).
 * @param {string} part - lower-case
 * @param {Ruleset} ruleset
 */
function isRangedWeaponName(part, ruleset) {
  const ranged = longestKeyIn(part, ruleset.rangedWeapons);
  return (
    ranged !== "" &&
    ranged.length >= longestKeyIn(part, ruleset.combatWeapons).length
  );
}

/**
 * Whether a unit has Poisoned Attacks in combat. A qualifier naming only
 * ranged weapons — "Poisoned Attacks (javelins and shortbows only)" — means
 * it doesn't; one naming models ("Necroserpent only") still counts.
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {Ruleset} [ruleset]
 */
export function computePoisonedAttacks(specialRules, ruleset = CORE_RULESET) {
  for (const rule of specialRules) {
    const match = rule.displayName?.match(
      /Poisoned Attacks(?:\s*\(([^)]+)\))?/i,
    );
    if (!match) continue;
    if (!match[1]) return true;
    const parts = match[1]
      .toLowerCase()
      .replace(/\s+only$/, "")
      .split(/,|\band\b/)
      .map((p) => p.trim())
      .filter(Boolean);
    return !parts.every((p) => isRangedWeaponName(p, ruleset));
  }
  return false;
}

/**
 * The bracketed value of the first rule with this name: "Stomp Attacks (D3)"
 * → "D3"
 * @param {any[]} specialRules
 * @param {string} name
 */
function ruleValue(specialRules, name) {
  const pattern = new RegExp(`${name}\\s*\\(([^)]+)\\)`, "i");
  for (const rule of specialRules) {
    const match = rule.displayName?.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * Stomp attacks: the mount's, else the unit's Stomp Attacks rule
 * @param {import("../types").Mount | null | undefined} mount
 * @param {import("../types").ResolvedRule[]} specialRules
 */
export const computeStomp = (mount, specialRules) =>
  mount?.stomp || ruleValue(specialRules, "Stomp Attacks");

/**
 * Impact hits: the mount's, else the unit's Impact Hits rule
 * @param {import("../types").Mount | null | undefined} mount
 * @param {import("../types").ResolvedRule[]} specialRules
 */
export const computeImpactHits = (mount, specialRules) =>
  mount?.impactHits || ruleValue(specialRules, "Impact Hits");

/**
 * Items that let a Wizard know one more spell than its Level of Wizardry
 * (Lore Familiar and Arcane Familiar change which spells, not how many;
 * Lady Elisse's and the Grand Cathay items change how many are signature
 * spells, not the total)
 */
const EXTRA_SPELL_ITEMS = [
  "tome of midnight",
  "silvery wand",
  "spell familiar",
];

/**
 * How many spells a Wizard may know: its Level of Wizardry and what items
 * add, one for a Wizarding Hat or the Cursed Coven; null when unknown
 * @param {import("../types").SpellSelectionMode} mode
 * @param {number | null | undefined} level
 * @returns {number | null}
 */
export function spellLimitOf(mode, level) {
  if (mode.wizardingHat) return 1;
  if (mode.maxSpells != null) return mode.maxSpells;
  return level ? level + mode.extraSpells : null;
}

/**
 * Derive spell selection behaviour from resolved magic items and special rules.
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @returns {import("../types").SpellSelectionMode}
 */
export function deriveSpellSelectionMode(magicItems, specialRules) {
  const itemNames = magicItems.map((i) => i.name.toLowerCase());
  return {
    canChoose: itemNames.includes("lore familiar"),
    multiLore: itemNames.includes("arcane familiar"),
    wizardingHat: itemNames.includes("wizarding hat"),
    maxSpells: specialRules.some((r) => r.id === "cursed coven") ? 1 : null,
    extraSpells: itemNames.filter((n) => EXTRA_SPELL_ITEMS.includes(n)).length,
    spellLimit: null,
  };
}
