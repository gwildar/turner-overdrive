import {
  joinedCharacters,
  hasRuleWith,
  rulesOf,
} from "../../core/rules/characters.js";
import { hasRule, normaliseRuleName } from "../../utils/rules.js";
import { isBigMount, mountedTW, mountKind } from "../../parsers/mounts.js";
import { companionsOf } from "../../parsers/unit-strength.js";
import {
  HAND_WEAPON,
  findMagicWeapon,
  isWeaponMagical,
  withRuleFlags,
} from "../../parsers/fighter-weapons.js";
import { MAGIC_TAGS } from "../../parsers/profiles.js";
import { combatKitOf } from "../../parsers/combat-kit.js";

import { formationOf } from "../../core/rules/formation.js";
import { unitLdLabel, warbandLd } from "../../core/rules/leadership.js";
import { casualtiesOf } from "../../core/rules/casualties.js";
import { regenNow } from "../../core/rules/animus.js";
import {
  combatSpellsOf,
  castingExtrasOf,
} from "../../magic/rules/combat-spells.js";
import { blessingOf, wardWithBlessing } from "./blessing.js";
import { raise } from "../../core/rules/changes.js";
import { betterSave, withChanges } from "./spell-mods.js";
import { ownChanges } from "../../core/rules/table-rolls.js";
import { clampSave } from "../../parsers/defences.js";
import { effectsInPlay } from "../../core/rules/effects.js";
import { findRule } from "../../data/special-rules.js";
import {
  formationNow,
  formationsOf,
  characterFormation,
} from "../../core/rules/formations.js";
import {
  mainProfile,
  isCharacter,
  troopTypeOf,
} from "../../utils/unit-profile.js";
import { troopTypeEntry } from "../../data/troop-types.js";

/**
 * What a unit carries into combat, worked out when the army was read (or
 * now, for a unit that wasn't given one)
 * @param {import("../../types").Unit} unit
 * @returns {import("../../types").CombatKit}
 */
const kitOf = (unit) => unit.combatKit ?? combatKitOf(unit);

/**
 * Whether the rider's attacks are magical: a magic combat weapon, or a rule
 * that makes them so (Magical Attacks, which items grant; The Grail Vow)
 * @param {import("../../types").Unit} unit
 */
function hasRiderMagicalAttacks(unit) {
  const weapon = (unit.magicItems || []).some(
    (item) =>
      !item.championOnly &&
      item.type === "weapon" &&
      item.phases?.includes("combat"),
  );
  return weapon || hasRuleWith(unit, "magicalAttacks");
}

/**
 * @param {import("../../types").Unit[]} units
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
 * @param {import("../../types").Unit} unit
 * @param {Set<string> | null} [externalGrantedRules]
 * @returns {import("../../types").WeaponTags}
 */
function buildRiderTags(unit, externalGrantedRules = null) {
  /** @type {string[]} */
  const markers = [];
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
  if (armourBane > 0) markers.push(`AB(${armourBane})`);
  for (const sm of unconditionalStrengthMods) markers.push(`S${sm}`);
  return { markers, rules };
}

/**
 * A crew's tags: the unit's Poisoned Attacks (a Cauldron's Witch Elves),
 * whatever magic weapon the character riding it carries
 * @param {import("../../types").Unit} unit
 * @param {Set<string> | null} [externalGrantedRules]
 * @returns {import("../../types").WeaponTags}
 */
function buildCrewTags(unit, externalGrantedRules = null) {
  const poisoned =
    (unit.poisonedAttacks ?? false) ||
    (externalGrantedRules?.has("poisoned attacks") ?? false);
  return { markers: [], rules: poisoned ? ["Poisoned Attacks"] : [] };
}

/**
 * @param {import("../../data/types").CombatWeapon | import("../../types").ResolvedWeapon} w
 * @returns {import("../../types").WeaponTags}
 */
export function buildMountWeaponTags(w) {
  return isWeaponMagical(w) ? MAGIC_TAGS : { markers: [], rules: [] };
}

/**
 * @param {import("../../data/types").CombatWeapon | import("../../types").ResolvedWeapon} w
 * @returns {import("../../types").WeaponTags}
 */
export function weaponPoisonTags(w) {
  return { markers: [], rules: w.poisonedAttacks ? ["Poisoned Attacks"] : [] };
}

/**
 * @param {import("../../types").WeaponTags} t1
 * @param {import("../../types").WeaponTags} t2
 * @returns {import("../../types").WeaponTags}
 */
export function mergeTagParts(t1, t2) {
  return {
    markers: [...t1.markers, ...t2.markers],
    rules: [...new Set([...t1.rules, ...t2.rules])],
  };
}

/**
 * A unit's static combat result bonus: Close Order (10+ Unit Strength), a
 * standard, the Battle Standard (when the BSB is with it), and items that add to combat result (its joined characters'
 * too); what it may add in the fight; and whether it has a musician (which counts when the result is a
 * draw). Characters and ridden monsters get no Close Order bonus.
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined - characters with the unit
 * @param {number | undefined} unitStrength - after casualties (Close Order
 *   needs 10+); undefined: its starting Unit Strength
 * @returns {import("../types").StaticCombatResult}
 * @param {import("../../state.js").GameState} game
 */
export function staticCombatResult(unit, joined, unitStrength, game) {
  const bonuses = [];
  let total = 0;
  // in Close Order (a Lance too), not Open Order or Skirmishing
  const closeOrder =
    hasRule(unit, "close order") &&
    !["open-order", "skirmish"].includes(formationNow(unit, game) ?? "");
  if (closeOrder && (unitStrength ?? unit.unitStrength ?? 0) >= 10) {
    bonuses.push("Close Order +1");
    total += 1;
  }
  // the unit's own standard (a BSB's banner counts below instead), while
  // it has it
  /** @param {import("../../types").Unit} m */
  const lost = (m) => game.unitStatuses[m.id]?.standardLost;
  if (unit.hasStandard && !unit.isBSB && !lost(unit)) {
    bonuses.push("Standard +1");
    total += 1;
  }
  // the Battle Standard: +1 more for the unit it's with
  if ([unit, ...joined].some((m) => m.isBSB && !lost(m))) {
    bonuses.push("Battle Standard +1");
    total += 1;
  }
  const massed =
    troopTypeEntry(troopTypeOf(unit))?.massedInfantry ||
    hasRuleWith(unit, "massedInfantry");
  const extras = massed
    ? ["Massed Infantry: +1 if your side has the higher Unit Strength"]
    : [];
  for (const model of [unit, ...joined])
    for (const item of model.magicItems || []) {
      // a magic banner goes with its standard
      if (item.type === "banner" && lost(model)) continue;
      if (item.combatResBonus) {
        bonuses.push(`${item.name} +${item.combatResBonus}`);
        total += item.combatResBonus;
      }
      if (item.combatResNote)
        extras.push(`${item.name}: ${item.combatResNote}`);
    }
  return { total, bonuses, extras, musician: Boolean(unit.hasMusician) };
}

/**
 * A unit's detachments (e.g. the beasts in a Beast Pack), as combat profiles
 * @param {import("../../types").Unit} unit
 * @returns {import("../types").DetachmentProfile[]}
 */
function detachmentProfiles(unit) {
  return (unit.detachments || []).map((d) => {
    const dStats = mainProfile(d);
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
 * The combat profile of a character who has joined a unit: their own
 * stats, weapons, mount and items, shown on the unit's card.
 * @param {import("../../types").Unit} char
 * @param {{ grantedRules: Set<string>, fleeing: boolean, apMod: number }} host - the unit
 *   they joined: the rules its items give everyone, and whether it flees,
 *   and its items' AP
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").JoinedCharacterProfile}
 */
function joinedCharacterProfile(char, host, army, game) {
  const { grantedRules, apMod } = host;
  // their fighters, as on their own card (worked out when the army was read)
  const fighters = char.fighters ?? [];
  const body = char.combatBody ?? null;
  const rider = fighters.find((f) => f.role === "rider");
  const mount = fighters.find((f) => f.role === "mount");
  const mountRidden = isBigMount(char.mount ?? null);
  const { itemNames, bannerNames, bannerLabels, singleUseItems, combatRules } =
    kitOf(char);
  const defence = defenceOf(char, [], army, game);
  const { t, w, as, ward, regen, ld, mr, was } = defence;
  return {
    name: char.name,
    points: char.points,
    i: rider?.i ?? "?",
    ws: rider?.ws ?? "?",
    s: rider?.s ?? "?",
    a: rider?.a ?? "?",
    t,
    w,
    ld,
    as,
    mr: mr ? parseInt(mr) : null,
    ...(was ? { was } : {}),
    ward,
    id: char.id,
    rulesVersion: char.rulesVersion,
    blessing: blessingOf(army, char, game),
    regen,
    weapons: rider?.weapons.length ? rider.weapons : [HAND_WEAPON],
    // their mount, whether ridden (a Griffon) or in their own profile
    // (Ariandir, the Shadow Steed)
    mount: mount ?? null,
    crew: fighters.filter((f) => f.role === "crew"),
    impactHits: mountRidden ? (char.mount?.impactHits ?? null) : null,
    impactS: mountRidden ? (body?.impactS ?? mount?.s ?? null) : null,
    troopHits: body?.troopHits ?? null,
    apMod,
    tags: buildRiderTags(char, grantedRules),
    crewTags: buildCrewTags(char, grantedRules),
    combatRules,
    itemNames,
    // a BSB's banner: on its own Command line, not its unit's
    bannerNames,
    bannerLabels,
    singleUseItems,
    spells: combatSpellsOf(char, game),
    castingExtras: castingExtrasOf(char, "choose-fight"),
    // a joined character flees with its unit
    casualties: casualtiesOf(char, { unitFleeing: host.fleeing }, game),
  };
}

/**
 * The Ward save a joined character's rules give its unit (an Altar of
 * Khaine's 6+)
 * @param {import("../../types").Unit} char
 * @param {import("../../types").Unit} unit
 */
const wardFrom = (char, unit) =>
  rulesOf(char).find(
    ({ joinedUnitWard: w }) =>
      w && (!w.to || rulesOf(unit).some((r) => r.id === w.to)),
  )?.joinedUnitWard?.ward;

/**
 * T and armour save once something has changed them for the game (the Armour
 * of Dust, Blood Armour), with what they were; nothing if nothing has
 * @param {import("../../types").Unit} unit
 * @param {{ t: string, as: string | null }} now
 * @param {import("../../state.js").GameState} game
 * @returns {{ t?: string, as?: string, was?: import("../types").DefencesWere }}
 */
function trackedDefences(unit, now, game) {
  const own = ownChanges(unit, game);
  const sum = (/** @type {"t" | "as"} */ k) =>
    own.reduce((n, change) => n + (change[k] ?? 0), 0);
  // a monster's bonus is to its rider's own Toughness; a chariot has its own
  const mount = unit.mount ?? null;
  const t = ["chariot", "howdah"].includes(mountKind(mount) ?? "")
    ? `${mountedTW(parseInt(raise(mainProfile(unit)?.T ?? "", sum("t"), 10)) || 0, 0, mount).t}`
    : raise(now.t, sum("t"), 10);
  const as =
    now.as && sum("as") && `${clampSave(parseInt(now.as) + sum("as"))}+`;
  const was = {
    ...(sum("t") && t !== now.t ? { t: now.t } : {}),
    ...(as && as !== now.as ? { as: now.as } : {}),
  };
  if (!Object.keys(was).length) return {};
  return { ...("t" in was ? { t } : {}), ...(as ? { as } : {}), was };
}

/**
 * A unit's defences: T and W (a ridden monster's, combined), armour save,
 * ward (with the Blessing), regeneration, Ld, Evasive and its big mount.
 * Magic Resistance is the best (most negative) of anyone in it while they
 * live: a joined Paladin's Lodestones cover the knights he leads.
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined - characters in it
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 */
export function defenceOf(unit, joined, army, game) {
  const stats = mainProfile(unit);
  const mount = unit.mount ?? null;
  const isRiddenMonster = isBigMount(mount);
  const tw = mountedTW(
    parseInt(stats?.T ?? "") || 0,
    parseInt(stats?.W ?? "") || 0,
    mount,
  );
  const alive = joined.filter((c) => !casualtiesOf(c, {}, game).destroyed);
  const mr = Math.min(
    0,
    ...[unit, ...alive].map((u) => parseInt(u.magicResistance ?? "0") || 0),
  );
  const t = isRiddenMonster ? `${tw.t}` : stats?.T || "?";
  const as = withOtherSaves(unit);
  return {
    t,
    w: isRiddenMonster ? `${tw.w}` : stats?.W || "?",
    as,
    ...trackedDefences(unit, { t, as }, game),
    ward: alive.reduce(
      (own, c) => betterSave(own, wardFrom(c, unit)),
      wardWithBlessing(army, unit, game),
    ),
    regen: regenNow(unit, army, game),
    mr: mr !== 0 ? `${mr}` : null,
    ld: unitLdLabel(unit),
    hasEvasive: hasRule(unit, "evasive"),
    mount: isRiddenMonster ? (mount?.name ?? null) : null,
  };
}

/**
 * Its command group: champions by name, standard (and whether it's been
 * lost), musician; not a character's
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} game
 */
function commandOf(unit, game) {
  if (isCharacter(unit)) return null;
  return {
    champions: (unit.fighters ?? [])
      // not the models a list counts (2 Packmasters, 11 Archers)
      .filter((f) => f.role === "champion" && f.count == null)
      .map((f) => f.name ?? "Champion"),
    standard: unit.hasStandard
      ? { lost: Boolean(game.unitStatuses[unit.id]?.standardLost) }
      : null,
    musician: Boolean(unit.hasMusician),
  };
}

/**
 * Its rules, but not one that's only while companions are left, once
 * they're gone (Spectral Hounds after Orion's last Hound)
 * @param {string[]} rules
 * @param {import("../../core/types").Casualties} casualties
 * @param {string | null | undefined} version - the unit's rulesVersion
 */
function rulesInPlay(rules, casualties, version) {
  if (casualties.companions?.left) return rules;
  return rules.filter(
    (name) =>
      !findRule(normaliseRuleName(name), version)?.phases.some(
        (p) => typeof p === "object" && p.whileCompanions,
      ),
  );
}

/**
 * What every combat card has, whatever the unit: identity, defences,
 * items and banners (its joined characters' banners too), item bonuses,
 * joined characters and Unit Strength.
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 */
function cardBasics(unit, joined, army, game) {
  const defence = defenceOf(unit, joined, army, game);
  const { apMod, conditionalStrengthMods, grantedRules } = detectItemBonuses([
    unit,
    ...joined,
  ]);
  const items = kitOf(unit);
  const formation = formationOf(unit, joined, {}, game);
  // casualties so far: models and Unit Strength now (a single model's
  // losses are Wounds, which don't change it)
  const casualties = casualtiesOf(unit, {}, game);
  const lost = casualties.kind === "models" ? casualties.lost : 0;
  const perModel = unit.strength ? (unit.unitStrength ?? 0) / unit.strength : 0;
  const unitStrengthNow =
    casualties.unitStrengthLeft ?? (unit.unitStrength ?? 0) - lost * perModel;
  return {
    grantedRules, // rules items give the whole unit (Poisoned Attacks)
    defence,
    card: {
      unitId: unit.id,
      rulesVersion: unit.rulesVersion,
      // its formation, and the others it may adopt (a character on its own:
      // a Skirmisher, or its mount's)
      formationNow: isCharacter(unit)
        ? characterFormation(unit)
        : formationNow(unit, game),
      formationOptions: formationsOf(unit),
      casualties,
      unitName: unit.name,
      customName: unit.customName,
      points: unit.points,
      strength: (unit.strength ?? 1) - lost,
      ld: defence.ld,
      ldWithRanks: warbandLd(unit, defence.ld, formation),
      combatResult: staticCombatResult(unit, joined, unitStrengthNow, game),
      command: commandOf(unit, game),
      formation,
      as: defence.as,
      mr: defence.mr,
      ward: defence.ward,
      blessing: blessingOf(army, unit, game),
      regen: defence.regen,
      singleUseItems: items.singleUseItems,
      itemNames: items.itemNames,
      bannerNames: items.bannerNames,
      bannerLabels: items.bannerLabels,
      combatRules: rulesInPlay(
        items.combatRules,
        casualties,
        unit.rulesVersion,
      ),
      spells: combatSpellsOf(unit, game),
      castingExtras: castingExtrasOf(unit, "choose-fight"),
      apMod,
      conditionalStrengthMods,
      assignedCharProfiles: joined.map((c) =>
        joinedCharacterProfile(
          c,
          { grantedRules, fleeing: casualties.fleeing, apMod },
          army,
          game,
        ),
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
 * @param {import("../../types").Unit} unit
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
 * @param {import("../../types").Unit} unit
 * @param {ReturnType<typeof cardBasics>} basics
 * @returns {import("../types").CombatCard}
 */
function unitCard(unit, basics) {
  const { card, grantedRules, defence } = basics;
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
    // what something has changed for the game (its body is as it started)
    ...(defence.was?.t ? { t: defence.t } : {}),
    ...(defence.was ? { was: defence.was } : {}),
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
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").CombatCard[]}
 */
export function buildCombatEntries(army, game) {
  if (army.units.length === 0) return [];
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);

  const effects = effectsInPlay(army, game);
  const entries = [];
  for (const unit of army.units) {
    if (isCharacter(unit) && isJoined(unit.id)) continue;
    const joined = joinedTo(unit.id);
    const basics = cardBasics(unit, joined, army, game);
    const card = mainProfile(unit)
      ? unitCard(unit, basics)
      : unitWithoutStatsCard(unit, basics);
    entries.push(withChanges(card, { host: unit, joined }, effects, game));
  }

  // every unit records its own losses, so each has its own card
  return entries.sort((a, b) => b.iNum - a.iNum);
}

/**
 * The unit's armour save, with those only some of its models have: "6+
 * (4: 5+)" (Motley Crew: the majority's counts)
 * @param {import("../../types").Unit} unit
 */
function withOtherSaves(unit) {
  if (!unit.otherSaves?.length) return unit.armourSave ?? null;
  const others = unit.otherSaves
    .map((o) => `${o.models}: ${o.save ?? "none"}`)
    .join(", ");
  return `${unit.armourSave ?? "none"} (${others})`;
}
