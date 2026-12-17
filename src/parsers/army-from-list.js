/**
 * An army list (ListArmy: what a list says, whichever builder made it) to
 * the Army every screen reads, with the rules data applied: stats, weapons,
 * rules, items, mount, saves, lores.
 */

import { formatSlug } from "../utils/format.js";
import { hasRule, hasWeaponRule, normaliseRuleName } from "../utils/rules.js";
import { itemTypeEntry } from "../data/item-types.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { RANGED_WEAPONS, COMBAT_WEAPONS, getWeapon } from "../data/weapons.js";
import { ARMOUR } from "../data/equipment.js";
import { LORES, LORE_NAME_TO_KEY } from "../data/spells.js";
import {
  resolveWeapons,
  resolveShootingWeapons,
  resolveMagicShootingWeapons,
  computePoisonedAttacks,
} from "./weapons.js";
import {
  resolveMagicItems,
  resolveSpecialRules,
  getRuleset,
  CORE_RULESET,
  resolveStats,
  itemKey,
} from "./resolve.js";
import {
  resolveMount,
  computeStomp,
  computeImpactHits,
  mountKind,
  findMount,
} from "./mounts.js";
import { deriveSpellSelectionMode, spellLimitOf } from "./spell-limits.js";
import {
  computeArmourSave,
  computeWard,
  computeRegen,
  computeMR,
  armourBaseOf,
  clampSave,
} from "./defences.js";
import { computeUnitStrength } from "./unit-strength.js";
import {
  ARMY_COMPOSITIONS,
  ARMY_PHASE_CONFIG,
} from "../data/army-compositions.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { findRule } from "../data/special-rules.js";
import { currentGame } from "../state.js";
import { fightersOf } from "./profiles.js";
import { combatKitOf } from "./combat-kit.js";
import { applyRunes } from "./runes.js";
import { displayUnitName } from "../utils/unit-name.js";
import {
  withoutArmyTag,
  withoutFootnote,
  withoutBrackets,
} from "../utils/kit.js";
import { isWarMachine } from "../utils/unit-profile.js";

// by the item resolver's key: "Spear of Kurnous" is "The Spear of Kurnous"
const MAGIC_ITEM_NAMES = new Set(MAGIC_ITEMS.map((i) => itemKey(i.name)));

/**
 * The Level of Wizardry a name or rules text gives ("Level 2 Wizard",
 * "Level 3 (or 4) Wizard": the first, "Wizard Level 4"), or null
 * @param {string} text
 * @returns {number | null}
 */
export function wizardLevelIn(text) {
  const m = /level\s*(\d)\b[^,]*wizard|wizard level\s*(\d)/i.exec(text ?? "");
  return m ? Number(m[1] ?? m[2]) : null;
}

/**
 * Some lists put a unit's kit among its special rules ("Shields",
 * "Shortbows", "Asrai longbow"), or a Wizard's level and lore: a name that
 * isn't a known rule but is one of those isn't a rule
 * @param {string} name
 */
export function isNotARule(name) {
  const key = normaliseRuleName(name ?? "").toLowerCase();
  if (!key) return false;
  // a Wizard's level and lore come through as options, not rules
  if (/^(level \d+( \(or \d+\))? )?wizard( level \d+)?$|^lore of /.test(key))
    return true;
  // army-list notes, not rules ("AP -1", "D3 Warpstone Tokens", "Character
  // Mount", "Selecting Weapon Teams", an "… Misfire Table")
  if (
    /^ap -?\d|^d\d+ |misfire table$|^character mount$|^selecting weapon teams$/.test(
      key,
    )
  )
    return true;
  if (
    /^(shields?|light armour|heavy armour|full plate armour|barding)$/.test(key)
  )
    return true;
  // an Old World Builder option group's name, not a rule ("Ranged weapon",
  // "Chaotic Cult", "Formation", a troop type upgrade)
  if (
    /^(ranged weapon|chaotic cult|formation|heavy infantry|regular infantry)$/.test(
      key,
    )
  )
    return true;
  return Boolean(
    getWeapon(RANGED_WEAPONS, key) || getWeapon(COMBAT_WEAPONS, key),
  );
}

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

/** @param {string | null | undefined} armySlug */
function formatFaction(armySlug) {
  if (!armySlug) return "Unknown Faction";
  return formatSlug(armySlug);
}

/**
 * Whether an item chosen in a list is also a rule of its name: its type
 * says so, or the type is unknown (a Gift of Khaine)
 * @param {string | null | undefined} type
 */
function readAsRule(type) {
  const entry = itemTypeEntry(type);
  return !entry || Boolean(entry.readAsRule);
}

/**
 * The unit's shooting weapons: its kit's, rules' (breath weapons), magic
 * missile weapons', and its mount's crew's (a Scourgerunner's harpoon,
 * shot with the crew's BS)
 * @param {{ equipment: string[], rulesText: string, isWarMachine: boolean, unitName: string, magicItems: any[], mount: any, ruleset: import("./resolve.js").Ruleset }} kit
 */
function shootingWeaponsOf({
  equipment,
  rulesText,
  isWarMachine,
  unitName,
  magicItems,
  mount,
  ruleset,
}) {
  // A war machine's list entry may name only the machine ("Bolt Thrower"),
  // so its name stands in for equipment — but only then: other units'
  // names aren't weapons ("Pistoliers" don't carry a lone Pistol)
  // Rules can grant shooting attacks (breath weapons), but their bracketed
  // qualifiers name units: "Poisoned Attacks (Doomfire Warlocks and Master
  // only)" doesn't arm anyone with Doomfire
  // A rule arms the unit only when the rule is the weapon ("Fiery
  // Breath"): a rule that merely mentions one ("Mercenary Handgun Drill")
  // doesn't
  const rulesForWeapons = withoutBrackets(rulesText)
    .split(",")
    .map((r) => r.trim())
    .filter((r) => r && getWeapon(ruleset.rangedWeapons, r.toLowerCase()));
  const kitShooting = resolveShootingWeapons(
    [...equipment, ...rulesForWeapons],
    ruleset,
  );
  const weapons =
    kitShooting.length > 0 || !isWarMachine
      ? kitShooting
      : resolveShootingWeapons([unitName], ruleset);
  // Magic bows and other magic missile weapons (e.g. Hunter's Scorn)
  for (const w of resolveMagicShootingWeapons(magicItems, ruleset))
    if (!weapons.some((sw) => sw.name === w.name)) weapons.push(w);
  for (const crew of mount?.crew ?? [])
    for (const sw of resolveShootingWeapons(crew.equipment || [], ruleset)) {
      if (weapons.some((w) => w.name === sw.name)) continue;
      sw.crewBS = crew.bs && crew.bs !== "-" ? crew.bs : null;
      sw.crewName = crew.name;
      weapons.push(sw);
    }
  // a mount's rule that is a shooting attack (a Mortis Engine's Wailing
  // Dirge); not its breath weapon, which comes from mount.breath
  const mountRules = (mount?.rules ?? [])
    .map((/** @type {string} */ r) => withoutBrackets(r))
    .filter(
      (/** @type {string} */ r) =>
        r.toLowerCase() !== mount.breath?.toLowerCase() &&
        getWeapon(ruleset.rangedWeapons, r.toLowerCase()),
    );
  for (const sw of resolveShootingWeapons(mountRules, ruleset)) {
    if (weapons.some((w) => w.name === sw.name)) continue;
    if (hasWeaponRule(sw, "breath weapon")) continue;
    sw.crewName = mount.name;
    weapons.push(sw);
  }
  return weapons;
}

/** @param {unknown} n - a rule's name, as names are compared */
const ruleBase = (n) => normaliseRuleName(String(n ?? "")).toLowerCase();

/**
 * The core rules a rules version's unit doesn't have (a v1.5.2.2
 * Bloodwrack Medusa has no Frenzy), by ruleBase
 * @param {import("../types").ListUnit} unit
 * @param {string[]} versionRules - the version's unit's rules
 * @returns {Set<string>}
 */
function droppedByVersion(unit, versionRules) {
  const coreRules = resolveStats(unit.id, unit.name, CORE_RULESET)?.[0]?.rules;
  if (!coreRules) return new Set();
  const kept = new Set(versionRules.map(ruleBase));
  return new Set(coreRules.map(ruleBase).filter((r) => !kept.has(r)));
}

/**
 * The unit's special rules: its list's text, then what the rules version,
 * its gifts, its items and its rules add, less what items take away
 * @param {{ unit: import("../types").ListUnit, rulesText: string, stats: any[], magicItems: any[], ruleset: import("./resolve.js").Ruleset }} args
 */
function specialRulesOf({ unit, rulesText, stats, magicItems, ruleset }) {
  let rules = resolveSpecialRules(rulesText, ruleset).filter(
    (r) => r.id || !isNotARule(r.displayName),
  );
  /**
   * @param {import("../types").ResolvedRule} a
   * @param {import("../types").ResolvedRule} b
   */
  const sameName = (a, b) =>
    a.displayName?.toLowerCase() === b.displayName?.toLowerCase();
  /**
   * a named rule, unless the unit has it (by id or name)
   * @param {string} name
   */
  const addNamed = (name, { needName = false } = {}) => {
    for (const r of resolveSpecialRules(name, ruleset))
      if (
        r.id &&
        !rules.some(
          (sr) =>
            sr.id === r.id ||
            ((!needName || sr.displayName) && sameName(sr, r)),
        )
      )
        rules.push(r);
  };
  /**
   * rules something grants, unless the unit has one with that id
   * @param {string[]} [names]
   */
  const grant = (names = []) => {
    for (const name of names)
      if (!rules.some((r) => r.id === name))
        rules.push(...resolveSpecialRules(name, ruleset));
  };

  // The rules version's own unit: rules its draft adds (a Renegade War
  // Hydra's "If One Head is Severed"), and drops those it takes away (the
  // list's text was written for the core rules: a v1.5.2.2 Bloodwrack
  // Medusa has no Frenzy)
  const versionRules =
    Object.keys(ruleset.units).length > 0 ? stats[0]?.rules : null;
  if (versionRules && ruleset !== CORE_RULESET) {
    const dropped = droppedByVersion(unit, versionRules);
    if (dropped.size)
      rules = rules.filter((r) => !dropped.has(ruleBase(r.displayName)));
  }
  for (const name of versionRules ?? []) addNamed(name, { needName: true });

  // Gifts and the like chosen as items are rules (Rune of Khaine)
  for (const item of unit.items)
    if (!item.holder && readAsRule(item.type)) addNamed(item.name);

  // Rules items grant (Alter Kindred aspects) or say their holder gains
  // (Antlers of the Great Hunt: Move Through Cover), then rules that grant
  // rules (The Exile's Vow: Stubborn and Veteran)
  for (const item of magicItems) grant(item.grantsRules);
  for (const item of magicItems) grant(item.gainsRules);
  for (const rule of [...rules]) grant(rule.grantsRules);

  // Rules items take away (Da Thinkin' Orc's 'At: no Impetuous), and
  // rules another of its rules replaces (The Exile's Vow: the Knight's Vow)
  const removed = new Set([
    ...magicItems.flatMap((item) => item.removesRules || []),
    ...rules.flatMap((r) => findRule(r.id ?? "")?.joinRules?.replaces ?? []),
  ]);
  return removed.size ? rules.filter((r) => !removed.has(r.id)) : rules;
}

/**
 * Whether a ridden monster's natural save is the rider's save, making the
 * rider's mundane armour wasted points (an import warning). Only when the
 * rider's own armour would be no better, to avoid false positives (heavy
 * armour and a shield, 4+, on a 4+ mount)
 * @param {string | null} armourSave
 * @param {any} mount
 * @param {string[]} armour
 * @param {string[]} equipment
 */
function armourSaveIsMounts(armourSave, mount, armour, equipment) {
  // no save of its own (null or absent): the rider's save is their own
  if (mount?.as == null || !armourSave) return false;
  const mountSave = clampSave(mount.as);
  if (
    parseInt(armourSave) !== mountSave ||
    !(
      armour.length > 0 ||
      equipment.some((e) => e.toLowerCase().includes("armour"))
    )
  )
    return false;
  const riderBase = armourBaseOf(
    armour.map((s) => s.toLowerCase()),
    { gromril: false },
  );
  if (riderBase == null) return true;
  const hasShield = [...equipment, ...armour].some((e) =>
    e.toLowerCase().includes("shield"),
  );
  // equal counts: the mundane armour is wasted
  return riderBase - (hasShield ? 1 : 0) >= mountSave;
}

/**
 * The unit's command group: General, BSB, standard, musician, champion
 * @param {string[]} command - its members' names
 */
function commandFlagsOf(command) {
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
 * Give a "Rule (X)" its unit's value, in place
 * @param {import("../types").ResolvedRule[]} rules
 * @param {string} name
 * @param {string | null} value
 */
function withValue(rules, name, value) {
  if (!value) return;
  rules.forEach((r, i) => {
    const m = r.displayName?.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (m && m[1] === name && m[2] !== String(value))
      rules[i] = { ...r, displayName: `${name} (${value})` };
  });
}

/**
 * The unit's lores: a rule's that names them (Cursed Coven, Vortex of
 * Souls), else its list's;
 * a bound-spell engine's (Engine of the Gods, Solar Engine); each as the
 * chosen rules version names it ("naggaroth" → "naggaroth-renegade")
 * @param {import("../types").ListUnit} unit
 * @param {any[]} specialRules
 * @param {string} kitText - equipment and rules text
 * @param {Record<string, string>} loreRemaps
 */
function loresOf(unit, specialRules, kitText, loreRemaps) {
  const ruleLores = specialRules
    .map(
      (r) => (r.spells ?? findRule(r.id ?? r.displayName ?? "")?.spells)?.lores,
    )
    .find(Boolean);
  const lores = ruleLores ? [...ruleLores] : [...unit.lores];
  const text = kitText.toLowerCase();
  for (const [name, lore] of [
    ["engine of the gods", "engine-of-the-gods"],
    ["solar engine", "solar-engine"],
  ])
    if (text.includes(name) && !lores.includes(lore)) lores.push(lore);
  return lores.map((l) => loreRemaps[l] || l);
}

/**
 * Lores its special rules name (a faction lore), remapped as above
 * (LORE_NAME_TO_KEY may give draft lore keys whatever the version)
 * @param {string} rulesText
 * @param {Record<string, string>} loreRemaps
 */
function factionLoresOf(rulesText, loreRemaps) {
  /** @type {string[]} */
  const found = [];
  for (const rule of rulesText ? rulesText.split(",") : []) {
    const key =
      LORE_NAME_TO_KEY[withoutFootnote(withoutArmyTag(rule)).toLowerCase()];
    if (key && !found.includes(key)) found.push(key);
  }
  return found.map((l) => loreRemaps[l] || l);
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
    if (unit.name && !sharesAWord(name, unit.name))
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
 * A detachment (the beasts in a Wood Elf Beast Pack)
 * @param {import("../types").ListDetachment} det
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function parseDetachment(det, ruleset) {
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
 * @param {import("../data/types").UnitProfile[]} stats - the unit's profiles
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
      return name && (name.startsWith(owner) || owner.startsWith(name));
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
 * A unit's profile with its runes' changes to their wielder (Rune of Fury:
 * +1 Attacks each, to a maximum of 10): its first line, the model itself
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {[string, number][]} mods
 */
function withRuneStats(stats, mods) {
  if (mods.length === 0 || !stats[0]) return stats;
  const first = /** @type {any} */ ({ ...stats[0] });
  for (const [stat, by] of mods) {
    const n = parseInt(first[stat], 10);
    if (!Number.isNaN(n)) first[stat] = `${Math.min(10, n + by)}`;
  }
  return [first, ...stats.slice(1)];
}

/**
 * A unit's profiles with its items' characteristic changes (Virtue of the
 * Ideal: the bearer's first line; Pledge of Annihilation: every model of the
 * unit, not its mount), to a maximum of 10. Runes are applied separately.
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {import("../types").ResolvedMagicItem[]} items
 */
function withItemStatMods(stats, items) {
  let out = stats;
  for (const item of items) {
    if (item.rune || !item.statMods) continue;
    const mods = Object.entries(item.statMods);
    const wholeUnit = item.type === "pledge";
    out = out.map((line, i) => {
      if (wholeUnit ? line.Ld === "-" : i !== 0) return line;
      const next = /** @type {any} */ ({ ...line });
      for (const [stat, by] of mods) {
        const n = parseInt(next[stat], 10);
        if (!Number.isNaN(n)) next[stat] = `${Math.min(10, n + by)}`;
      }
      return next;
    });
  }
  return out;
}

/**
 * A unit's profiles with its rules' characteristic changes (Celestial
 * Dragon Guard: +1 WS and Ld, to a maximum of 10); not a mount's line
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {import("../types").ResolvedRule[]} rules
 */
function withStatMods(stats, rules) {
  const mods = rules.flatMap((r) =>
    Object.entries(
      findRule(normaliseRuleName(r.displayName ?? ""))?.statMods ?? {},
    ),
  );
  if (mods.length === 0) return stats;
  return stats.map((line) => {
    if (line.Ld === "-") return line;
    const out = /** @type {any} */ ({ ...line });
    for (const [stat, by] of mods) {
      const n = parseInt(out[stat], 10);
      if (!Number.isNaN(n)) out[stat] = `${Math.min(10, n + by)}`;
    }
    return out;
  });
}

/**
 * The Lores of Magic a Wizarding Hat's spell may come from: any full lore,
 * a faction's too (Troll Magic), but not one a special rule grants (Lore of
 * Beasts: signatureOnly) nor a bound lore
 */
const HAT_LORES = Object.keys(LORES).filter(
  (k) => !LORES[k].signatureOnly && !LORES[k].bound,
);

/**
 * A unit's magic items by name: the unit's, those named among its gear
 * (named characters), then its command group's ("Sword of Might
 * (Champion)"). A magic weapon in a unit (not a character) is its
 * champion's: only characters and champions carry them (Battle Builder
 * lists a Marauder Headman's Taskmaster's Scourge as the unit's)
 * @param {import("../types").ListUnit} u
 * @param {string[]} kit - its equipment and armour
 */
function listItemsOf(u, kit) {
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
 * @param {import("./resolve.js").Ruleset} ruleset
 * @param {string} army
 */
function modelKitOf(byModel, ruleset, army) {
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
  return modelKit;
}

/**
 * The unit's magic items, each with how many are carried when more than
 * one ("Obsidian Lodestone*" ×2); a command group's items are the
 * champion's (a standard's is the unit's)
 * @param {ReturnType<typeof listItemsOf>} listed
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function magicItemsOf({ items, magicItemNames, commandItems }, ruleset) {
  const bare = (/** @type {string} */ name) =>
    withoutFootnote(name).toLowerCase();
  const counts = new Map(
    items
      .filter((i) => !i.holder && (i.count ?? 1) > 1)
      .map((i) => [bare(i.name), /** @type {number} */ (i.count)]),
  );
  return resolveMagicItems(magicItemNames, ruleset).map((item) => {
    const count = counts.get(bare(item.name));
    const counted = count ? { ...item, count } : item;
    return commandItems.has(item.name.toLowerCase()) && item.type !== "banner"
      ? { ...counted, championOnly: true }
      : counted;
  });
}

/**
 * A list that names no ranged weapon: the ranged weapons of the unit's own
 * profile, for shooting only (the Waystalker's built-in Asrai longbow). A
 * unit of more than one profile: only their breath weapons (a Dragon
 * Mage's dragon's Dragon Fire); its other ranged weapons are the list's to
 * choose
 * @param {string[]} listedKit
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {import("./resolve.js").Ruleset} ruleset
 * @returns {string[]}
 */
function profileShootingKit(listedKit, stats, ruleset) {
  if (resolveShootingWeapons(listedKit, ruleset).length > 0) return [];
  const shoots = (/** @type {string} */ e) =>
    resolveShootingWeapons([e], ruleset);
  const kit = stats.flatMap((p) => p.equipment ?? []);
  const own =
    stats.length === 1
      ? kit.filter((e) => shoots(e).length > 0)
      : kit.filter((e) =>
          shoots(e).some((w) => hasWeaponRule(w, "breath weapon")),
        );
  return [...new Set(own.map((e) => e.toLowerCase()))];
}

/**
 * The unit's armour save. A monster in its own profile (a Dragon Mage's Sun
 * Dragon) is ridden like a mount: its armour counts if it's better. When
 * the list names armour the app doesn't know (Thorgrim's Armour of
 * Skaldour), the save the unit's data gives; never when it names none
 * @param {object} kit
 * @param {string[]} kit.equipment
 * @param {string[]} kit.armour
 * @param {import("../types").ResolvedMagicItem[]} kit.magicItems
 * @param {any} kit.mount
 * @param {import("../types").ResolvedRule[]} kit.specialRules
 * @param {import("../data/types").UnitProfile[]} kit.stats
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function armourSaveOf(
  { equipment, armour, magicItems, mount, specialRules, stats },
  ruleset,
) {
  const profileMonster = mount
    ? null
    : stats
        .slice(1)
        .map((l) => findMount(l.Name, ruleset))
        .find((m) => m && ["monster", "howdah"].includes(mountKind(m) ?? ""));
  return (
    computeArmourSave(
      { equipment, armour, magicItems },
      mount ?? profileMonster ?? null,
      specialRules,
      stats,
    ) ?? (armour.length > 0 && stats[0]?.as ? `${stats[0].as}+` : null)
  );
}

/**
 * The unit's Stomp Attacks and Impact Hits. stats[0].Stomps and
 * stats[0]["Impact-Hits"] are authoritative for supplement overrides (e.g.
 * war-hydra-renegade has D3+1 stomps vs legacy D3 in the OWB fixture
 * text). The rule's name says the same value (its sheet's title: "Stomp
 * Attacks (D3)", not the list's own text when the profile overrides it)
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {any} mount
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 */
function trampleOf(stats, mount, specialRules, magicItems) {
  const stomp = stats?.[0]?.Stomps ?? computeStomp(mount, specialRules);
  const impactHits =
    stats?.[0]?.["Impact-Hits"] ??
    computeImpactHits(mount, specialRules) ??
    magicItems.find((item) => item.impactHits)?.impactHits ??
    null;
  withValue(specialRules, "Stomp Attacks", stomp);
  withValue(specialRules, "Impact Hits", impactHits);
  return { stomp, impactHits };
}

/**
 * The unit's lores, and whether it casts. Lores drive spell selection
 * only; whether the unit picks spells is spellSelectionMode. A Wizarding
 * Hat makes its wearer a Level 1 Wizard (a real Wizard keeps their own
 * lores and level)
 * @param {import("../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {import("../types").ResolvedRule[]} read.specialRules
 * @param {string} read.kitText - its equipment and rules, as text
 * @param {any} read.spellSelectionMode - set here: wizardingHat, spellLimit
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function castingOf(u, { specialRules, kitText, spellSelectionMode }, ruleset) {
  const lores = loresOf(u, specialRules, kitText, ruleset.loreRemaps);
  const hatWizard = spellSelectionMode.wizardingHat && lores.length === 0;
  if (hatWizard) lores.push(...HAT_LORES);
  else spellSelectionMode.wizardingHat = false;
  const isCaster = lores.length > 0;
  if (isCaster)
    spellSelectionMode.spellLimit = spellLimitOf(
      spellSelectionMode,
      hatWizard ? 1 : u.wizardLevel,
    );
  return { lores, isCaster, hatWizard };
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
      new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?\\b`).test(
        lower,
      ),
    ),
  );
};

/**
 * The weapons and armour the list gives the unit, a piece each ("Thrusting
 * spears"), as the army list sheet shows them: its equipment and armour
 * (its profile's when the list names none), and the options that are kit
 * ("Light armour"); not its magic items
 * @param {import("../types").ListUnit} u
 * @param {import("../data/types").UnitProfile[]} stats
 * @returns {string[]}
 */
function kitOf(u, stats) {
  const pieces = (/** @type {string[]} */ list) =>
    list.flatMap((e) => e.split(",").map((p) => p.trim())).filter(Boolean);
  const equipment =
    u.equipment.length === 0 && stats.length === 1
      ? (stats[0]?.equipment ?? [])
      : u.equipment;
  return [
    ...pieces([...equipment, ...u.armour]),
    ...pieces(u.options).filter(namesKit),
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
 * @param {import("../types").ListUnit} u
 * @param {import("../data/types").UnitProfile[]} stats
 */
function listKitSplit(u, stats) {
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
  return { shared, equipment, byModel };
}

/**
 * A unit's saves, its Poisoned Attacks and its Stomp and Impact Hits
 * @param {Parameters<typeof armourSaveOf>[0]} kit
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function defencesOf(kit, ruleset) {
  const { equipment, armour, magicItems, mount, specialRules, stats } = kit;
  const armourSave = armourSaveOf(kit, ruleset);
  return {
    armourSave,
    armourSaveFromMount: armourSaveIsMounts(
      armourSave,
      mount,
      armour,
      equipment,
    ),
    ward: computeWard(magicItems, specialRules),
    regen: computeRegen(magicItems, specialRules),
    magicResistance: computeMR(magicItems, specialRules, mount),
    poisonedAttacks: computePoisonedAttacks(specialRules, ruleset),
    ...trampleOf(stats, mount, specialRules, magicItems),
  };
}

/**
 * Its magic: whether it casts, at what level, its lores and how it picks
 * its spells
 * @param {import("../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {import("../types").ResolvedRule[]} read.specialRules
 * @param {any[]} read.magicItems
 * @param {string[]} read.equipment
 * @param {string} read.rulesText - its rules and options, as text
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function magicOf(
  u,
  { specialRules, magicItems, equipment, rulesText },
  ruleset,
) {
  const spellSelectionMode = deriveSpellSelectionMode(magicItems, specialRules);
  const { lores, isCaster, hatWizard } = castingOf(
    u,
    {
      specialRules,
      kitText: [...equipment, rulesText].join(", "),
      spellSelectionMode,
    },
    ruleset,
  );
  return {
    isCaster,
    wizardLevel: hatWizard ? 1 : isCaster ? u.wizardLevel : null,
    lores,
    spellSelectionMode,
    activeLore: u.activeLore || null,
    factionLores: factionLoresOf(rulesText, ruleset.loreRemaps),
  };
}

/**
 * Its shooting weapons: the list's kit (each model's too), and those its
 * profile gives it
 * @param {import("../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {string[]} read.equipment
 * @param {Record<string, string[]>} read.byModel - kit the list gives one model
 * @param {import("../data/types").UnitProfile[]} read.stats
 * @param {string} read.rulesText
 * @param {any[]} read.magicItems
 * @param {import("../types").Mount | null} read.mount
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function unitShootingOf(u, read, ruleset) {
  const listedKit = [...read.equipment, ...Object.values(read.byModel).flat()];
  return shootingWeaponsOf({
    equipment: [
      ...listedKit,
      ...profileShootingKit(listedKit, read.stats, ruleset),
    ],
    rulesText: read.rulesText,
    isWarMachine: isWarMachine({ stats: read.stats }),
    unitName: u.name || "",
    magicItems: read.magicItems,
    mount: read.mount,
    ruleset,
  });
}

/**
 * Who the unit is: its id, army, name, size and points
 * @param {import("../types").ListUnit} u
 * @param {import("../data/types").UnitProfile[]} stats
 * @param {string} army - the list's: a weapon can differ by army (Slashing
 *   Talons)
 */
const identityOf = (u, stats, army) => ({
  id: u.id,
  army,
  name: displayNameOf(u, stats),
  // a name the player gave the unit, shown as written (not pluralised)
  customName: Boolean(u.customName),
  category: u.category,
  strength: u.strength,
  points: u.points,
});

/**
 * A unit of an army list, with the rules data applied
 * @param {import("../types").ListUnit} u
 * @param {import("./resolve.js").Ruleset} [ruleset] - the army's rules data
 * @returns {import("../types").Unit}
 */
function unitFromList(u, ruleset = CORE_RULESET, army = "") {
  const id = u.id;
  // Stats from units.js (source of truth)
  const stats = resolveStats(id, u.name, ruleset);
  const { shared, equipment, byModel } = listKitSplit(u, stats);
  const armour = [...u.armour];
  const rulesText = [...u.rules, u.options.join(", ")]
    .filter(Boolean)
    .join(", ");
  // magic items the list names (not the profile kit a list without any takes)
  const listed = listItemsOf(u, [...shared, ...armour]);

  const weapons = resolveWeapons(equipment, listed.magicItemNames, ruleset, {
    army,
  });
  const modelKit = modelKitOf(byModel, ruleset, army);
  const magicItems = magicItemsOf(listed, ruleset);
  const specialRules = specialRulesOf({
    unit: u,
    rulesText,
    stats,
    magicItems,
    ruleset,
  });
  const mount = u.mount ? resolveMount(u.mount, ruleset) : null;
  const shootingWeapons = unitShootingOf(
    u,
    { equipment, byModel, stats, rulesText, magicItems, mount },
    ruleset,
  );
  // Dwarf runes, inscribed on its weapon (parsers/runes.js)
  const runic = applyRunes({
    items: u.items,
    magicItems,
    weapons,
    shootingWeapons,
  });

  /** @type {Omit<import("../types").Unit, "unitStrength">} */
  const unit = {
    ...identityOf(u, stats, army),
    // weapons the list gives one model, by profile name
    ...(Object.keys(modelKit).length ? { modelKit } : {}),
    stats: withRuneStats(
      withItemStatMods(withStatMods(stats, specialRules), magicItems),
      runic.statMods,
    ),
    weapons: runic.weapons,
    shootingWeapons: runic.shootingWeapons,
    kit: kitOf(u, stats),
    // its champion's runes: its weapon and characteristics
    ...(runic.champion ? { championRunes: runic.champion } : {}),
    magicItems,
    specialRules,
    mount: mount || null,
    ...defencesOf(
      { equipment, armour, magicItems, mount, specialRules, stats },
      ruleset,
    ),
    detachments: u.detachments.map((det) => parseDetachment(det, ruleset)),
    ...commandFlagsOf(u.command),
    ...magicOf(u, { specialRules, magicItems, equipment, rulesText }, ruleset),
  };

  return { ...unit, unitStrength: computeUnitStrength(unit) };
}

/**
 * Whether a composition's rule goes to this unit: one of its unit ids,
 * units with a rule, the General, every unit, units of a troop type (or
 * riding one), or units riding a mount
 * @param {import("../data/types").CompositionRule} bonus
 * @param {import("../types").Unit} unit
 */
function compositionRuleApplies(bonus, unit) {
  if (bonus.all) return true;
  if (bonus.general && unit.isGeneral) return true;
  // its unit key: Battle Builder's is often plural ("gor-herds")
  const key = unit.id.split(".")[0];
  if (
    (bonus.unitIds ?? []).some(
      (id) => key === id || key === `${id}s` || key.replace(/s$/, "") === id,
    )
  )
    return true;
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
 * Work out what a unit's combat card shows that never changes in a game:
 * who fights and with what, its fighting body, what it carries into
 * combat. Done once when the army is read; a unit changed afterwards (only
 * tests do that) needs it again.
 * @param {import("../types").Unit} unit
 */
export function addCombatProfile(unit) {
  const profile = fightersOf(unit);
  if (profile) {
    unit.fighters = profile.fighters;
    unit.combatBody = profile.body;
  }
  unit.combatKit = combatKitOf(unit);
}

/**
 * An army list, with the rules data applied: the Army every screen reads
 * @param {import("../types").ListArmy} list
 * @returns {import("../types").Army}
 * @param {import("../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function armyFromList(list, game = currentGame()) {
  const composition = list.composition || "";
  // Core data, plus the chosen supplement version for Renegade compositions
  const ruleset = getRuleset(composition, game.supplementVersion(composition));
  const units = list.units.map((u) => unitFromList(u, ruleset, list.army));

  // Apply Army of Infamy composition bonuses if applicable
  for (const bonus of ARMY_COMPOSITIONS[composition]?.rules ?? []) {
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
      // e.g. Warriors of Faith: a 5+ Ward save; Hit 'em Fast: Impact Hits
      unit.ward = computeWard(unit.magicItems, unit.specialRules);
      unit.impactHits ??= computeImpactHits(unit.mount, unit.specialRules);
    }
  }

  // who fights and with what, worked out once (after the composition's
  // rules, which can change them)
  units.forEach(addCombatProfile);

  return {
    name: list.name || "Unknown Army",
    armySlug: list.army || "",
    faction: formatFaction(list.army),
    points: list.points || 0,
    composition: composition || null,
    supplementVersion: ruleset.version,
    units,
    skipPhases: ARMY_PHASE_CONFIG[list.army]?.skipPhases ?? [],
  };
}
