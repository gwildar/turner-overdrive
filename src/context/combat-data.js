import { isCharacter, joinedCharacters, rulesOf } from "../utils/characters.js";
import { hasRule, normaliseRuleName } from "../helpers.js";
import { isBigMount, mountedTW, companionsOf } from "../parsers/resolve.js";
import {
  HAND_WEAPON,
  findMagicWeapon,
  isWeaponMagical,
  MAGIC_TAGS,
  withRuleFlags,
  combatKitOf,
} from "../parsers/profiles.js";

/**
 * What a unit carries into combat, worked out when the army was read (or
 * now, for a unit that wasn't given one)
 * @param {import("../types").Unit} unit
 * @returns {import("../types").CombatKit}
 */
const kitOf = (unit) => unit.combatKit ?? combatKitOf(unit);

export { HAND_WEAPON };
import { formationOf } from "./formation.js";
import { casualtiesOf } from "./casualties.js";
import { lookOutSir } from "../utils/look-out-sir.js";
import { combatSpellsOf, castingExtrasOf } from "./combat-spells.js";
import {
  hasPrayed,
  isBlessed,
  isExiles,
  prayedForBlessing,
  wardWithBlessing,
} from "./blessing.js";
import { getBlessingLost, getUnitStatuses } from "../state.js";
import { armyLosses } from "./casualties.js";
import { findRule } from "../data/special-rules.js";
import {
  formationNow,
  formationsOf,
  characterFormation,
} from "../utils/formations.js";

/** @param {import("../types").Unit} unit */
function hasRiderMagicalAttacks(unit) {
  for (const item of unit.magicItems || []) {
    if (item.championOnly) continue;
    if (item.type === "weapon" && item.phases?.includes("combat")) return true;
    if (item.type !== "weapon" && item.effect?.includes("Magical Attacks"))
      return true;
  }
  return hasRule(unit, "magical attacks") || hasRule(unit, "the grail vow");
}

/**
 * @param {import("../types").Unit[]} units
 */
function detectItemBonuses(units) {
  let armourBane = 0;
  let apMod = 0;
  const conditionalStrengthMods = [];
  const unconditionalStrengthMods = [];
  const grantedRules = new Set();

  for (const unit of units) {
    for (const item of unit.magicItems || []) {
      if (item.championOnly) continue;
      if (item.armourBane) armourBane += item.armourBane;
      if (item.apMod) apMod += item.apMod;
      if (item.strengthMod) {
        const m = item.strengthMod.match(/^([+-]\d+)\s*(.*)$/);
        if (m && m[2].trim()) {
          conditionalStrengthMods.push({
            numeric: m[1],
            condition: m[2].trim(),
            source: item.name,
          });
        } else {
          unconditionalStrengthMods.push(item.strengthMod);
        }
      }
      for (const rule of item.grantsRules || []) {
        grantedRules.add(rule);
      }
    }
  }
  return {
    armourBane,
    apMod,
    conditionalStrengthMods,
    unconditionalStrengthMods,
    grantedRules,
  };
}

/**
 * @param {import("../types").Unit} unit
 * @param {Set<string> | null} [externalGrantedRules]
 * @returns {import("../types").WeaponTags}
 */
function buildRiderTags(unit, externalGrantedRules = null) {
  const inlineParts = [];
  const rules = [];
  if (hasRiderMagicalAttacks(unit)) rules.push("Magical Attacks");
  const {
    armourBane,
    unconditionalStrengthMods,
    grantedRules: unitGrantedRules,
  } = detectItemBonuses([unit]);
  // Poisoned Attacks from a special rule doesn't apply when a magic weapon replaces
  // mundane attacks — only include unit.poisonedAttacks if no magic weapon is equipped.
  const magicWeapon = findMagicWeapon(unit);
  const hasPoisoned =
    ((unit.poisonedAttacks ?? false) && magicWeapon === null) ||
    unitGrantedRules.has("poisoned attacks") ||
    (externalGrantedRules?.has("poisoned attacks") ?? false);
  if (hasPoisoned) rules.push("Poisoned Attacks");
  if (armourBane > 0)
    inlineParts.push(
      `<span class="text-wh-phase-combat font-mono ml-1">AB(${armourBane})</span>`,
    );
  for (const sm of unconditionalStrengthMods)
    inlineParts.push(
      `<span class="text-wh-phase-combat font-mono ml-1">S${sm}</span>`,
    );
  return { inline: inlineParts.join(""), rules };
}

/**
 * A crew's tags: the unit's Poisoned Attacks (a Cauldron's Witch Elves),
 * whatever magic weapon the character riding it carries
 * @param {import("../types").Unit} unit
 * @param {Set<string> | null} [externalGrantedRules]
 * @returns {import("../types").WeaponTags}
 */
function buildCrewTags(unit, externalGrantedRules = null) {
  const poisoned =
    (unit.poisonedAttacks ?? false) ||
    (externalGrantedRules?.has("poisoned attacks") ?? false);
  return { inline: "", rules: poisoned ? ["Poisoned Attacks"] : [] };
}

/**
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {import("../types").WeaponTags}
 */
export function buildMountWeaponTags(w) {
  return isWeaponMagical(w) ? MAGIC_TAGS : { inline: "", rules: [] };
}

/**
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {import("../types").WeaponTags}
 */
export function weaponPoisonTags(w) {
  return { inline: "", rules: w.poisonedAttacks ? ["Poisoned Attacks"] : [] };
}

/**
 * @param {import("../types").WeaponTags} t1
 * @param {import("../types").WeaponTags} t2
 * @returns {import("../types").WeaponTags}
 */
export function mergeTagParts(t1, t2) {
  return {
    inline: t1.inline + t2.inline,
    rules: [...new Set([...t1.rules, ...t2.rules])],
  };
}

/**
 * @param {import("../types").Unit} u
 * @returns {string}
 */
/**
 * Rows for panels that once merged identical units: every unit now
 * records its own losses, so each keeps its own row
 * @template T
 * @param {T[]} entries
 */
const ownRows = (entries) => entries.map((e) => ({ ...e, merged: false }));

/** @param {import("../types").Unit} u */
function getUnitLd(u) {
  if (u.stats) {
    for (const profile of u.stats) {
      if (profile.Ld && profile.Ld !== "-") return profile.Ld;
    }
  }
  return "?";
}

// For crewed units (beast + handlers), returns { primary, alt } where primary is the
// handlers' Ld (used while alive) and alt is the beast's own Ld (fallback).
// Returns null when there is only one distinct Ld value.
/** @param {import("../types").Unit} u */
function getCrewedLds(u) {
  if (!u.stats || u.stats.length < 2 || !u.stats[0].crewed) return null;
  const beastLd = u.stats[0].Ld && u.stats[0].Ld !== "-" ? u.stats[0].Ld : null;
  /** @type {string | null} */
  let crewLd = null;
  for (let i = 1; i < u.stats.length; i++) {
    if (u.stats[i].Ld && u.stats[i].Ld !== "-") {
      crewLd = u.stats[i].Ld;
      break;
    }
  }
  if (!beastLd || !crewLd || beastLd === crewLd) return null;
  return { primary: crewLd, alt: beastLd };
}

/**
 * Leadership to show for a unit's own profile: "7", or "8/4" for a crewed
 * monster (crew's Ld while they live / the beast's own).
 * @param {import("../types").Unit} u
 */
function unitLdLabel(u) {
  const crewed = getCrewedLds(u);
  return crewed ? `${crewed.primary}/${crewed.alt}` : getUnitLd(u);
}

// Large Target (own rule or from the mount) extends General/BSB range to 18".
/** @param {import("../types").Unit} unit */
function hasLargeTarget(unit) {
  return hasRule(unit, "large target");
}

/**
 * @param {import("../types").Army} army
 * @returns {import("../types").LeadershipData}
 */
export function buildCombatLeadershipData(army) {
  if (army.units.length === 0) {
    return {
      rows: [],
      general: null,
      generalLd: null,
      generalRange: 12,
      bsb: null,
      bsbRange: 12,
    };
  }

  const { isJoined, joinedTo } = joinedCharacters(army);

  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;

    const assignedChars = joinedTo(u.id);
    const crewedLds = getCrewedLds(u);
    const allLds = [
      ...(crewedLds
        ? [parseInt(crewedLds.primary), parseInt(crewedLds.alt)]
        : [parseInt(getUnitLd(u)) || 0]),
      ...assignedChars.map((x) => parseInt(getUnitLd(x)) || 0),
    ].filter((x) => x > 0);
    const maxLd = allLds.length > 0 ? String(Math.max(...allLds)) : "?";
    const ldAlt = crewedLds && !assignedChars.length ? crewedLds.alt : null;

    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: u.strength,
      ld: maxLd,
      ldAlt,
      ldNum: parseInt(maxLd) || 0,
      chars: assignedChars.map((c) => c.name),
      charIds: assignedChars.map((c) => c.id),
      hasMusician: Boolean(u.hasMusician),
    });
  }

  // a row per unit (each has its own rules and losses)
  const rows = ownRows(entries).sort((a, b) => b.ldNum - a.ldNum);

  const general = army.units.find((u) => u.isGeneral) ?? null;
  const bsb = army.units.find((u) => u.isBSB) ?? null;

  const ld = general ? getUnitLd(general) : "?";
  return {
    rows,
    general,
    generalLd: ld === "?" ? null : ld,
    generalRange: general && hasLargeTarget(general) ? 18 : 12,
    bsb,
    bsbRange: bsb && hasLargeTarget(bsb) ? 18 : 12,
  };
}

/**
 * Whether a unit still has the Blessing of the Lady from praying, for its
 * card's toggle; null when it doesn't apply (didn't pray, Grail Vow, not
 * Bretonnian)
 * @param {import("../types").Army} army
 * @param {import("../types").Unit} unit
 * @returns {import("../types").BlessingState | null}
 */
function blessingOf(army, unit) {
  if (!prayedForBlessing(unit)) return null;
  // Exiles earn it during the game (Reclaimed Glory); others pray for it
  if (!isExiles(army) && !hasPrayed(army)) return null;
  return {
    has: isBlessed(army, unit),
    lost: getBlessingLost().has(unit.id),
    earned: isExiles(army),
  };
}

/**
 * Warband: Leadership plus the current Rank Bonus, up to 10 (not when
 * fleeing, nor for Restraint or an Impetuous unit's charge test). Null when
 * ranks don't change it.
 * @param {import("../types").Unit} unit
 * @param {string} ld
 * @param {import("../types").Formation | null} formation
 * @returns {string | null}
 */
export function warbandLd(unit, ld, formation) {
  if (!formation?.bonus || !hasRule(unit, "warband")) return null;
  if (!/^\d+$/.test(ld)) return null;
  const withRanks = Math.min(10, Number(ld) + formation.bonus);
  return withRanks > Number(ld) ? String(withRanks) : null;
}

/**
 * A unit's static combat result bonus: Close Order (10+ Unit Strength), a
 * standard, the Battle Standard (when the BSB is with it), and items that add to combat result (its joined characters'
 * too); and whether it has a musician (which counts when the result is a
 * draw). Characters and ridden monsters get no Close Order bonus.
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} [joined] - characters with the unit
 * @param {number} [unitStrength] - after casualties (Close Order needs 10+)
 * @returns {import("../types").StaticCombatResult}
 */
export function staticCombatResult(
  unit,
  joined = [],
  unitStrength = unit.unitStrength,
) {
  const bonuses = [];
  let total = 0;
  // in Close Order (a Lance too), not Open Order or Skirmishing
  const closeOrder =
    hasRule(unit, "close order") &&
    !["open-order", "skirmish"].includes(formationNow(unit) ?? "");
  if (closeOrder && unitStrength >= 10) {
    bonuses.push("Close Order +1");
    total += 1;
  }
  // the unit's own standard (a BSB's banner counts below instead), while
  // it has it
  if (
    unit.hasStandard &&
    !unit.isBSB &&
    !getUnitStatuses()[unit.id]?.standardLost
  ) {
    bonuses.push("Standard +1");
    total += 1;
  }
  // the Battle Standard: +1 more for the unit it's with
  if ([unit, ...joined].some((m) => m.isBSB)) {
    bonuses.push("Battle Standard +1");
    total += 1;
  }
  for (const model of [unit, ...joined])
    for (const item of model.magicItems || [])
      if (item.combatResBonus) {
        bonuses.push(`${item.name} +${item.combatResBonus}`);
        total += item.combatResBonus;
      }
  return { total, bonuses, musician: Boolean(unit.hasMusician) };
}

/**
 * A unit's detachments (e.g. the beasts in a Beast Pack), as combat profiles
 * @param {import("../types").Unit} unit
 * @returns {import("../types").DetachmentProfile[]}
 */
function detachmentProfiles(unit) {
  return (unit.detachments || []).map((d) => {
    const dStats = d.stats?.[0];
    return {
      name: d.name,
      strength: d.strength,
      i: dStats?.I || "?",
      ws: dStats?.WS || "?",
      s: dStats?.S || "?",
      a: dStats?.A || "?",
      weapons: (d.weapons || []).map(withRuleFlags),
    };
  });
}

/**
 * Banners carried by characters who've joined a unit, with their labels
 * @param {import("../types").Unit[]} chars
 */
function joinedCharacterBanners(chars) {
  const banners = chars.flatMap((char) =>
    (char.magicItems || []).filter(
      (i) => i.type === "banner" || i.type === "standard",
    ),
  );
  return {
    names: banners.map((i) => i.name),
    labels: Object.fromEntries(
      banners.flatMap((i) => (i.label ? [[i.name, i.label]] : [])),
    ),
  };
}

/**
 * The combat profile of a character who has joined a unit: their own
 * stats, weapons, mount and items, shown on the unit's card.
 * @param {import("../types").Unit} char
 * @param {Set<string>} grantedRules - rules the unit's items give everyone
 * @param {import("../types").Army} army
 * @param {boolean} [hostFleeing]
 * @returns {import("../types").JoinedCharacterProfile}
 */
function joinedCharacterProfile(char, grantedRules, army, hostFleeing = false) {
  // their fighters, as on their own card (worked out when the army was read)
  const fighters = char.fighters ?? [];
  const body = char.combatBody ?? null;
  const rider = fighters.find((f) => f.role === "rider");
  const mount = fighters.find((f) => f.role === "mount");
  const mountRidden = isBigMount(char.mount ?? null);
  const { itemNames, singleUseItems, combatRules } = kitOf(char);
  return {
    name: char.name,
    points: char.points,
    i: rider?.i ?? "?",
    ws: rider?.ws ?? "?",
    s: rider?.s ?? "?",
    a: rider?.a ?? "?",
    t: body?.t ?? "?",
    w: body?.w ?? "?",
    ld: unitLdLabel(char),
    as: char.armourSave ?? null,
    mr: char.magicResistance ? parseInt(char.magicResistance) : null,
    ward: wardWithBlessing(army, char),
    id: char.id,
    blessing: blessingOf(army, char),
    regen: char.regen ?? null,
    weapons: rider?.weapons.length ? rider.weapons : [HAND_WEAPON],
    // their mount, whether ridden (a Griffon) or in their own profile
    // (Ariandir, the Shadow Steed)
    mount: mount ?? null,
    crew: fighters.filter((f) => f.role === "crew"),
    impactHits: mountRidden ? (char.mount?.impactHits ?? null) : null,
    impactS: mountRidden ? (body?.impactS ?? mount?.s ?? null) : null,
    troopHits: body?.troopHits ?? null,
    tags: buildRiderTags(char, grantedRules),
    crewTags: buildCrewTags(char, grantedRules),
    combatRules,
    itemNames,
    singleUseItems,
    spells: combatSpellsOf(char),
    castingExtras: castingExtrasOf(char, "choose-fight"),
    // a joined character flees with its unit
    casualties: casualtiesOf(char, { unitFleeing: hostFleeing }),
  };
}

/**
 * A unit's Magic Resistance: the best (most negative) of anyone in it,
 * while they live. A joined Paladin's Lodestones cover the knights he
 * leads. 0 for none.
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} joined
 */
function unitMR(unit, joined) {
  return Math.min(
    0,
    ...[unit, ...joined.filter((c) => !casualtiesOf(c).destroyed)].map(
      (u) => parseInt(u.magicResistance ?? "0") || 0,
    ),
  );
}

/**
 * What every combat card has, whatever the unit: identity, defences,
 * items and banners (its joined characters' banners too), item bonuses,
 * joined characters and Unit Strength.
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} joined
 * @param {import("../types").Army} army
 */
function cardBasics(unit, joined, army) {
  const mr = unitMR(unit, joined);
  const { apMod, conditionalStrengthMods, grantedRules } = detectItemBonuses([
    unit,
    ...joined,
  ]);
  const items = kitOf(unit);
  const joinedBanners = joinedCharacterBanners(joined);
  const formation = formationOf(unit, joined);
  const ld = unitLdLabel(unit);
  // casualties so far: models and Unit Strength now (a single model's
  // losses are Wounds, which don't change it)
  const casualties = casualtiesOf(unit);
  const lost = casualties.kind === "models" ? casualties.lost : 0;
  const perModel = unit.strength ? (unit.unitStrength ?? 0) / unit.strength : 0;
  const unitStrengthNow =
    casualties.unitStrengthLeft ?? (unit.unitStrength ?? 0) - lost * perModel;
  return {
    grantedRules, // rules items give the whole unit (Poisoned Attacks)
    card: {
      unitId: unit.id,
      // its formation, and the others it may adopt (a character on its own:
      // a Skirmisher, or its mount's)
      formationNow: isCharacter(unit)
        ? characterFormation(unit)
        : formationNow(unit),
      formationOptions: formationsOf(unit),
      casualties,
      unitName: unit.name,
      customName: unit.customName,
      points: unit.points,
      strength: (unit.strength ?? 1) - lost,
      ld,
      ldWithRanks: warbandLd(unit, ld, formation),
      combatResult: staticCombatResult(unit, joined, unitStrengthNow),
      // its command group: champions by name, standard (and whether it's
      // been lost), musician; not a character's
      command: isCharacter(unit)
        ? null
        : {
            champions: (unit.fighters ?? [])
              .filter((f) => f.role === "champion")
              .map((f) => f.name ?? "Champion"),
            standard: unit.hasStandard
              ? { lost: Boolean(getUnitStatuses()[unit.id]?.standardLost) }
              : null,
            musician: Boolean(unit.hasMusician),
          },
      formation,
      as: unit.armourSave ?? null,
      mr: mr !== 0 ? `${mr}` : null,
      ward: wardWithBlessing(army, unit),
      blessing: blessingOf(army, unit),
      regen: unit.regen ?? null,
      singleUseItems: items.singleUseItems,
      itemNames: items.itemNames,
      bannerNames: [...items.bannerNames, ...joinedBanners.names],
      bannerLabels: { ...items.bannerLabels, ...joinedBanners.labels },
      // not a rule that's only while companions are left, once they're gone
      // (Spectral Hounds after Orion's last Hound)
      combatRules: casualties.companions?.left
        ? items.combatRules
        : items.combatRules.filter(
            (name) =>
              !findRule(normaliseRuleName(name))?.phases.some(
                (p) => typeof p === "object" && p.whileCompanions,
              ),
          ),
      spells: combatSpellsOf(unit),
      castingExtras: castingExtrasOf(unit, "choose-fight"),
      apMod,
      conditionalStrengthMods,
      assignedCharProfiles: joined.map((c) =>
        joinedCharacterProfile(c, grantedRules, army, casualties.fleeing),
      ),
      unitStrength:
        unitStrengthNow +
        joined.reduce((sum, c) => sum + (c.unitStrength ?? 0), 0),
      detachments: detachmentProfiles(unit),
    },
  };
}

/**
 * A unit the app has no profile for: name, items and a hand weapon
 * @param {import("../types").Unit} unit
 * @param {ReturnType<typeof cardBasics>} basics
 * @returns {import("../types").CombatCard}
 */
function unitWithoutStatsCard(unit, { card, grantedRules }) {
  return {
    ...card,
    mount: null,
    t: "?",
    w: "?",
    iNum: 0,
    fighters: [
      {
        role: "rider",
        name: null,
        i: "?",
        ws: "?",
        s: "?",
        a: "?",
        weapons: [HAND_WEAPON],
      },
    ],
    stomp: unit.stomp ?? null,
    impactHits: unit.impactHits ?? null,
    riderTags: buildRiderTags(unit, grantedRules),
    crewTags: buildCrewTags(unit, grantedRules),
  };
}

/**
 * A unit's combat card: its fighters (rank and file or rider, champions,
 * crew, mount) and fighting body, with what the game changes on top.
 * @param {import("../types").Unit} unit
 * @param {ReturnType<typeof cardBasics>} basics
 * @returns {import("../types").CombatCard}
 */
function unitCard(unit, basics) {
  const { card, grantedRules } = basics;
  // worked out when the army was read (always, for a unit with a profile)
  const { fighters = [], combatBody: body } = unit;
  if (!body) return unitWithoutStatsCard(unit, basics);
  const crewLost = card.casualties?.crew?.lost;
  // companions lost (Orion's Hounds): their row counts those left, and
  // goes with the last
  const companions = card.casualties?.companions;
  const companionRow = companions?.lost
    ? companionsOf(unit).find(Boolean)?.Name
    : null;
  const shown = companionRow
    ? fighters.flatMap((f) =>
        f.name?.startsWith(companionRow)
          ? companions?.left
            ? [{ ...f, name: `${companionRow} (x${companions.left})` }]
            : []
          : [f],
      )
    : fighters;
  return {
    ...card,
    ...body,
    // a war machine's crew: -1 Attack for each Wound they've lost
    fighters: crewLost
      ? shown.map((f) =>
          f.role === "crew" && /^\d+$/.test(String(f.a))
            ? { ...f, a: String(Math.max(0, Number(f.a) - crewLost)) }
            : f,
        )
      : shown,
    // rules items give the whole unit, including a joined character's
    // (Amulet of the Serpent: "the bearer and any unit they join")
    riderTags: buildRiderTags(unit, grantedRules),
    crewTags: buildCrewTags(unit, grantedRules),
  };
}

/**
 * One combat card per unit (joined characters shown with their unit),
 * identical units on one card, fastest Initiative first.
 * @param {import("../types").Army} army
 * @returns {import("../types").CombatCard[]}
 */
export function buildCombatEntries(army) {
  if (army.units.length === 0) return [];
  const { isJoined, joinedTo } = joinedCharacters(army);

  const entries = [];
  for (const unit of army.units) {
    if (isCharacter(unit) && isJoined(unit.id)) continue;
    const basics = cardBasics(unit, joinedTo(unit.id), army);
    const stats = unit.stats?.[0];
    entries.push(
      stats ? unitCard(unit, basics) : unitWithoutStatsCard(unit, basics),
    );
  }

  // every unit records its own losses, so each has its own card
  return ownRows(entries).sort((a, b) => b.iNum - a.iNum);
}

/**
 * @param {import("../types").Army} army
 * @returns {import("../types").DefensiveRow[]}
 */
export function buildDefensiveStatsEntries(army) {
  if (army.units.length === 0) return [];

  const { isJoined, joinedTo } = joinedCharacters(army);

  /** @param {import("../types").Unit} u */
  function extractStats(u) {
    const stats = u.stats?.[0];
    const mount = u.mount ?? null;
    const isRiddenMonster = isBigMount(mount);
    const baseT = parseInt(stats?.T) || 0;
    const baseW = parseInt(stats?.W) || 0;
    const tw = mountedTW(baseT, baseW, mount);
    const t = isRiddenMonster ? `${tw.t}` : stats?.T || "?";
    const w = isRiddenMonster ? `${tw.w}` : stats?.W || "?";
    const as = u.armourSave ?? null;
    const ward = wardWithBlessing(army, u);
    const regen = u.regen ?? null;
    const mr = u.magicResistance ?? null;
    const ld = getUnitLd(u);
    const hasEvasive = hasRule(u, "evasive");
    return {
      t,
      w,
      as,
      ward,
      regen,
      mr,
      ld,
      hasEvasive,
      mount: isRiddenMonster ? (mount?.name ?? null) : null,
    };
  }

  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;
    const stats = extractStats(u);
    const joined = joinedTo(u.id);
    // as on the combat cards: casualties, and Warband's Ld with ranks
    const formation = formationOf(u, joined);
    const casualties = casualtiesOf(u);
    const mr = unitMR(u, joined);
    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: (u.strength ?? 1) - (formation?.lost ?? 0),
      ...stats,
      // the unit's row: the best MR of anyone in it
      mr: mr !== 0 ? `${mr}` : null,
      ldWithRanks: warbandLd(u, stats.ld, formation),
      ranked: Boolean(formation),
      ldNum: parseInt(stats.ld) || 0,
      casualties,
      chars: joined.map((c) => ({
        id: c.id,
        name: c.name,
        ...extractStats(c),
        // a joined character flees with its unit
        casualties: casualtiesOf(c, {
          unitFleeing: Boolean(casualties.fleeing),
        }),
        // champions count as rank and file; a single model's Wounds don't
        lookOutSir: casualties.destroyed
          ? null
          : lookOutSir(
              c,
              u,
              casualties.kind === "models" ? casualties.left : 1,
            ),
      })),
    });
  }
  // every unit records its own losses: never merged
  return ownRows(entries).sort((a, b) => b.ldNum - a.ldNum);
}

/**
 * A field of a unit's rules' data, from the first rule that has it
 * @param {import("../types").Unit} unit
 * @param {keyof import("../types").SpecialRule} field
 * @returns {{ rule: any, value: any } | null}
 */
function ruleField(unit, field) {
  for (const r of unit.specialRules ?? []) {
    const value = r[field] ?? findRule(r.id ?? r.displayName)?.[field];
    if (value) return { rule: r, value };
  }
  return null;
}

/**
 * Worst Among Equals: a Slayer Host's Daemon Slayer or Dragon Slayer
 * General doesn't have Inspiring Presence
 * @param {import("../types").Army} army
 * @param {import("../types").Unit} general
 */
const worstAmongEquals = (army, general) =>
  army.composition === "slayer-host" &&
  /^(daemon|dragon)-slayer\b/.test(general.id);

/**
 * Whose Leadership units may use besides their own, from the rules' data:
 * the General's (Inspiring Presence) and the Battle Standard's re-roll,
 * which some units can't use (Levies); a Troll Hag's or Shaman's for Troll
 * units; a vow-bearer's for peasants. Nothing from a model that's dead or
 * fleeing.
 * @param {import("../types").Army} army
 * @param {import("../types").LeadershipData} [lead] - already built
 * @returns {import("../types").LeadershipAids}
 */
export function buildLeadershipAids(
  army,
  lead = buildCombatLeadershipData(army),
) {
  const { general, generalLd, generalRange, bsb, bsbRange, rows } = lead;
  const down = new Set(
    armyLosses(army)
      .rows.filter(({ c }) => c.destroyed || c.fleeing)
      .map(({ unit }) => unit.id),
  );
  const ldOf = new Map(rows.map((r) => [r.id, parseInt(r.ld) || 0]));
  /** @param {import("../types").Unit[]} units */
  const bestLd = (units) =>
    units.reduce((a, b) =>
      (ldOf.get(b.id) ?? 0) > (ldOf.get(a.id) ?? 0) ? b : a,
    );
  const ld = parseInt(generalLd ?? "") || null;

  // Peasantry: units within 6" of a vow-bearer who isn't fleeing may use
  // their Ld
  const peasantry = findRule("peasantry");
  const vows = peasantry?.ldFromRules ?? [];
  // a vow another replaces doesn't count (the Exile's Vow replaces the
  // Knight's Vow; a Grail Vow the Knight's and Questing Vows)
  /** @param {import("../types").Unit} u */
  const vowOf = (u) =>
    rulesOf(u).find((r) => r.id && vows.includes(r.id)) ?? null;
  const vowed = army.units.filter((u) => vowOf(u));
  const hasPeasants = army.units.some((u) => ruleField(u, "ldFromRules"));
  const vowLenders = new Map(
    (hasPeasants ? vowed : [])
      .filter((u) => !down.has(u.id))
      .flatMap((u) => {
        const vow = vowOf(u);
        if (!vow) return [];
        const vowLd = ldOf.get(u.id) || null;
        return [
          [
            u.id,
            {
              key: `aid:vow:${u.id}`,
              name: vow.displayName,
              kind: /** @type {const} */ ("rule"),
              text: `Unless ${u.name} is fleeing, friendly units with the Peasantry special rule within 6" of them may use their Leadership${vowLd ? ` (${vowLd})` : ""} instead of their own. ${vow.description ?? ""}`.trim(),
              table: null,
              units: [u.name],
              inline: false,
            },
          ],
        ];
      }),
  );

  // Troll units may use the Ld of a Troll Hag (Motherly Love) or Ogdruz
  // (Da Troll Calla); in a Troll Horde (Oi! Dis Way!), of Shamans too
  const lenders = army.units.flatMap((u) => {
    const lends = ruleField(u, "lendsLdTo");
    return lends ? [{ unit: u, keyword: lends.value }] : [];
  });
  const shamans = army.units
    .map((u) => ruleField(u, "ldFromUnits"))
    .find(Boolean);
  const sources = army.units.filter(
    (u) =>
      !down.has(u.id) &&
      (lenders.some((l) => l.unit === u) ||
        shamans?.value.includes(u.id.split(".")[0])),
  );
  const trollBest = sources.length ? bestLd(sources) : null;
  // a lender's own rule, or the Shamans' (one of them is why trollBest is
  // a source)
  const trollRule = trollBest
    ? (ruleField(trollBest, "lendsLdTo")?.rule ?? shamans?.rule)
    : null;
  const trollLd = trollBest ? (ldOf.get(trollBest.id) ?? 0) : 0;

  const replaced = bsb ? ruleField(bsb, "replacesHoldYourGround")?.rule : null;

  return {
    vow: { ids: new Set(vowed.map((u) => u.id)), lenders: vowLenders },
    troll:
      trollBest && trollRule
        ? {
            id: trollBest.id,
            chip: {
              key: "aid:troll",
              name: trollRule.displayName,
              kind: /** @type {const} */ ("rule"),
              text: `${findRule(trollRule.id ?? trollRule.displayName)?.description ?? ""} (${trollBest.name}: Leadership ${trollLd}.)`.trim(),
              table: null,
              units: [trollBest.name],
              inline: false,
            },
          }
        : null,
    general:
      general && !down.has(general.id) && !worstAmongEquals(army, general)
        ? {
            id: general.id,
            name: general.name,
            ld,
            range: generalRange,
            chip: {
              key: "aid:inspiring-presence",
              name: "Inspiring Presence",
              kind: /** @type {const} */ ("rule"),
              text: `Unless the General (${general.name}) is fleeing, friendly units within ${generalRange}" of them may use their Leadership${ld ? ` (${ld})` : ""} instead of their own (so rally your General first!).`,
              table: null,
              units: [general.name],
              inline: false,
            },
          }
        : null,
    bsb:
      bsb && !down.has(bsb.id)
        ? {
            id: bsb.id,
            name: bsb.name,
            range: bsbRange,
            chip: {
              key: "aid:hold-your-ground",
              // a rule that replaces Hold Your Ground (a Wight Banner)
              name: replaced ? replaced.displayName : "Hold Your Ground",
              kind: /** @type {const} */ ("rule"),
              text: replaced
                ? `${findRule(replaced.id ?? replaced.displayName)?.description ?? ""} (${bsb.name}, within ${bsbRange}".)`
                : `Unless the Battle Standard Bearer (${bsb.name}) is fleeing, friendly units within ${bsbRange}" of them may re-roll the 2D6 for a Break test (the second roll stands), and re-roll any failed Panic or Rally test.`,
              table: null,
              units: [bsb.name],
              inline: false,
            },
          }
        : null,
  };
}
