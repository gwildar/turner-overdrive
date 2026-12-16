/**
 * A unit's fighting profiles, worked out from its list and the rules data
 * when the army is read: who fights (its rank and file or rider, champions,
 * crew, mount) with which weapons, its Toughness and Wounds as a mount or
 * crew makes them, and what it carries into combat (rules, items). Nothing here changes during a game: casualties,
 * joined characters and the like are added when a card is drawn
 * (combat-data.js).
 */

import { getWeapon, COMBAT_WEAPONS } from "../data/weapons.js";
import { itemTypeEntry } from "../data/item-types.js";
import {
  hasWeaponRule,
  isMachineWeaponRule,
  normaliseRuleName,
} from "../utils/rules.js";
import { present } from "../utils/present.js";
import { findMount, isBigMount, mountedTW } from "./mounts.js";
import { longestKeyIn } from "./weapons.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { findRule } from "../data/special-rules.js";
import { troopTypeOf } from "../core/rules/ranks.js";
import { withoutArmyTag, withoutBrackets } from "../utils/kit.js";

export const HAND_WEAPON = {
  name: "Hand Weapon",
  s: "S",
  ap: "—",
  rules: /** @type {string[]} */ ([]),
  notes: /** @type {string[]} */ ([]),
  magicalAttacks: false,
  poisonedAttacks: false,
  lineRules: /** @type {string[]} */ ([]),
};

/**
 * A weapon with what its rules mean for the card: Magical and Poisoned
 * Attacks (shown as tags), and the rules its line shows (an Extra Attacks
 * rule its A already shows left out)
 * @template {{ rules?: string[], attacks?: any, bonusAttacks?: any }} W
 * @param {W} w
 * @returns {W & { magicalAttacks: boolean, poisonedAttacks: boolean, lineRules: string[] }}
 */
export function withRuleFlags(w) {
  const rules = w.rules ?? [];
  /** @param {string} r @param {string} id */
  const is = (r, id) => hasWeaponRule({ rules: [r] }, id);
  /** @param {string} r */
  const tag = (r) => is(r, "magical attacks") || is(r, "poisoned attacks");
  // shown by its A (a weapon's own extra, or bonus attacks)
  /** @param {string} r */
  const extra = (r) =>
    Boolean(w.attacks || w.bonusAttacks) && is(r, "extra attacks");
  return {
    ...w,
    magicalAttacks: hasWeaponRule(w, "magical attacks"),
    poisonedAttacks: hasWeaponRule(w, "poisoned attacks"),
    lineRules: rules.filter((r) => !tag(r) && !extra(r)),
  };
}

/** @param {import("../types").Unit} unit */
function findVirtueAttacks(unit) {
  for (const item of unit.magicItems || []) {
    if (
      item.type === "virtue" &&
      item.attacks &&
      item.phases?.includes("combat")
    ) {
      return item.attacks;
    }
  }
  return null;
}

/** @param {import("../types").Unit} unit */
export function findMagicWeapon(unit) {
  const virtueAttacks = findVirtueAttacks(unit);
  for (const item of unit.magicItems || []) {
    if (item.championOnly) continue;
    if (
      item.type === "weapon" &&
      (item.s || item.profiles) &&
      item.phases?.includes("combat")
    ) {
      return {
        name: item.name,
        // (none for a weapon with profiles, which are used instead)
        s: item.s ?? "S",
        ap: item.ap || "—",
        rules: item.rules ?? [],
        notes: item.notes ?? [],
        magical: true,
        attacks: item.attacks || virtueAttacks || null,
        reservedAttacks: null,
        // a row each, one chosen when the combat is
        // each with the item's notes too ("Choose a profile …")
        profiles:
          item.profiles?.map((p) => ({
            ...p,
            notes: [...(p.notes ?? []), ...(item.notes ?? [])],
            choiceOf: item.name,
          })) ?? null,
        chargeOnly: item.chargeOnly ?? false,
      };
    }
  }
  return null;
}

/** @param {import("../types").Unit} unit */
function matchRiderWeapons(unit) {
  const weapons = [];
  const matched = new Set();

  // Magic weapon replaces mundane weapons; multi-profile weapons expand into separate entries
  const magicWeapon = findMagicWeapon(unit);
  if (magicWeapon) {
    if (magicWeapon.profiles) {
      for (const p of magicWeapon.profiles) matched.add(p.name);
      return { weapons: magicWeapon.profiles, matched };
    }
    matched.add(magicWeapon.name);
    // a magic lance: the hand weapon on any other turn
    if (magicWeapon.chargeOnly)
      return {
        weapons: [
          {
            ...magicWeapon,
            notes: [...magicWeapon.notes, "Charge turn only."],
          },
          {
            name: "Hand Weapon",
            s: "S",
            ap: "—",
            rules: [],
            notes: [],
            magical: false,
            attacks: null,
            reservedAttacks: null,
          },
        ],
        matched,
      };
    return { weapons: [magicWeapon], matched };
  }

  // In canonical schema, weapons are already resolved
  if (Array.isArray(unit.weapons)) {
    for (const weapon of unit.weapons) {
      if (weapon && !matched.has(weapon.name)) {
        matched.add(weapon.name);
        // Convert resolved weapon to format expected by rest of code
        weapons.push({
          name: weapon.name,
          // the model's own S (as no S at all is read)
          s: weapon.s || "S",
          ap: weapon.ap || "—",
          rules: weapon.rules || [],
          notes: weapon.notes ?? [],
          attacks: weapon.attacks || null,
          reservedAttacks: weapon.reservedAttacks || null,
          ...(weapon.optionalAttacks
            ? { optionalAttacks: weapon.optionalAttacks }
            : {}),
          ...(weapon.choiceOf ? { choiceOf: weapon.choiceOf } : {}),
          ...(weapon.bonusAttacks ? { bonusAttacks: weapon.bonusAttacks } : {}),
          ...(weapon.autoHit ? { autoHit: true } : {}),
          // a runic weapon's runes
          ...(weapon.items?.length ? { items: weapon.items } : {}),
        });
      }
    }
  }
  return { weapons, matched };
}

/**
 * The weapons named by these keys that aren't already matched (marking
 * them matched)
 * @param {string[]} keys
 * @param {Set<string>} matched
 */
function unmatchedWeapons(keys, matched) {
  return weaponsFromKeys(keys).filter((w) => {
    if (matched.has(w.name)) return false;
    matched.add(w.name);
    return true;
  });
}

/**
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {boolean}
 */
export function isWeaponMagical(w) {
  return Boolean(/** @type {any} */ (w).magicalAttacks);
}

/**
 * A profile line for a mount: T "-" or "(+N)", Ld "-"
 * @param {import("../types").UnitProfile} s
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
function getChampionWeapons(unit) {
  // runes inscribed on the champion's weapon (parsers/runes.js)
  if (unit.championRunes?.weapons)
    return unit.championRunes.weapons.map(withRuleFlags);
  const item = (unit.magicItems || []).find(
    (i) => i.championOnly && i.type === "weapon" && !i.rune,
  );
  if (!item) return null;
  return [
    withRuleFlags({
      name: item.name,
      s: item.s || "S",
      ap: item.ap || "—",
      rules: item.rules ?? [],
      notes: item.notes ?? [],
      attacks: item.attacks || null,
    }),
  ];
}

/**
 * Crew weapons from their equipment: one per equipment string, the longest
 * weapon name it contains ("two hand weapons", not "hand weapon")
 * @param {string[]} equipmentStrings
 */
function resolveCrewWeapons(equipmentStrings) {
  const seen = new Set();
  return equipmentStrings
    .map((e) => COMBAT_WEAPONS[longestKeyIn(e.toLowerCase(), COMBAT_WEAPONS)])
    .filter((w) => w && !seen.has(w.name) && seen.add(w.name));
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
 * @param {import("../types").UnitProfile} line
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
 * @param {import("../types").UnitProfile} stats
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
 * Weapons from a list of weapon keys, skipping unknown ones
 * @param {string[]} keys
 */
const weaponsFromKeys = (keys) =>
  keys.map((wKey) => getWeapon(COMBAT_WEAPONS, wKey)).filter(present);

/**
 * Everyone fighting alongside the unit's own models: the beast of a crewed
 * unit (when it has its own weapons), crew profiles (chariot crew, war
 * machine crew), and the crew of a ridden monster (Cauldron of Blood).
 * @param {import("../types").UnitProfile} stats
 * @param {import("../types").UnitProfile[]} crew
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
 * @param {import("../types").UnitProfile[]} champions
 * @param {{ i: string, ws: string, s: string, weapons: (import("../types").CombatWeapon | import("../types").ResolvedWeapon)[] }} rankAndFile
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
    i: plus("I", champion.I || rankAndFile.i),
    ws: plus("WS", champion.WS || rankAndFile.ws),
    s: plus("S", champion.S || rankAndFile.s),
    a: plus("A", champion.A || "?"),
    weapons: ownWeapons || rankAndFile.weapons,
    tags,
  }));
}

/**
 * The weapons the unit's own models fight with (rider) and its mount's.
 * The mount's are matched first, so a weapon isn't listed twice; a unit
 * with an embedded mount line (Knights Errant) takes the mount's weapons
 * from the mount data when its kit names none.
 * @param {import("../types").Unit} unit
 * @param {import("../types").UnitProfile} stats
 * @param {import("../types").UnitProfile[]} crew
 * @param {any} embedded
 */
function riderAndMountWeapons(unit, stats, crew, embedded) {
  const { weapons, matched } = matchRiderWeapons(unit);
  let mountWeapons = unmatchedWeapons(unit.mount?.weapons ?? [], matched);
  if (embedded && mountWeapons.length === 0 && embedded.mountData?.weapons)
    mountWeapons = unmatchedWeapons(embedded.mountData.weapons, matched);
  return {
    riderWeapons: riderWeaponsOf(stats, weapons, crew),
    mountWeapons,
  };
}

/**
 * A rule that turns a hand weapon into another weapon (Ensorcelled
 * Weapons: AP -1 and Magical Attacks; Gromril Weapons: AP -1); a magic or
 * runic weapon isn't a hand weapon here. Not the mount's.
 * @param {import("../types").Unit} unit
 * @param {any[]} weapons - a fighter's
 */
function handWeaponAs(unit, weapons) {
  const into = (unit.specialRules ?? [])
    .map((r) => r.handWeaponBecomes ?? findRule(r.id ?? "")?.handWeaponBecomes)
    .find(Boolean);
  const weapon = into && getWeapon(COMBAT_WEAPONS, into);
  if (!weapon) return weapons;
  return weapons.map((w) => (w.name === "Hand Weapon" ? { ...weapon } : w));
}

/**
 * Which matched weapons the unit's own models use:
 * - a crewed unit whose beast fights with its own weapons has no rider
 *   (the beast is listed with the crew), and a war machine body (A "-")
 *   doesn't fight: none;
 * - other crewed units: not the weapons the crew carry;
 * - anything else with attacks falls back to a hand weapon.
 * @param {import("../types").UnitProfile} stats
 * @param {(import("../types").CombatWeapon | import("../types").ResolvedWeapon)[]} weapons
 * @param {import("../types").UnitProfile[]} crew
 */
function riderWeaponsOf(stats, weapons, crew) {
  if (stats.crewed && (stats.weapons || stats.equipment || stats.A === "-"))
    return [];
  let own = weapons;
  if (stats.crewed) {
    const crewWeapons = new Set(
      crew.flatMap((c) => weaponsFromKeys(c.weapons || [])).map((w) => w.name),
    );
    own = weapons.filter((w) => !crewWeapons.has(w.name));
  }
  if (own.length === 0 && stats.A !== "-") return [HAND_WEAPON];
  return own;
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
  // crew lines aren't champions
  const champions =
    unit.category !== "characters" && !unit.detachments?.length
      ? findChampions(unit).filter((s) => !crew.includes(s))
      : [];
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
    stats.crewed &&
    stats.A === "-" &&
    !stats.troopType?.some((t) => t.endsWith("Ch"));

  /** @type {import("../types").Fighter[]} */
  const fighters = [
    ...championProfiles(unit, champions, rider).map((c) => ({
      role: /** @type {const} */ ("champion"),
      ...c,
    })),
    {
      role: "rider",
      // named on the card only beside its champions
      name: champions.length > 0 ? stats.Name : null,
      i: rider.i,
      ws: rider.ws,
      s: rider.s,
      a: stats.A ? `${stats.A}${extraAttackBonus(unit) ?? ""}` : "?",
      weapons: riderWeapons,
    },
    ...unitCrewProfiles(stats, crew, mount, isRiddenMonster).map((c) => ({
      role: /** @type {const} */ ("crew"),
      ...c,
    })),
  ];
  // a mount that doesn't fight (a Cauldron of Blood's A "-") has no row
  if (mountWeapons.length || (mountStats.a != null && mountStats.a !== "-"))
    fighters.push({
      role: "mount",
      name: mountStats.name,
      i: mountStats.i,
      ws: mountStats.ws,
      s: mountStats.s,
      a: mountStats.a,
      weapons: mountWeapons,
      armourBane: mountStats.armourBane,
    });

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
 * those, beside the unit's; a magic one replaces its mundane weapons. Only
 * the unit's own models: a crewed beast's kit is its crew row's
 * @param {import("../types").Fighter[]} fighters - changed in place
 * @param {import("../types").Unit} unit
 * @param {import("../types").UnitProfile} stats - its first profile
 */
function withOwnKit(fighters, unit, stats) {
  for (const f of fighters) {
    if (f.role === "crew" || f.role === "mount") continue;
    if (f.role === "rider" && stats.crewed) continue;
    const own = unit.modelKit?.[f.name ?? stats.Name];
    if (!own) continue;
    f.weapons = own.some((w) => w.magical)
      ? own
      : [
          ...f.weapons,
          ...own.filter((w) => !f.weapons.some((x) => x.name === w.name)),
        ];
  }
}

/**
 * Each fighter's weapons as this army has them: a rule that changes the
 * models' hand weapons (Gromril Weapons: the champions', rank and file's
 * and crew's, not the mount's), the army's version (a Carnosaur's Slashing
 * Talons), then what each weapon's rules mean for the card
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
}

/**
 * The unit's fighting body: its mount, Toughness and Wounds, Initiative,
 * and its Stomp and Impact hits with their Strength
 * @param {import("../types").Unit} unit
 * @param {import("../types").UnitProfile} stats - its first profile
 * @param {object} parts - what fightersOf worked out
 * @param {any} parts.mount
 * @param {boolean} parts.isRiddenMonster
 * @param {any} parts.embedded
 * @param {import("../types").UnitProfile[]} parts.crew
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

/** @param {import("../types").Unit} unit */
function detectSingleUseItems(unit) {
  return (unit.magicItems || []).filter(
    (item) => item.singleUse && itemTypeEntry(item.type)?.singleUseOnCard,
  );
}

/** @param {import("../types").Unit} unit */
function buildItemNames(unit) {
  const names = (unit.magicItems || []).map((item) => item.name);
  for (const rule of unit.specialRules || []) {
    const lower = rule.displayName?.toLowerCase();
    if (
      lower &&
      findRule(rule.id ?? rule.displayName ?? "")?.combatVow &&
      !names.some((n) => n.toLowerCase() === lower)
    ) {
      names.push(rule.displayName);
    }
  }
  return names;
}

/** @param {import("../types").Unit} u */
function buildFilteredItems(u) {
  const suItems = detectSingleUseItems(u);
  const suNames = new Set(suItems.map((i) => i.name.toLowerCase()));
  /** @type {string[]} */
  const bannerNames = [];
  /** @type {Record<string, string>} */
  const bannerLabels = {};
  const itemNames = buildItemNames(u).filter((n) => {
    if (suNames.has(n.toLowerCase())) return false;
    const item = (u.magicItems || []).find((i) => i.name === n);
    if (!item) return true; // vow entries — always show
    if (item.type === "banner" || item.type === "standard") {
      bannerNames.push(n);
      if (item.label) bannerLabels[n] = item.label;
      return false;
    }
    if (
      item.mr &&
      !item.ward &&
      !item.regen &&
      !item.armourBase &&
      !item.armourMod
    )
      return false;
    if (
      item.type === "weapon" &&
      item.phases &&
      !item.phases.includes("combat")
    )
      return false;
    // arcane items and bound-spell items are listed with the spells (or,
    // like the Lore Familiar, only matter when choosing spells)
    if (itemTypeEntry(item.type)?.withSpells || item.boundSpell) return false;
    return true;
  });
  return { itemNames, bannerNames, bannerLabels, singleUseItems: suItems };
}

/**
 * A unit's rule as the data has it: its own, or looked up by name when it
 * resolved without one ("Strike First (Orion)", "Chaos Armour (5+)")
 * @param {import("../types").ResolvedRule} rule
 */
const ruleData = (rule) =>
  rule.id
    ? rule
    : (findRule(normaliseRuleName(rule.displayName ?? "")) ?? rule);

/**
 * Whether a rule acts in combat: one of its steps is Choose & Fight
 * @param {{ phases?: (string | { subPhaseId: string })[] }} rule
 */
const actsInCombat = (rule) =>
  (rule.phases ?? []).some(
    (p) => (typeof p === "string" ? p : p.subPhaseId) === "choose-fight",
  );

/**
 * @param {import("../types").Unit} unit
 * @returns {string[]}
 */
function extractCombatRules(unit) {
  const hasMount = !!unit.mount;
  const isCavalryMount = hasMount && !isBigMount(unit.mount);
  // Regular cavalry units store their type in stats.troopType with no explicit mount object
  const hasCavalryTroopType = (unit.stats?.[0]?.troopType ?? []).some((t) =>
    Boolean(troopTypeEntry(t)?.separateRider),
  );
  const isRiderContext = isCavalryMount || hasCavalryTroopType;
  const hasDetachments = (unit.detachments?.length ?? 0) > 0;
  const results = [];
  for (const rule of unit.specialRules || []) {
    // a war machine's crew fight with their own weapons, not the cannon's
    if (isMachineWeaponRule(unit, rule.displayName || "")) continue;
    const lower = withoutArmyTag(
      withoutBrackets(rule.displayName || ""),
    ).toLowerCase();
    const data = ruleData(rule);
    // a rule changing its attacks is on the card however it's timed
    if (data.combatCard) {
      results.push(withoutArmyTag(rule.displayName));
      continue;
    }
    if (!actsInCombat(data)) continue;
    // the rider's or handler's alone, not its mount's or beasts'
    let label = "";
    if (data.riderOnly) {
      // Elven Reflexes is also the rider's on cavalry with no mount object
      const ridden = lower === "elven reflexes" ? isRiderContext : hasMount;
      if (ridden) label = " (rider)";
      else if (hasDetachments) label = " (handler)";
    }
    // a rule in the index comes to the card as one of the step's chips,
    // in the turns its data gives: here only those that can't, a rule
    // resolved without an id ("Strike First (Orion)") or one labelled
    if (rule.id && !label) continue;
    results.push(withoutArmyTag(rule.displayName) + label);
  }
  // Charge rules the mount brings (e.g. a Bretonnian Warhorse's Counter Charge
  // and First Charge). Strike First is labelled because it only affects the mount.
  const mountRules = unit.mount?.rules ?? [];
  for (const name of mountRules) {
    if (
      findRule(normaliseRuleName(name))?.mountChargeRule &&
      !results.some((r) => r.toLowerCase().includes(name.toLowerCase()))
    ) {
      results.push(name);
    }
  }
  if (mountRules.includes("Strike First")) {
    results.push("Strike First (mount)");
  }
  // every war machine: its crew flee and leave it if it Breaks
  if (unit.stats?.[0]?.troopType?.includes("WM"))
    results.push("We're Not Paid to Fight");
  return results;
}

/**
 * What a unit carries into combat, shown on its card: its combat rules
 * (labelled rider, handler or mount where they're only theirs), its items
 * (banners and single-use items apart, those shown elsewhere left out)
 * @param {import("../types").Unit} unit
 * @returns {import("../types").CombatKit}
 */
export function combatKitOf(unit) {
  return { combatRules: extractCombatRules(unit), ...buildFilteredItems(unit) };
}
