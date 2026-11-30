import { mergeDuplicates } from "../utils/merge-duplicates.js";
import { isCharacter, joinedCharacters } from "../utils/characters.js";
import { hasRule, isMachineWeaponRule } from "../helpers.js";
import { COMBAT_WEAPONS, getWeapon } from "../data/weapons.js";
import { findMount, isBigMount, mountedTW } from "../parsers/resolve.js";
import { formationOf } from "./formation.js";
import { casualtiesOf } from "./casualties.js";
import { combatSpellsOf, castingExtrasOf } from "./combat-spells.js";
import {
  hasPrayed,
  isBlessed,
  isExiles,
  prayedForBlessing,
  wardWithBlessing,
} from "./blessing.js";
import { getBlessingLost } from "../state.js";

export const HAND_WEAPON = { name: "Hand Weapon", s: "S", ap: "—", rules: [] };

/** @param {import("../types").Unit} unit */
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
function findMagicWeapon(unit) {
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
        s: item.s,
        ap: item.ap || "—",
        rules: item.effect ? [item.effect] : [],
        attacks: item.attacks || virtueAttacks || null,
        profiles: item.profiles || null,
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
    weapons.push(magicWeapon);
    matched.add(magicWeapon.name);
    return { weapons, matched };
  }

  // In canonical schema, weapons are already resolved
  if (Array.isArray(unit.weapons)) {
    for (const weapon of unit.weapons) {
      if (weapon && !matched.has(weapon.name)) {
        matched.add(weapon.name);
        // Convert resolved weapon to format expected by rest of code
        weapons.push({
          name: weapon.name,
          s: weapon.s || null,
          ap: weapon.ap || "—",
          rules: weapon.rules || [],
          attacks: weapon.attacks || null,
          reservedAttacks: weapon.reservedAttacks || null,
        });
      }
    }
    return { weapons, matched };
  }

  return { weapons, matched };
}

/**
 * @param {import("../types").Unit} unit
 * @param {Set<string>} alreadyMatched
 */
function matchMountWeapons(unit, alreadyMatched) {
  const weapons = [];
  if (!unit.mount) return weapons;

  const mount = unit.mount;
  if (!mount?.weapons) return weapons;

  for (const wKey of mount.weapons) {
    const weapon = getWeapon(COMBAT_WEAPONS, wKey);
    if (weapon && !alreadyMatched.has(weapon.name)) {
      alreadyMatched.add(weapon.name);
      weapons.push(weapon);
    }
  }

  return weapons;
}

/** @param {import("../types").Unit} unit */
function detectSingleUseItems(unit) {
  return (unit.magicItems || []).filter(
    (item) =>
      (item.type === "armour" || item.type === "talisman") &&
      item.effect?.toLowerCase().includes("single use"),
  );
}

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
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {boolean}
 */
function isWeaponMagical(w) {
  return w.rules?.some((r) => /^Magical Attacks/i.test(r)) || false;
}

/**
 * @param {import("../types").Unit} unit
 * @param {Set<string> | null} [externalGrantedRules]
 * @returns {import("../types").WeaponTags}
 */
function buildRiderTags(unit, externalGrantedRules = null) {
  const inlineParts = [];
  const subSpans = [];
  if (hasRiderMagicalAttacks(unit)) {
    inlineParts.push(
      '<span class="text-wh-phase-combat font-mono ml-1">\u2728</span>',
    );
    subSpans.push('<span class="text-violet-400">Magical Attacks</span>');
  }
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
  if (hasPoisoned) {
    inlineParts.push(
      '<span class="text-wh-phase-combat font-mono ml-1">\u2620\uFE0F</span>',
    );
    subSpans.push('<span class="text-green-400">Poisoned Attacks</span>');
  }
  if (armourBane > 0)
    inlineParts.push(
      `<span class="text-wh-phase-combat font-mono ml-1">AB(${armourBane})</span>`,
    );
  for (const sm of unconditionalStrengthMods)
    inlineParts.push(
      `<span class="text-wh-phase-combat font-mono ml-1">S${sm}</span>`,
    );
  return {
    inline: inlineParts.join(""),
    sub:
      subSpans.length > 0
        ? `<div class="text-xs mt-0.5">${subSpans.join('<span class="text-wh-muted">, </span>')}</div>`
        : "",
  };
}

/**
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {import("../types").WeaponTags}
 */
export function buildMountWeaponTags(w) {
  if (isWeaponMagical(w))
    return {
      inline: '<span class="text-wh-phase-combat font-mono ml-1">\u2728</span>',
      sub: '<div class="text-xs mt-0.5"><span class="text-violet-400">Magical Attacks</span></div>',
    };
  return { inline: "", sub: "" };
}

/**
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {import("../types").WeaponTags}
 */
export function weaponPoisonTags(w) {
  if (!w.rules?.some((r) => r.toLowerCase().includes("poisoned attacks")))
    return { inline: "", sub: "" };
  return {
    inline:
      '<span class="text-wh-phase-combat font-mono ml-1">\u2620\uFE0F</span>',
    sub: '<div class="text-xs mt-0.5"><span class="text-green-400">Poisoned Attacks</span></div>',
  };
}

/**
 * @param {import("../types").WeaponTags | null} t1
 * @param {import("../types").WeaponTags | null} t2
 * @returns {import("../types").WeaponTags}
 */
export function mergeTagParts(t1, t2) {
  if (!t2.inline && !t2.sub) return t1;
  if (!t1.inline && !t1.sub) return t2;
  return {
    inline: t1.inline + t2.inline,
    sub: [t1.sub, t2.sub].filter(Boolean).join(""),
  };
}

const COMBAT_VOWS = ["the grail vow", "the questing vow"];

/** @param {import("../types").Unit} unit */
function buildItemNames(unit) {
  const names = (unit.magicItems || []).map((item) => item.name);
  for (const rule of unit.specialRules || []) {
    const lower = rule.displayName?.toLowerCase();
    if (
      lower &&
      COMBAT_VOWS.includes(lower) &&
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
  const bannerNames = [];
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
    if (item.type === "arcane-item" || item.boundSpell) return false;
    return true;
  });
  return { itemNames, bannerNames, bannerLabels, singleUseItems: suItems };
}

/** @param {import("../types").Unit} unit */
function findChampions(unit) {
  if (!unit.stats || unit.stats.length < 2) return [];
  // Champion is a non-mount stat line (T is a real number, not "-" or "(+N)")
  const champions = [];
  for (let idx = 1; idx < unit.stats.length; idx++) {
    const s = unit.stats[idx];
    if (s.Ld !== "-" && s.T !== "-" && !s.T?.startsWith("(+")) {
      champions.push(s);
    }
  }
  return champions;
}

/** @param {import("../types").Unit} unit */
function getChampionWeapons(unit) {
  for (const item of unit.magicItems || []) {
    if (!item.championOnly) continue;
    if (item.type === "weapon") {
      return [
        {
          name: item.name,
          s: item.s || "S",
          ap: item.ap || "—",
          rules: item.effect ? [item.effect] : [],
          attacks: item.attacks || null,
        },
      ];
    }
  }
  return null;
}

/**
 * @param {string[]} equipmentStrings
 */
function resolveCrewWeapons(equipmentStrings) {
  const weapons = [];
  const seen = new Set();
  // Sort keys longest-first so more specific keys (e.g. "two hand weapons") win over
  // shorter substrings (e.g. "hand weapon") when both match the same equipment string.
  const sortedKeys = Object.keys(COMBAT_WEAPONS).sort(
    (a, b) => b.length - a.length,
  );
  for (const equipStr of equipmentStrings) {
    const lower = equipStr.toLowerCase();
    for (const key of sortedKeys) {
      if (lower.includes(key)) {
        const weapon = COMBAT_WEAPONS[key];
        if (!seen.has(weapon.name)) {
          seen.add(weapon.name);
          weapons.push(weapon);
        }
        break; // longest match wins per equipment string
      }
    }
  }
  return weapons;
}

/** @param {import("../types").Unit} unit */
function findCrewProfiles(unit) {
  const stats0 = unit.stats?.[0];
  if (!stats0 || unit.stats.length < 2) return [];
  if (stats0.crewed || stats0.A === "-") {
    return unit.stats.slice(1).filter((s) => s.A && s.A !== "-");
  }
  return [];
}

/** @param {import("../types").Unit} unit */
function findEmbeddedMount(unit) {
  if (!unit.stats || unit.stats.length < 2) return null;
  // Look for a mount profile: T is "-" or "(+N)", Ld is "-", not the first line
  for (let idx = 1; idx < unit.stats.length; idx++) {
    const s = unit.stats[idx];
    if (s.Ld === "-" && (s.T === "-" || s.T?.startsWith("(+"))) {
      // Try to match name against known mounts, stripping "(xN)" suffixes
      const cleanName = s.Name.replace(/\s*\(x?\d+\)$/i, "").trim();
      const mount = findMount(cleanName) || findMount(s.Name);
      return { statLine: s, mountData: mount };
    }
  }
  return null;
}

const COMBAT_RELEVANT_RULES = [
  "Untutored Arcanist",
  "armour bane",
  "beguiling aura",
  "killing blow",
  "flaming attacks",
  "immune to psychology",
  "stubborn",
  "unbreakable",
  "frenzy",
  "hatred",
  "eternal hatred",
  "counter charge",
  "furious charge",
  "first charge",
  "finest warhorses",
  "lance formation",
  "peasantry",
  "strike first",
  "strike last",
  "cleaving blow",
  "multiple wounds",
  "shield of the lady",
  "aura of the lady",
  "living saints",
  "murderous",
  "elven reflexes",
  "mighty constitution",
  "valour of ages",
  "arcane backlash",
  "unstable",
  "aspect of the hound",
  "aspect of the bear",
  "aspect of the boar",
  "aspect of the cat",
  "dance of death",
  "dark venom",
  "manbane",
  "rune of khaine",
  "stony stare",
  "wilful beast",
  "witchbrew",
  "sea dragon cloak",
  "abyssal howl",
  "monster handlers",
];

// Rules that grant a variable bonus attacks count to show alongside base attacks.
// Format: { ruleId -> attackBonus } where attackBonus is the string to append (e.g. "+D3").
const EXTRA_ATTACK_RULES = { "rune of khaine": "+D3" };

/** @param {import("../types").Unit} unit */
function extraAttackBonus(unit) {
  for (const rule of unit.specialRules || []) {
    const id = rule.id?.toLowerCase();
    if (id && EXTRA_ATTACK_RULES[id]) return EXTRA_ATTACK_RULES[id];
  }
  return null;
}

// Rules that apply only to the controlling model (rider/handler), not beasts or mounts
const RIDER_ONLY_RULES = new Set(["strike first", "elven reflexes"]);
// Troop types where rider and mount are distinct models (Elven Reflexes applies to rider only)
const CAVALRY_TROOP_TYPES = new Set(["LC", "HC", "MCa"]);

const MOUNT_CHARGE_RULES = ["Counter Charge", "Furious Charge", "First Charge"];

/**
 * @param {import("../types").Unit} unit
 * @returns {string[]}
 */
function extractCombatRules(unit) {
  const hasMount = !!unit.mount;
  const isCavalryMount = hasMount && !isBigMount(unit.mount);
  // Regular cavalry units store their type in stats.troopType with no explicit mount object
  const hasCavalryTroopType = (unit.stats?.[0]?.troopType ?? []).some((t) =>
    CAVALRY_TROOP_TYPES.has(t),
  );
  const isRiderContext = isCavalryMount || hasCavalryTroopType;
  const hasDetachments = (unit.detachments?.length ?? 0) > 0;
  const results = [];
  for (const rule of unit.specialRules || []) {
    // a war machine's crew fight with their own weapons, not the cannon's
    if (isMachineWeaponRule(unit, rule.displayName || "")) continue;
    const lower = (rule.displayName || "")
      .toLowerCase()
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/\s*\{[^}]*\}/g, "")
      .trim();
    if (COMBAT_RELEVANT_RULES.some((cr) => lower.includes(cr))) {
      let displayName = rule.displayName.replace(/\s*\{[^}]*\}/g, "").trim();
      if (lower === "elven reflexes") {
        if (isRiderContext) displayName += " (rider)";
        else if (hasDetachments) displayName += " (handler)";
      } else if (RIDER_ONLY_RULES.has(lower)) {
        if (hasMount) displayName += " (rider)";
        else if (hasDetachments) displayName += " (handler)";
      }
      results.push(displayName);
    }
  }
  // Charge rules the mount brings (e.g. a Bretonnian Warhorse's Counter Charge
  // and First Charge). Strike First is labelled because it only affects the mount.
  const mountRules = unit.mount?.rules ?? [];
  for (const name of MOUNT_CHARGE_RULES) {
    if (
      mountRules.includes(name) &&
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
 * @param {import("../types").Unit} u
 * @returns {string}
 */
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
      hasMusician: Boolean(u.hasMusician),
    });
  }

  // a row per unit (each has its own rules and losses)
  const rows = mergeDuplicates(entries, (e) => e.id).sort(
    (a, b) => b.ldNum - a.ldNum,
  );

  const general = army.units.find((u) => u.isGeneral) ?? null;
  const bsb = army.units.find((u) => u.isBSB) ?? null;

  let generalLd = null;
  let generalRange = 12;
  if (general) {
    if (general.stats) {
      for (const profile of general.stats) {
        if (profile.Ld && profile.Ld !== "-") {
          generalLd = profile.Ld;
          break;
        }
      }
    }
    if (hasLargeTarget(general)) generalRange = 18;
  }

  let bsbRange = 12;
  if (bsb) {
    if (hasLargeTarget(bsb)) bsbRange = 18;
  }

  return { rows, general, generalLd, generalRange, bsb, bsbRange };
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
  if (hasRule(unit, "close order") && unitStrength >= 10) {
    bonuses.push("Close Order +1");
    total += 1;
  }
  // the unit's own standard (a BSB's banner counts below instead)
  if (unit.hasStandard && !unit.isBSB) {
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
      weapons: d.weapons || [],
    };
  });
}

/**
 * The crew a ridden monster carries (e.g. a Cauldron of Blood's crew)
 * @param {import("../types").Mount} mount
 * @returns {import("../types").CrewProfile[]}
 */
function mountCrewProfiles(mount) {
  return mount.crew.map((c) => ({
    name: c.name,
    i: c.i,
    ws: c.ws,
    s: c.s,
    a: c.a,
    weapons: resolveCrewWeapons(c.equipment || []),
  }));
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
      banners.filter((i) => i.label).map((i) => [i.name, i.label]),
    ),
  };
}

/**
 * The mount's combat profile, from wherever this unit keeps it: a ridden
 * monster or howdah mount (the mount data), a chariot-like crewed unit
 * whose first line is the beast or vehicle, or a mount line embedded in
 * the unit's profiles (Knights Errant's warhorses). All null if none.
 * @param {import("../types").UnitProfile} stats
 * @param {import("../types").Mount | null} mount
 * @param {boolean} isRiddenMonster
 * @param {any} embedded
 * @param {boolean} hasEmbeddedMount
 */
function mountProfile(
  stats,
  mount,
  isRiddenMonster,
  embedded,
  hasEmbeddedMount,
) {
  if (isRiddenMonster || mount?.a) {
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
    const crewedMount = findMount(
      stats.Name.replace(/\s*\(x?\d+\)$/i, "").trim(),
    );
    return {
      i: parseInt(stats.I) || null,
      ws: parseInt(stats.WS) || null,
      a: parseInt(stats.A) || stats.A,
      s: parseInt(stats.S) || stats.S,
      name: stats.Name,
      stomp: crewedMount?.stomp || null,
      armourBane: crewedMount?.armourBane || null,
    };
  }
  if (hasEmbeddedMount) {
    const es = embedded.statLine;
    return {
      i: parseInt(es.I) || null,
      ws: parseInt(es.WS) || null,
      a: parseInt(es.A) || es.A,
      s: parseInt(es.S) || es.S,
      name: es.Name,
      stomp: embedded.mountData?.stomp || null,
      armourBane: embedded.mountData?.armourBane || null,
    };
  }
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

/** Weapons from a list of weapon keys, skipping unknown ones */
const weaponsFromKeys = (keys) =>
  keys.map((wKey) => getWeapon(COMBAT_WEAPONS, wKey)).filter(Boolean);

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
      name: c.Name,
      i: c.I,
      ws: c.WS,
      s: c.S,
      a: c.A,
      weapons:
        c.weapons?.length > 0
          ? weaponsFromKeys(c.weapons)
          : resolveCrewWeapons(c.equipment || []),
    })),
    ...(isRiddenMonster && mount.crew ? mountCrewProfiles(mount) : []),
  ];
}

/** Magic weapon markers for a champion's own weapons */
const MAGIC_TAGS = {
  inline: '<span class="text-wh-phase-combat font-mono ml-1">\u2728</span>',
  sub: '<div class="text-xs mt-0.5"><span class="text-violet-400">Magical Attacks</span></div>',
};

/**
 * Champions (Lordling, Herald…): their own stats where they differ from
 * the rank and file, and their own weapons if they have any.
 * @param {import("../types").Unit} unit
 * @param {import("../types").UnitProfile[]} champions
 * @param {{ i: string, ws: string, s: string, weapons: (import("../types").CombatWeapon | import("../types").ResolvedWeapon)[] }} rankAndFile
 * @returns {import("../types").ChampionProfile[]}
 */
function championProfiles(unit, champions, rankAndFile) {
  return champions.map((champion) => {
    const ownWeapons = getChampionWeapons(unit);
    return {
      name: champion.Name,
      i: champion.I || rankAndFile.i,
      ws: champion.WS || rankAndFile.ws,
      s: champion.S || rankAndFile.s,
      a: champion.A || "?",
      weapons: ownWeapons || rankAndFile.weapons,
      tags: ownWeapons
        ? ownWeapons.some((w) => isWeaponMagical(w))
          ? MAGIC_TAGS
          : { inline: "", sub: "" }
        : null,
    };
  });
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
  const mountWeapons = matchMountWeapons(unit, matched);
  if (embedded && mountWeapons.length === 0 && embedded.mountData?.weapons) {
    for (const weapon of weaponsFromKeys(embedded.mountData.weapons)) {
      if (matched.has(weapon.name)) continue;
      matched.add(weapon.name);
      mountWeapons.push(weapon);
    }
  }
  return { riderWeapons: riderWeaponsOf(stats, weapons, crew), mountWeapons };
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
 * The combat profile of a character who has joined a unit: their own
 * stats, weapons, mount and items, shown on the unit's card.
 * @param {import("../types").Unit} char
 * @param {Set<string>} grantedRules - rules the unit's items give everyone
 * @returns {import("../types").JoinedCharacterProfile}
 */
function joinedCharacterProfile(char, grantedRules, army, hostFleeing = false) {
  const stats = char.stats?.[0];
  const { weapons, matched } = matchRiderWeapons(char);
  const mount = char.mount ?? null;
  const isRiddenMonster = isBigMount(mount);
  const mountFights = mount?.a && mount.a !== "-";
  const tw = mountedTW(parseInt(stats?.T) || 0, parseInt(stats?.W) || 0, mount);
  const { itemNames, singleUseItems } = buildFilteredItems(char);
  return {
    name: char.name,
    points: char.points,
    i: stats?.I || "?",
    ws: stats?.WS || "?",
    s: stats?.S || "?",
    a: stats?.A ? `${stats.A}${extraAttackBonus(char) ?? ""}` : "?",
    t: isRiddenMonster ? `${tw.t}` : stats?.T || "?",
    w: isRiddenMonster ? `${tw.w}` : stats?.W || "?",
    ld: unitLdLabel(char),
    as: char.armourSave ?? null,
    mr: char.magicResistance ? parseInt(char.magicResistance) : null,
    ward: wardWithBlessing(army, char),
    id: char.id,
    blessing: blessingOf(army, char),
    regen: char.regen ?? null,
    weapons: weapons.length > 0 ? weapons : [HAND_WEAPON],
    mountWeapons: matchMountWeapons(char, matched),
    mountA: mountFights ? mount.a : null,
    mountS: mountFights ? mount.s : null,
    mountI: mountFights ? mount.i : null,
    mountWS: mountFights ? mount.ws : null,
    mountName: mountFights ? mount.name : null,
    crew: isRiddenMonster && mount.crew ? mountCrewProfiles(mount) : [],
    impactHits: isRiddenMonster ? (mount.impactHits ?? null) : null,
    tags: buildRiderTags(char, grantedRules),
    combatRules: extractCombatRules(char),
    itemNames,
    singleUseItems,
    spells: combatSpellsOf(char),
    castingExtras: castingExtrasOf(char, "choose-fight"),
    // a joined character flees with its unit
    casualties: casualtiesOf(char, { unitFleeing: hostFleeing }),
  };
}

/**
 * What every combat card has, whatever the unit: identity, defences,
 * items and banners (its joined characters' banners too), item bonuses,
 * joined characters and Unit Strength.
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} joined
 */
function cardBasics(unit, joined, army) {
  const mr = unit.magicResistance ? parseInt(unit.magicResistance) : 0;
  const { apMod, conditionalStrengthMods, grantedRules } = detectItemBonuses([
    unit,
    ...joined,
  ]);
  const items = buildFilteredItems(unit);
  const joinedBanners = joinedCharacterBanners(joined);
  const formation = formationOf(unit, joined);
  const ld = unitLdLabel(unit);
  // casualties so far: models and Unit Strength now (a single model's
  // losses are Wounds, which don't change it)
  const casualties = casualtiesOf(unit);
  const lost = casualties.kind === "models" ? casualties.lost : 0;
  const perModel = unit.strength ? (unit.unitStrength ?? 0) / unit.strength : 0;
  const unitStrengthNow = (unit.unitStrength ?? 0) - lost * perModel;
  return {
    grantedRules, // rules items give the whole unit (Poisoned Attacks)
    card: {
      unitId: unit.id,
      casualties,
      unitName: unit.name,
      customName: unit.customName,
      points: unit.points,
      strength: (unit.strength ?? 1) - lost,
      ld,
      ldWithRanks: warbandLd(unit, ld, formation),
      combatResult: staticCombatResult(unit, joined, unitStrengthNow),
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
      combatRules: extractCombatRules(unit),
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
    riderI: "?",
    riderWS: "?",
    riderS: "?",
    riderA: "?",
    t: "?",
    w: "?",
    iNum: 0,
    riderWeapons: [HAND_WEAPON],
    mountWeapons: [],
    mountA: null,
    mountS: null,
    mountI: null,
    mountWS: null,
    mountName: null,
    stomp: unit.stomp ?? null,
    impactHits: unit.impactHits ?? null,
    riderTags: buildRiderTags(unit, grantedRules),
    crew: [],
  };
}

/**
 * A unit's combat card: its own models (rider), mount, crew and champions,
 * with Toughness/Wounds as the mount or crew makes them.
 * @param {import("../types").Unit} unit
 * @param {import("../types").UnitProfile} stats
 * @param {ReturnType<typeof cardBasics>} basics
 * @returns {import("../types").CombatCard}
 */
function unitCard(unit, stats, { card, grantedRules }) {
  const mount = unit.mount ?? null;
  const isRiddenMonster = isBigMount(mount);
  // a mount line inside the unit's profiles (Knights Errant, Pegasus
  // Knights); not for crewed units, whose beasts are crew
  const embedded =
    !isRiddenMonster && !stats.crewed ? findEmbeddedMount(unit) : null;
  const hasEmbeddedMount = embedded?.statLine.A && embedded.statLine.A !== "-";
  // units with detachments (Beast Pack) list their animals there instead
  const champions =
    unit.category !== "characters" && !unit.detachments?.length
      ? findChampions(unit)
      : [];
  const crew = findCrewProfiles(unit);
  const { riderWeapons, mountWeapons } = riderAndMountWeapons(
    unit,
    stats,
    crew,
    hasEmbeddedMount ? embedded : null,
  );
  const rider = {
    i: stats.I || "?",
    ws: stats.WS || "?",
    s: stats.S || "?",
    weapons: riderWeapons,
  };
  const mountStats = mountProfile(
    stats,
    mount,
    isRiddenMonster,
    embedded,
    hasEmbeddedMount,
  );
  const tw = mountedTW(parseInt(stats.T) || 0, parseInt(stats.W) || 0, mount);
  // a war machine (not a chariot) has the crew's Toughness
  const crewToughness =
    stats.crewed &&
    stats.A === "-" &&
    !stats.troopType?.some((t) => t.endsWith("Ch"));

  return {
    ...card,
    mount: isRiddenMonster || mount?.a ? mount.name : null,
    riderI: rider.i,
    riderWS: rider.ws,
    riderS: rider.s,
    riderA: stats.A ? `${stats.A}${extraAttackBonus(unit) ?? ""}` : "?",
    t: isRiddenMonster
      ? `${tw.t}`
      : crewToughness
        ? crew[0]?.T || "?"
        : stats.T || "?",
    w: isRiddenMonster ? `${tw.w}` : stats.W || "?",
    iNum: Math.max(parseInt(rider.i) || 0, parseInt(String(mountStats.i)) || 0),
    riderWeapons,
    mountWeapons,
    mountA: mountStats.a,
    mountS: mountStats.s,
    mountI: mountStats.i,
    mountWS: mountStats.ws,
    mountName: mountStats.name,
    mountArmourBane: mountStats.armourBane,
    stomp: mount?.stomp || mountStats.stomp || (unit.stomp ?? null),
    impactHits:
      mount?.impactHits ||
      embedded?.mountData?.impactHits ||
      (unit.impactHits ?? null),
    // rules items give the whole unit, including a joined character's
    // (Amulet of the Serpent: "the bearer and any unit they join")
    riderTags: buildRiderTags(unit, grantedRules),
    // a war machine's crew: -1 Attack for each Wound they've lost
    crew: unitCrewProfiles(stats, crew, mount, isRiddenMonster).map((c) =>
      card.casualties?.crew?.lost && /^\d+$/.test(String(c.a))
        ? {
            ...c,
            a: String(Math.max(0, Number(c.a) - card.casualties.crew.lost)),
          }
        : c,
    ),
    champions: championProfiles(unit, champions, rider),
    riderName: champions.length > 0 ? stats.Name : null,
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
      stats
        ? unitCard(unit, stats, basics)
        : unitWithoutStatsCard(unit, basics),
    );
  }

  // (Identical units once shared a card; each now records its own losses)
  const names = (list) =>
    list
      .map((x) => x.name)
      .sort()
      .join(",");
  return mergeDuplicates(entries, (e) =>
    [
      // every unit tracks its own casualties: never merged
      e.unitId,
      e.unitName,
      e.riderI,
      e.riderA,
      e.t,
      e.w,
      e.as,
      names(e.riderWeapons),
      names(e.mountWeapons),
      [...e.itemNames, ...e.singleUseItems.map((i) => i.name)].sort().join(","),
    ].join("||"),
  ).sort((a, b) => b.iNum - a.iNum);
}

/**
 * @param {import("../types").Army} army
 * @returns {import("../types").DefensiveRow[]}
 */
export function buildDefensiveStatsEntries(army) {
  if (army.units.length === 0) return [];

  const { isJoined, joinedTo } = joinedCharacters(army);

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
    let ld = "?";
    if (u.stats) {
      for (const profile of u.stats) {
        if (profile.Ld && profile.Ld !== "-") {
          ld = profile.Ld;
          break;
        }
      }
    }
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
      mount: isRiddenMonster ? mount.name : null,
    };
  }

  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;
    const stats = extractStats(u);
    const joined = joinedTo(u.id);
    // as on the combat cards: casualties, and Warband's Ld with ranks
    const formation = formationOf(u, joined);
    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: (u.strength ?? 1) - (formation?.lost ?? 0),
      ...stats,
      ldWithRanks: warbandLd(u, stats.ld, formation),
      ranked: Boolean(formation),
      ldNum: parseInt(stats.ld) || 0,
      casualties: casualtiesOf(u),
      chars: joined.map((c) => ({
        id: c.id,
        name: c.name,
        ...extractStats(c),
        // a joined character flees with its unit
        casualties: casualtiesOf(c, {
          unitFleeing: Boolean(casualtiesOf(u).fleeing),
        }),
      })),
    });
  }
  // every unit records its own losses: never merged
  return mergeDuplicates(entries, (e) => e.id).sort(
    (a, b) => b.ldNum - a.ldNum,
  );
}
