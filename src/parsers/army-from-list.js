/**
 * An army list (ListArmy: what a list says, whichever builder made it) to
 * the Army every screen reads, with the rules data applied: stats, weapons,
 * rules, items, mount, saves, lores.
 */

import {
  chosenProfiles,
  withoutProfileOptions,
} from "./list/optional-profiles.js";
import { formatSlug } from "../utils/format.js";
import { hasRule, ruleKey } from "../utils/rules.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { resolveWeapons } from "./weapons.js";
import {
  resolveSpecialRules,
  getRuleset,
  CORE_RULESET,
  findUnitEntry,
  resolveStats,
} from "./resolve.js";
import { resolveMount, mountKind } from "./mounts.js";
import { derive } from "./derive.js";
import { giveAnimator } from "./animator.js";
import {
  countedModelsOf,
  withDetachmentsCounted,
} from "./list/counted-models.js";
import { findAnyRule } from "../data/special-rules.js";
import {
  ARMY_COMPOSITIONS,
  ARMY_PHASE_CONFIG,
} from "../data/army-compositions.js";
import { applyRunes } from "./runes.js";
import { displayUnitName } from "../utils/unit-name.js";
import { isUnit } from "../utils/unit-key.js";
import { withoutArmyTag } from "../utils/kit.js";
import {
  commandFlagsOf,
  withCountedWeapons,
  kitOf,
  listItemsOf,
  listKitSplit,
  modelKitOf,
  parseDetachment,
} from "./list/kit.js";
import {
  magicItemsOf,
  withItemStatMods,
  withMountMods,
  withRuneStats,
} from "./list/items.js";
import { specialRulesOf, withStatMods } from "./list/rules.js";
import { defencesOf } from "./list/saves.js";
import { magicOf, withLores } from "./list/casting.js";
import { unitShootingOf } from "./list/shooting.js";

/**
 * Whether two names share a word, singular or plural ("Grail Knight",
 * "Grail Knights"; not "Bloodletter", "Bloodcrushers Of Khorne")
 * @param {string} a
 * @param {string} b
 */
function sharesAWord(a, b) {
  /** @param {string} s */
  const words = (s) =>
    new Set(
      withoutArmyTag(String(s))
        .toLowerCase()
        .split(/[^a-z\u00C0-\u024F']+/)
        .filter((w) => w.length > 2 && !["of", "the", "and"].includes(w))
        .map((w) =>
          w
            .replace(/(men|man)$/, "m")
            .replace(/ies$/, "y")
            .replace(/s$/, ""),
        ),
    );
  const wa = words(a);
  return [...words(b)].some((w) => wa.has(w));
}

/**
 * A list's unit name in title case with small words lower ("Of" → "of")
 * @param {string} name
 */
function formatUnitName(name) {
  return String(name).replace(/ (Of|The|And) /g, (m) => m.toLowerCase());
}

/** @typedef {import("./derive.js").ReadUnit} ReadUnit */

/** @param {string | null | undefined} armySlug */
function formatFaction(armySlug) {
  if (!armySlug) return "Unknown Faction";
  return formatSlug(armySlug);
}

/**
 * Display name: the player's name for it, else its profile's (singular),
 * else its list name (plural)
 * @param {import("../types").ListUnit} unit
 * @param {any[]} stats
 */
function displayNameOf(unit, stats) {
  let name = unit.customName || "";
  if (!name && stats?.[0]) {
    name = stats[0].Name;
    // the first profile is a rider whose name isn't the unit's: Bloodcrushers
    // of Khorne are Bloodletters on Juggernauts
    // or a unit of counted kinds (a Squig Herd's Herders and Squigs) isn't
    // one of them
    if (unit.name && (!sharesAWord(name, unit.name) || stats[0].sizeFromCounts))
      name = formatUnitName(unit.name);
    // a variant's profile (resolveStats): the list's name says more,
    // "Empire Knights of Morr" (a Knightly Order's) for "Empire Knight"
    else if (
      /** @type {any} */ (stats).variant &&
      unit.name &&
      displayUnitName(formatUnitName(unit.name), 1)
        .toLowerCase()
        .startsWith(`${name.toLowerCase()} of `)
    )
      name = displayUnitName(formatUnitName(unit.name), 1);
  }
  return withoutArmyTag(name || unit.name || "Unit");
}

/**
 * Who the unit is: its id, army, name, size and points
 * @param {import("../types").ListUnit} u
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {string} army - the list's: a weapon can differ by army (Slashing
 *   Talons)
 * @param {number} size - its models, with those its counted options add
 */
const identityOf = (u, stats, army, size) => ({
  id: u.id,
  army,
  name: displayNameOf(u, stats),
  // a name the player gave the unit, shown as written (not pluralised)
  customName: Boolean(u.customName),
  category: u.category,
  // its models, with those its counted options add (countedModelsOf)
  strength: size,
  points: u.points,
});

/**
 * The rules the list names for the unit: its own, its options', and those
 * its counted options take (a cohort's Counter Charge, a point per horse)
 * @param {import("../types").ListUnit} u
 */
const rulesTextOf = (u) =>
  [...u.rules, chosenRulesTextOf(u)].filter(Boolean).join(", ");

/**
 * The rules the list chose for the unit: its options' names (Ambushers,
 * The Grail Vow), the rules they grant, and those its counted options take
 * @param {import("../types").ListUnit} u
 */
const chosenRulesTextOf = (u) =>
  [
    u.options.join(", "),
    ...(u.grantedRules ?? []),
    ...(u.counted ?? []).map((c) => c.name).filter((n) => findAnyRule(n)),
  ]
    .filter(Boolean)
    .join(", ");

/**
 * A list's unit read with its profiles (from units.js, the source of
 * truth): its detachments that are its own models counted (a Warherd's
 * Gors), the models it counts, and its kit split by model (with which the
 * counts see each profile's save)
 * @param {import("../types").ListUnit} fromList
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function readUnit(fromList, ruleset) {
  const { options, equipment, mount: ridden, mountOptions = [] } = fromList;
  const resolved = chosenProfiles(
    resolveStats(fromList.id, fromList.name, ruleset),
    [...options, ...equipment],
  );
  const listed = ridden
    ? resolveMount(ridden, ruleset, [...options, ...mountOptions])
    : null;
  // as its own rules change it (an Imperial Griffon's Two Heads)
  const mount = withMountMods(
    listed,
    resolveSpecialRules((listed?.rules ?? []).join(", "), ruleset),
  );
  const u = withDetachmentsCounted(
    withoutProfileOptions(fromList, resolved, mount?.crew ?? []),
    resolved,
  );
  const counts = countedModelsOf(u, resolved);
  const split = listKitSplit(u, counts.stats);
  return {
    u,
    mount,
    counts: { ...counts, byModel: split.byModel },
    stats: counts.stats,
    ...split,
  };
}

/**
 * Its weapons with the rules its special rules give them (Flaming Arrows:
 * its Warbows have Flaming Attacks), less those its rules take away
 * (Function Over Form: Move or Shoot)
 * @template {{ name: string, rules?: string[] }} W
 * @param {W[]} weapons
 * @param {import("../types").ResolvedRule[]} specialRules
 * @returns {W[]}
 */
function withRuleWeaponRules(weapons, specialRules) {
  const lost = new Set(specialRules.flatMap((r) => r.weaponRulesRemoved ?? []));
  return weapons.map((w) => {
    const gained = specialRules.flatMap((r) => r.weaponRules?.[w.name] ?? []);
    const rules = (w.rules ?? []).filter((r) => !lost.has(r));
    const added = gained.filter((g) => !rules.includes(g));
    return added.length || rules.length !== (w.rules ?? []).length
      ? { ...w, rules: [...rules, ...added] }
      : w;
  });
}

/** The rules version to look rules up in, if any @param {import("./resolve.js").Ruleset} ruleset */
const versionOf = ({ rulesVersion }) => (rulesVersion ? { rulesVersion } : {});

/**
 * A unit of an army list, with the rules data applied; what follows from
 * its rules comes after its composition's (derive)
 * @param {import("../types").ListUnit} fromList
 * @param {import("./resolve.js").Ruleset} [ruleset] - the army's rules data
 * @returns {ReadUnit}
 */
function unitFromList(fromList, ruleset = CORE_RULESET, army = "") {
  const { u, mount, counts, stats, shared, equipment, byModel } = readUnit(
    fromList,
    ruleset,
  );
  const armour = [...u.armour];
  const rulesText = rulesTextOf(u);
  // magic items the list names (not the profile kit a list without any takes)
  const listed = listItemsOf(u, [...shared, ...armour]);

  const weapons = resolveWeapons(equipment, listed.magicItemNames, ruleset, {
    army,
  });
  const modelKit = modelKitOf(byModel, ruleset, army, counts.kit);
  const magicItems = magicItemsOf(listed, ruleset);
  const specialRules = specialRulesOf({
    unit: u,
    chosenText: chosenRulesTextOf(u),
    stats,
    magicItems,
    mounted: Boolean(u.mount),
    ruleset,
  });
  const read = { specialRules, magicItems, equipment, rulesText, stats };
  const shootingWeapons = unitShootingOf(
    u,
    { equipment, byModel, stats, rulesText, magicItems, mount },
    ruleset,
  );
  // Dwarf runes, inscribed on its weapon (parsers/runes.js), and the
  // weapons some of its models carry ("Any model may take…")
  const runic = applyRunes({
    items: u.items,
    magicItems,
    ...withCountedWeapons(
      counts.kitCounts,
      { weapons, shootingWeapons },
      { ruleset, army },
    ),
  });

  // as its rules change them (a Skullcracker's Impact Hits)
  const ruleStats = withStatMods(stats, specialRules, ruleset.rulesVersion);
  return {
    ...identityOf(u, stats, army, counts.size),
    dataKey: findUnitEntry(u.id, u.name, ruleset)?.key ?? null,
    ...versionOf(ruleset),
    // weapons the list gives one model, by profile name
    ...(Object.keys(modelKit).length ? { modelKit } : {}),
    stats: withRuneStats(
      withItemStatMods(ruleStats, magicItems, mount),
      runic.statMods,
    ),
    weapons: withRuleWeaponRules(runic.weapons, specialRules),
    shootingWeapons: withRuleWeaponRules(runic.shootingWeapons, specialRules),
    kit: kitOf(u, stats),
    // its champion's runes: its weapon and characteristics
    ...(runic.champion ? { championRunes: runic.champion } : {}),
    magicItems,
    specialRules,
    mount: withMountMods(mount, magicItems),
    ...defencesOf(
      { ...read, stats: ruleStats, armour, mount, counts, list: u },
      ruleset,
    ),
    detachments: u.detachments.map((det) => parseDetachment(det, ruleset)),
    ...commandFlagsOf(u.command),
    ...magicOf(u, read, ruleset),
  };
}

/**
 * Whether a composition's rule goes to this unit: one of its unit ids,
 * units with a rule, the General, every unit, units of a troop type (or
 * riding one), or units riding a mount
 * @param {import("../data/types").CompositionRule} bonus
 * @param {ReadUnit} unit
 */
function compositionRuleApplies(bonus, unit) {
  if (bonus.all) return true;
  if (bonus.general && unit.isGeneral) return true;
  if ((bonus.unitIds ?? []).some((id) => isUnit(unit, id))) return true;
  if (bonus.withRule && hasRule(unit, bonus.withRule)) return true;
  if (
    bonus.withMount &&
    unit.mount?.name?.toLowerCase().includes(bonus.withMount.toLowerCase())
  )
    return true;
  const shooting = bonus.withShooting;
  if (
    shooting &&
    (unit.shootingWeapons ?? []).some((w) =>
      new RegExp(shooting, "i").test(w.name),
    )
  )
    return true;
  if (bonus.troopTypes) {
    // its troop type's group: cavalry or chariot (Steeds of Darkness)
    const own = unit.stats?.[0]?.troopType ?? [];
    const groups = /** @type {string[]} */ (bonus.troopTypes);
    if (own.some((t) => groups.includes(troopTypeEntry(t)?.group ?? "")))
      return true;
    const kind = mountKind(unit.mount);
    if (bonus.troopTypes.some((t) => t === kind)) return true;
  }
  return false;
}

/**
 * Drops the lore a Wizard chose if it doesn't know it: a list may choose
 * one its data, items or composition don't give
 * @param {ReadUnit} unit
 */
function forgetUnknownLore(unit) {
  if (unit.activeLore && !unit.lores.includes(unit.activeLore))
    unit.activeLore = null;
}

/**
 * Takes away the rules a composition's rule replaces, from each unit it
 * applies to that has it (Hunting Packs: a Wolf Rider Mob that took
 * Close Order loses Open Order and Skirmishers). A rule units may take
 * counts only where the list gave it
 * @param {import("../data/types").CompositionRule[]} bonuses
 * @param {ReadUnit[]} units
 */
function replaceRules(bonuses, units) {
  for (const { replaces, ...bonus } of bonuses) {
    const id = ruleKey(bonus.rule);
    if (!replaces || !id) continue;
    for (const unit of units)
      if (compositionRuleApplies(bonus, unit) && hasRule(unit, id))
        unit.specialRules = unit.specialRules.filter(
          (r) => !(r.id && replaces.includes(r.id)),
        );
  }
}

/**
 * Gives (or takes away) the rules a composition, or the rules version,
 * gives the units each applies to
 * @param {import("../data/types").CompositionRule[]} bonuses
 * @param {ReadUnit[]} units
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function applyCompositionRules(bonuses, units, ruleset) {
  for (const bonus of bonuses) {
    // a rule units may take comes from the list, not from the composition
    if (bonus.optional) continue;
    for (const unit of units) {
      if (!compositionRuleApplies(bonus, unit)) continue;
      // a rule the composition takes away (Solitary Fighters: a Black Orc
      // Boss loses Da Boyz)
      if (bonus.removes) {
        const gone = new Set(bonus.removes);
        unit.specialRules = unit.specialRules.filter(
          (r) => !(r.id && gone.has(r.id)),
        );
        continue;
      }
      // lores its Wizards may also know (Troll Tongue: Troll Magic)
      if (bonus.magic) {
        if (unit.isCaster)
          unit.lores = withLores(unit.lores, bonus.magic, ruleset);
        continue;
      }
      // (a bonus that neither gives nor takes away a rule does nothing)
      const ruleName = bonus.rule;
      if (!ruleName) continue;
      if (unit.specialRules.some((r) => r.displayName === ruleName)) continue;
      // the rule itself, so its ward and the like apply (a name the rules
      // data doesn't know stays a bare name, shown as written)
      const [resolved] = resolveSpecialRules(ruleName, ruleset);
      unit.specialRules.push(
        resolved?.id
          ? resolved
          : { id: null, displayName: ruleName, phases: [] },
      );
    }
  }
}

/**
 * An army list, with the rules data applied: the Army every screen reads
 * @param {import("../types").ListArmy} list
 * @param {Pick<import("../state.js").GameState, "supplementVersion">} game -
 *   which Renegade rules version is chosen for its composition
 * @returns {import("../types").Army}
 */
export function armyFromList(list, game) {
  const composition = list.composition || "";
  // Core data, plus the chosen supplement version for Renegade compositions
  const ruleset = getRuleset(composition, game.supplementVersion(composition));
  const read = list.units.map((u) => unitFromList(u, ruleset, list.army));

  // Apply Army of Infamy composition bonuses if applicable, and the
  // rules version's own (Renegade v1.5: Monstrous Ranks)
  const bonuses = [
    ...(ARMY_COMPOSITIONS[composition]?.rules ?? []),
    ...ruleset.rules,
  ];
  applyCompositionRules(bonuses, read, ruleset);

  replaceRules(bonuses, read);
  giveAnimator(read, list.units, ruleset);

  // after the composition's rules, which can change it
  const units = read.map(derive);
  units.forEach(forgetUnknownLore);

  return {
    name: list.name || "Unknown Army",
    armySlug: list.army || "",
    faction: formatFaction(list.army),
    points: list.points || 0,
    composition: composition || null,
    supplementVersion: ruleset.version,
    ...versionOf(ruleset),
    units,
    skipPhases: ARMY_PHASE_CONFIG[list.army]?.skipPhases ?? [],
  };
}
