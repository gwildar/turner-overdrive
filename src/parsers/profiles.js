/**
 * A unit's fighting profiles, worked out from its list and the rules data
 * when the army is read: who fights (its rank and file or rider, champions,
 * crew, mount) with which weapons, its Toughness and Wounds as a mount or
 * crew makes them. What it carries into combat (rules, items) is
 * combat-kit.js's. Nothing here changes during a game: casualties, joined
 * characters and the like are added when a card is drawn (combat-data.js).
 */

import { findMount, isBigMount, mountedTW } from "./mounts.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { applyApMod } from "./weapons.js";
import {
  getChampionWeapons,
  handWeaponAs,
  isWeaponMagical,
  resolveCrewWeapons,
  riderAndMountWeapons,
  weaponsFromKeys,
  withRuleFlags,
} from "./fighter-weapons.js";
import { troopTypeOf } from "../utils/unit-profile.js";

/**
 * A profile line for a mount: T "-" or "(+N)", Ld "-"
 * @param {import("../data/types").UnitProfile} s
 */
const isMountLine = (s) =>
  s.Ld === "-" && (s.T === "-" || s.T?.startsWith("(+"));

/**
 * Champions: lines after the first that aren't a mount's (T is a real
 * number, not "-" or "(+N)")
 * @param {import("../types").Unit} unit
 */
function findChampions(unit) {
  return (unit.stats ?? [])
    .slice(1)
    .filter((s) => s.Ld !== "-" && s.T !== "-" && !s.T?.startsWith("(+"));
}

/** @param {import("../types").Unit} unit */
function findCrewProfiles(unit) {
  const stats0 = unit.stats?.[0];
  if (!stats0 || unit.stats.length < 2) return [];
  if (stats0.crewed || stats0.A === "-") {
    return unit.stats.slice(1).filter((s) => s.A && s.A !== "-");
  }
  // models fighting beside the first (Orion's Hounds)
  return unit.stats.slice(1).filter((s) => s.companion);
}

/**
 * A mount line in the unit's profiles (after the first), with its mount data
 * @param {import("../types").Unit} unit
 */
function findEmbeddedMount(unit) {
  const s = (unit.stats ?? []).slice(1).find(isMountLine);
  return s ? { statLine: s, mountData: findMount(s.Name) } : null;
}

/**
 * Extra attacks a rule gives, shown beside the profile's ("+D3")
 * @param {import("../types").Unit} unit
 */
const extraAttackBonus = (unit) =>
  (unit.specialRules || []).find((r) => r.extraAttacks)?.extraAttacks ?? null;

/**
 * A mount's combat profile from a profile line and its mount data
 * @param {import("../data/types").UnitProfile} line
 * @param {import("../types").Mount | null} mountData
 */
const mountFromLine = (line, mountData) => ({
  i: parseInt(line.I) || null,
  ws: parseInt(line.WS) || null,
  a: parseInt(line.A) || line.A,
  s: parseInt(line.S) || line.S,
  name: line.Name,
  stomp: mountData?.stomp || null,
  armourBane: mountData?.armourBane || null,
});

/**
 * The mount's combat profile, from wherever this unit keeps it: a ridden
 * monster or howdah mount (the mount data), a chariot-like crewed unit
 * whose first line is the beast or vehicle, or a mount line embedded in
 * the unit's profiles that fights (Knights Errant's warhorses). All null
 * if none.
 * @param {import("../data/types").UnitProfile} stats
 * @param {import("../types").Mount | null} mount
 * @param {boolean} isRiddenMonster
 * @param {any} fightingMount - the embedded mount line, if it fights
 */
function mountProfile(stats, mount, isRiddenMonster, fightingMount) {
  if (mount && (isRiddenMonster || mount.a)) {
    // ridden monsters, and mounts that don't change T/W (e.g. howdahs)
    return {
      i: mount.i,
      ws: mount.ws,
      a: mount.a,
      s: mount.s,
      name: mount.name,
      stomp: mount.stomp,
      armourBane: mount.armourBane || null,
    };
  }
  if (
    stats.crewed &&
    stats.A &&
    stats.A !== "-" &&
    !stats.weapons &&
    !stats.equipment
  ) {
    // crewed unit without its own weapons: stats[0] is the mount/vehicle itself
    return mountFromLine(stats, findMount(stats.Name));
  }
  if (fightingMount)
    return mountFromLine(fightingMount.statLine, fightingMount.mountData);
  return {
    i: null,
    ws: null,
    a: null,
    s: null,
    name: null,
    stomp: null,
    armourBane: null,
  };
}

/**
 * Everyone fighting alongside the unit's own models: the beast of a crewed
 * unit (when it has its own weapons), crew profiles (chariot crew, war
 * machine crew), and the crew of a ridden monster (Cauldron of Blood).
 * @param {import("../data/types").UnitProfile} stats
 * @param {import("../data/types").UnitProfile[]} crew
 * @param {import("../types").Mount | null} mount
 * @param {boolean} isRiddenMonster
 * @returns {import("../types").CrewProfile[]}
 */
function unitCrewProfiles(stats, crew, mount, isRiddenMonster) {
  const beastFights =
    stats.crewed &&
    (stats.weapons || stats.equipment) &&
    stats.A &&
    stats.A !== "-";
  return [
    ...(beastFights
      ? [
          {
            name: stats.Name,
            i: stats.I,
            ws: stats.WS,
            s: stats.S,
            a: stats.A,
            weapons: stats.weapons
              ? weaponsFromKeys(stats.weapons)
              : resolveCrewWeapons(stats.equipment || []),
          },
        ]
      : []),
    ...crew.map((c) => ({
      // companions: how many ("Hound of Orion (x2)")
      name: (c.count ?? 1) > 1 ? `${c.Name} (x${c.count})` : c.Name,
      i: c.I,
      ws: c.WS,
      s: c.S,
      a: c.A,
      weapons: c.weapons?.length
        ? weaponsFromKeys(c.weapons)
        : resolveCrewWeapons(c.equipment || []),
    })),
    // the crew a ridden monster carries (a Cauldron of Blood's)
    ...(isRiddenMonster && mount?.crew
      ? mount.crew.map((c) => ({
          name: c.name,
          i: c.i,
          ws: c.ws,
          s: c.s,
          a: c.a,
          weapons: resolveCrewWeapons(c.equipment || []),
        }))
      : []),
  ];
}

/** Magic weapon markers for a weapon with Magical Attacks */
export const MAGIC_TAGS = { markers: [], rules: ["Magical Attacks"] };

/**
 * Champions (Lordling, Herald…): their own stats where they differ from
 * the rank and file, and their own weapons if they have any.
 * @param {import("../types").Unit} unit
 * @param {import("../data/types").UnitProfile[]} champions
 * @param {{ i: string, ws: string, s: string, weapons: (import("../data/types").CombatWeapon | import("../types").ResolvedWeapon)[] }} rankAndFile
 * @returns {import("../types").ChampionProfile[]}
 */
function championProfiles(unit, champions, rankAndFile) {
  const ownWeapons = getChampionWeapons(unit);
  /** @type {import("../types").WeaponTags | null} */
  let tags = null;
  if (ownWeapons)
    tags = ownWeapons.some(isWeaponMagical)
      ? MAGIC_TAGS
      : { markers: [], rules: [] };
  // its runes' changes (a Veteran's Rune of Speed: +1 I), to a maximum of 10
  const mods = unit.championRunes?.statMods ?? [];
  /** @param {string} stat @param {any} value */
  const plus = (stat, value) => {
    const by = mods
      .filter(([s]) => s === stat)
      .reduce((sum, [, n]) => sum + n, 0);
    const n = parseInt(value, 10);
    return by && !Number.isNaN(n) ? `${Math.min(10, n + by)}` : value;
  };
  return champions.map((champion) => ({
    name: champion.Name,
    // how many, when the list counts them (2 Packmasters)
    ...(champion.count ? { count: champion.count } : {}),
    i: plus("I", champion.I || rankAndFile.i),
    ws: plus("WS", champion.WS || rankAndFile.ws),
    s: plus("S", champion.S || rankAndFile.s),
    a: plus("A", champion.A || "?"),
    // not the weapons only some of the rank and file carry (×5): the
    // list doesn't say if the champion is one of them
    weapons:
      ownWeapons ||
      rankAndFile.weapons.filter((/** @type {any} */ w) => !w.models),
    tags,
  }));
}

/**
 * A Strength worth showing beside Impact or Stomp hits, else null
 * @param {unknown} s
 * @returns {string | null}
 */
const hitStrength = (s) => {
  const v = String(s ?? "").trim();
  return v && v !== "-" && v !== "?" ? v : null;
};

/**
 * Its champions' profile lines: not a character's, nor a unit with
 * detachments (a Beast Pack lists its animals there); crew lines aren't
 * champions
 * @param {import("../types").Unit} unit
 * @param {import("../data/types").UnitProfile[]} crew
 */
const championLinesOf = (unit, crew) =>
  unit.category !== "characters" && !unit.detachments?.length
    ? findChampions(unit).filter((s) => !crew.includes(s))
    : [];

/** @param {import("../data/types").UnitProfile} stats */
const isChariotLine = (stats) =>
  Boolean(stats.troopType?.some((t) => t.endsWith("Ch")));

/**
 * @param {ReturnType<typeof mountProfile>} m
 * @param {any[]} weapons
 * @returns {import("../types").Fighter}
 */
const mountFighter = (m, weapons) => ({
  role: "mount",
  name: m.name,
  i: m.i,
  ws: m.ws,
  s: m.s,
  a: m.a,
  weapons,
  armourBane: m.armourBane,
});

/**
 * The rank and file (or rider): its first profile's I, WS, S and A (with
 * any extra Attacks), and its weapons
 * @param {import("../types").Unit} unit
 * @param {{ i: string, ws: string, s: string, weapons: any[] }} rider
 * @param {boolean} named - its profile's name shown (beside champions)
 * @returns {import("../types").Fighter}
 */
function riderFighter(unit, rider, named) {
  const stats = unit.stats[0];
  return {
    role: "rider",
    name: named ? stats.Name : null,
    // how many, when the list counts them (a cohort's 11 Warriors)
    ...(named && stats.count ? { count: stats.count } : {}),
    i: rider.i,
    ws: rider.ws,
    s: rider.s,
    a: stats.A ? `${stats.A}${extraAttackBonus(unit) ?? ""}` : "?",
    weapons: rider.weapons,
  };
}

/**
 * A unit's fighters and fighting body, from its first profile (null for a
 * unit the app has no profile for)
 * @param {import("../types").Unit} unit
 * @returns {{ fighters: import("../types").Fighter[], body: import("../types").CombatBody } | null}
 */
export function fightersOf(unit) {
  const stats = unit.stats?.[0];
  if (!stats) return null;
  const mount = unit.mount ?? null;
  const isRiddenMonster = isBigMount(mount);
  // a mount line inside the unit's profiles (Knights Errant, Pegasus
  // Knights); not for crewed units, whose beasts are crew
  const embedded =
    !isRiddenMonster && !stats.crewed ? findEmbeddedMount(unit) : null;
  const fightingMount =
    embedded?.statLine.A && embedded.statLine.A !== "-" ? embedded : null;
  // units with detachments (Beast Pack) list their animals there instead
  const crew = findCrewProfiles(unit);
  const champions = championLinesOf(unit, crew);
  const { riderWeapons, mountWeapons } = riderAndMountWeapons(
    unit,
    stats,
    crew,
    fightingMount,
  );
  const rider = {
    i: stats.I || "?",
    ws: stats.WS || "?",
    s: stats.S || "?",
    weapons: riderWeapons,
  };
  const mountStats = mountProfile(stats, mount, isRiddenMonster, fightingMount);
  const tw = mountedTW(parseInt(stats.T) || 0, parseInt(stats.W) || 0, mount);
  // a war machine (not a chariot) has the crew's Toughness
  const crewToughness =
    stats.crewed && stats.A === "-" && !isChariotLine(stats);

  /** @type {import("../types").Fighter[]} */
  const fighters = [
    ...championProfiles(unit, champions, rider).map((c) => ({
      role: /** @type {const} */ ("champion"),
      ...c,
    })),
    // named on the card only beside its champions
    riderFighter(unit, rider, champions.length > 0),
    ...unitCrewProfiles(stats, crew, mount, isRiddenMonster).map((c) => ({
      role: /** @type {const} */ ("crew"),
      ...c,
    })),
  ];
  // a mount that doesn't fight (a Cauldron of Blood's A "-") has no row
  if (mountWeapons.length || (mountStats.a != null && mountStats.a !== "-"))
    fighters.push(mountFighter(mountStats, mountWeapons));

  withOwnKit(fighters, unit, stats);
  withArmyWeapons(fighters, unit);
  return {
    fighters,
    body: combatBodyOf(unit, stats, {
      mount,
      isRiddenMonster,
      embedded,
      crew,
      crewToughness,
      tw,
      riderI: rider.i,
      mountStats,
    }),
  };
}

/**
 * A model the list gives its own weapons ("Dragonblade (Prince Ulther)"):
 * those, beside the unit's; a magic one, or its data's own kit, replaces
 * them. Only
 * the unit's own models: a crewed beast's kit is its crew row's
 * @param {import("../types").Fighter[]} fighters - changed in place
 * @param {import("../types").Unit} unit
 * @param {import("../data/types").UnitProfile} stats - its first profile
 */
function withOwnKit(fighters, unit, stats) {
  for (const f of fighters) {
    if (f.role === "crew" || f.role === "mount") continue;
    if (f.role === "rider" && stats.crewed) continue;
    const own = unit.modelKit?.[f.name ?? stats.Name];
    if (!own) continue;
    // a profile's own kit from its data is all it has, with kit some of
    // them carry: a Cave Squig's Huge Gob, no hand weapon
    const line = unit.stats.find((l) => l.Name === f.name);
    if (own.some((w) => w.magical)) f.weapons = own;
    else if (line?.profileKit)
      f.weapons = [
        ...own,
        ...f.weapons.filter((w) => /** @type {any} */ (w).models),
      ];
    else
      f.weapons = [
        ...f.weapons,
        ...own.filter((w) => !f.weapons.some((x) => x.name === w.name)),
      ];
  }
}

/**
 * Each fighter's weapons as this army has them: a rule that changes the
 * models' hand weapons (Gromril Weapons: the champions', rank and file's
 * and crew's, not the mount's), the army's version (a Carnosaur's Slashing
 * Talons), then what each weapon's rules mean for the card, and an AP bonus
 * its own weapons all have (a Chaos Reward's)
 * @param {import("../types").Fighter[]} fighters - changed in place
 * @param {import("../types").Unit} unit
 */
function withArmyWeapons(fighters, unit) {
  for (const f of fighters)
    if (f.role !== "mount") f.weapons = handWeaponAs(unit, f.weapons);
  for (const f of fighters)
    f.weapons = f.weapons.map((w) =>
      withRuleFlags({ ...w, ...(w.byArmy?.[unit.army ?? ""] ?? {}) }),
    );
  for (const f of fighters)
    if (f.role === "rider")
      f.weapons = f.weapons.map((w) => ({
        ...w,
        ap: applyApMod(w.ap, unit.meleeApMod ?? 0),
      }));
}

/**
 * The unit's fighting body: its mount, Toughness and Wounds, Initiative,
 * and its Stomp and Impact hits with their Strength
 * @param {import("../types").Unit} unit
 * @param {import("../data/types").UnitProfile} stats - its first profile
 * @param {object} parts - what fightersOf worked out
 * @param {any} parts.mount
 * @param {boolean} parts.isRiddenMonster
 * @param {any} parts.embedded
 * @param {import("../data/types").UnitProfile[]} parts.crew
 * @param {boolean | undefined} parts.crewToughness
 * @param {{ t: number, w: number }} parts.tw
 * @param {string} parts.riderI
 * @param {any} parts.mountStats
 * @returns {import("../types").CombatBody}
 */
function combatBodyOf(
  unit,
  stats,
  {
    mount,
    isRiddenMonster,
    embedded,
    crew,
    crewToughness,
    tw,
    riderI,
    mountStats,
  },
) {
  return {
    mount: mount && (isRiddenMonster || mount.a) ? mount.name : null,
    t: isRiddenMonster
      ? `${tw.t}`
      : crewToughness
        ? crew[0]?.T || "?"
        : stats.T || "?",
    w: isRiddenMonster ? `${tw.w}` : stats.W || "?",
    iNum: Math.max(parseInt(riderI) || 0, parseInt(String(mountStats.i)) || 0),
    stomp: mount?.stomp || mountStats.stomp || (unit.stomp ?? null),
    impactHits:
      mount?.impactHits ||
      embedded?.mountData?.impactHits ||
      (unit.impactHits ?? null),
    // the Strength of those hits: the mount's or vehicle's, else the model's
    impactS: hitStrength(mountStats.s ?? stats.S),
    stompS: hitStrength(mountStats.s ?? stats.S),
    // its troop type's effect on them (a behemoth's Thunderstomp, a heavy
    // chariot's Scythed Wheels); a rider takes its mount's
    troopHits:
      troopTypeEntry(mount?.troopType ?? troopTypeOf(unit))?.hits ?? null,
  };
}
