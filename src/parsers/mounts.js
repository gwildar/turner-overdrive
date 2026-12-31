/**
 * Mounts: which kind a mount is (its troop type), a rider's T and W on it, and what it adds (Stomp, Impact Hits)
 */
import { chosenProfiles } from "./list/optional-profiles.js";
import { CHARACTER_MARKERS } from "../data/troop-types.js";
import { findAnyRule } from "../data/special-rules.js";
import { normaliseRuleName, hasWeaponRule } from "../utils/rules.js";
import { UNIT_STATS } from "../data/units.js";
import {
  CORE_RULESET,
  isDiceMovement,
  parseBonusInt,
  resolveUnitEntry,
} from "./resolve.js";
import { withoutArmyTag } from "../utils/kit.js";

/** @typedef {import("./resolve.js").Ruleset} Ruleset */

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
export function mountKindOf(troopType, rules) {
  if (troopType === "LCh" || troopType === "HCh") return "chariot";
  if (
    (rules || []).some(
      (r) => findAnyRule(normaliseRuleName(r))?.mountKind === "howdah",
    )
  )
    return "howdah";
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

/**
 * The keys a mount's data may be under, most likely first
 * @param {string} name - the list's
 */
export function mountKeysOf(name) {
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
  return [
    ...new Set([
      key,
      key.replace(/-mount$/, ""),
      key.replace(/-renegade$/, ""),
    ]),
  ];
}

/**
 * A mount's entry in the unit data, by the list's name for it
 * @param {string} name
 * @param {Ruleset} ruleset
 * @returns {import("../data/types").UnitEntry | null}
 */
function mountEntryOf(name, ruleset) {
  for (const c of mountKeysOf(name)) {
    const entry =
      ruleset.units[c + "-renegade"] ?? ruleset.units[c] ?? UNIT_STATS[c];
    if (entry) return entry;
  }
  return null;
}

/**
 * A profile line for a mount: T "-" or "(+N)", Ld "-"
 * @param {import("../data/types").UnitProfile} s
 */
export const isMountLine = (s) =>
  s.Ld === "-" && (s.T === "-" || s.T?.startsWith("(+"));

/**
 * Champions: lines after the first that aren't a mount's (T is a real
 * number, not "-" or "(+N)")
 * @param {import("../data/types").UnitProfile[]} stats
 */
export const championLines = (stats) =>
  stats
    .slice(1)
    .filter((s) => s.Ld !== "-" && s.T !== "-" && !s.T?.startsWith("(+"));

/**
 * A crewed unit's or mount's crew, the beasts that draw it among them: the
 * profiles after the first with attacks of their own
 * @param {import("../data/types").UnitProfile[]} profiles
 */
export const crewOf = (profiles) =>
  profiles.slice(1).filter((p) => p.A && p.A !== "-");

/**
 * Its Armour Bane (X), or null
 * @param {import("../data/types").UnitProfile} profile
 */
function armourBaneOf(profile) {
  const rule = profile.rules?.find((r) =>
    hasWeaponRule({ rules: [r] }, "armour bane"),
  );
  return rule ? parseInt(rule.match(/\((\d+)/)?.[1] ?? "0", 10) : null;
}

/**
 * @param {string | import("../types").Mount | null | undefined} name
 * @param {Ruleset} [ruleset]
 * @param {string[]} [options] - the list's: some give it a crew
 * @returns {import("../types").Mount | null}
 */
export function findMount(name, ruleset = CORE_RULESET, options = []) {
  if (!name) return null;
  if (typeof name === "object") return name;

  const entry = mountEntryOf(name, ruleset);
  if (!entry) return null;

  const profiles = chosenProfiles(resolveUnitEntry(entry), options);
  const profile = profiles[0];
  if (!profile) return null;

  // For crewed units (chariots), the first profile is the vehicle body (M: "-").
  // Find the motive power profile — the first profile with a valid M value.
  const motiveProfile =
    profiles.find((p) => p.M && p.M !== "-" && !isNaN(parseInt(p.M, 10))) ??
    profile;

  const equipment = (profile.equipment ?? []).map((e) => e.toLowerCase());

  // the rules it may take that the list picked (a Griffon's Two Heads)
  const taken = (profile.optionalRules ?? []).filter(
    (/** @type {string} */ r) => options.includes(r),
  );

  const crewProfiles = crewOf(profiles);

  return {
    // The army list's name ("Scourgerunner Chariot", not the profile line's
    // "Chariot"; "Flamespyre Phoenix", not "Flamespyre Phoenix (Mount)")
    name: withoutArmyTag(name),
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
      profile.troopType?.find((t) => !CHARACTER_MARKERS.has(t)),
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
    armourBane: armourBaneOf(profile),
    f: profile.Fly ? parseInt(profile.Fly, 10) : null,
    breath: equipment.find((e) => ruleset.rangedWeapons[e]) ?? null,
    footprint: profile.footprint ?? null,
    frontArcOnly: profile.frontArcOnly ?? false,
    mayJoin: profile.joins ?? [],
    rules: [...(profile.rules ?? []), ...taken],
  };
}

/**
 * Resolve a mount by name
 * @param {string} mountName
 * @param {Ruleset} [ruleset]
 * @param {string[]} [options] - the list's: some give it a crew
 * @returns {import("../types").Mount | null} - full mount object or null
 */
export function resolveMount(mountName, ruleset = CORE_RULESET, options = []) {
  if (!mountName) return null;
  return findMount(mountName, ruleset, options);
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
 * Impact Hits: its profile's own (a supplement's), else its mount's, its
 * Impact Hits rule's or an item's
 * @param {Pick<import("../types").Unit, "stats" | "mount" | "specialRules" | "magicItems">} unit
 * @returns {string | null}
 */
export const impactHitsOf = ({ stats, mount, specialRules, magicItems }) =>
  stats[0]?.["Impact-Hits"] ??
  (mount?.impactHits || ruleValue(specialRules, "Impact Hits")) ??
  magicItems.find((item) => item.impactHits)?.impactHits ??
  null;
