/**
 * Converter from OWB (.owb.json) export format to canonical army schema.
 * This is a refactored version of the logic from army.js, adapted to return
 * the enriched canonical schema instead of the intermediate parsed format.
 */

import { formatSlug, hasRule, normaliseRuleName } from "../helpers.js";
import { RANGED_WEAPONS, COMBAT_WEAPONS, getWeapon } from "../data/weapons.js";
import { LORE_NAME_TO_KEY } from "../data/spells.js";
import {
  resolveWeapons,
  resolveShootingWeapons,
  resolveMagicItems,
  resolveSpecialRules,
  resolveMount,
  resolveMagicShootingWeapons,
  getRuleset,
  CORE_RULESET,
  resolveStats,
  deriveSpellSelectionMode,
  computeArmourSave,
  computeWard,
  computeRegen,
  computeMR,
  computePoisonedAttacks,
  computeStomp,
  computeImpactHits,
  computeUnitStrength,
  armourBaseOf,
  clampSave,
} from "./resolve.js";
import {
  ARMY_COMPOSITIONS,
  ARMY_PHASE_CONFIG,
} from "../data/army-compositions.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { getSupplementVersion } from "../state.js";

const MAGIC_ITEM_NAMES = new Set(MAGIC_ITEMS.map((i) => i.name.toLowerCase()));

/** Returns name_en values for all active items in an array (safe if arr is not an array). */
/**
 * A Wizard's Level of Wizardry: from the active "Level N Wizard" option
 * (under "Wizard"), or a fixed level in the rules text ("Level 4 Wizard",
 * "Level 3 (or 4) Wizard": the first); null if neither says
 * @param {any[]} options
 * @param {string} rulesText
 * @returns {number | null}
 */
function levelOfWizardry(options, rulesText) {
  const levelIn = (/** @type {string} */ s) =>
    /level\s*(\d)\b[^,]*wizard|wizard level\s*(\d)/i.exec(s ?? "");
  /** @param {any[]} opts */
  const fromOptions = (opts) => {
    for (const o of opts || []) {
      if (!o?.active) continue;
      const m = levelIn(o.name_en);
      if (m) return Number(m[1] ?? m[2]);
      const nested = fromOptions(o.options);
      if (nested) return nested;
    }
    return null;
  };
  const fromRules = levelIn(rulesText);
  return (
    fromOptions(options) ??
    (fromRules ? Number(fromRules[1] ?? fromRules[2]) : null)
  );
}

function collectActive(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((item) => item.active).map((item) => item.name_en);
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
  const words = (s) =>
    new Set(
      String(s)
        .toLowerCase()
        .replace(/\{[^}]*\}/g, "")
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

/** A list's unit name in title case with small words lower ("Of" → "of") */
function formatUnitName(name) {
  return String(name).replace(/ (Of|The|And) /g, (m) => m.toLowerCase());
}

function formatFaction(armySlug) {
  if (!armySlug) return "Unknown Faction";
  return formatSlug(armySlug);
}

/**
 * Calculate unit points from OWB raw data
 */
function calculateUnitPoints(raw) {
  let pts = (raw.points || 0) * (raw.strength || 1);

  const addActivePoints = (items, recurse = false) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (item.active && item.points) {
        pts += item.perModel ? item.points * (raw.strength || 1) : item.points;
      } else if (item.stackableCount && item.points) {
        pts += item.points * item.stackableCount;
      }
      if (recurse && item.active && Array.isArray(item.options)) {
        addActivePoints(item.options, true);
      }
    }
  };

  addActivePoints(raw.equipment);
  addActivePoints(raw.armor);
  addActivePoints(raw.options, true);
  addActivePoints(raw.mounts);

  // Mount options (e.g. barding)
  if (Array.isArray(raw.mounts)) {
    for (const mount of raw.mounts) {
      if (mount.active) {
        addActivePoints(mount.options);
      }
    }
  }

  if (Array.isArray(raw.command)) {
    for (const cmd of raw.command) {
      if (cmd.active) {
        if (cmd.points) pts += cmd.points;
        if (Array.isArray(cmd.magic?.selected)) {
          for (const item of cmd.magic.selected) {
            pts += item.points || 0;
          }
        }
      }
    }
  }

  if (Array.isArray(raw.items)) {
    for (const slot of raw.items) {
      if (Array.isArray(slot.selected)) {
        for (const item of slot.selected) {
          if (item.perModel && item.perModelPoints != null) {
            pts += item.perModelPoints * (raw.strength || 1);
          } else {
            pts += (item.points || 0) * (item.amount || 1);
          }
        }
      }
    }
  }

  // Detachments (e.g. beasts in a Wood Elf Beast Pack)
  for (const det of raw.detachments || []) {
    pts += (det.points || 0) * (det.strength || 1);
  }

  return pts;
}

/** Item types that are magic items; any other (a Gift of Khaine) is a rule */
const MAGIC_ITEM_TYPES = new Set([
  "weapon",
  "armour",
  "talisman",
  "enchanted-item",
  "banner",
  "standard",
  "virtue",
]);

/** @param {any} raw @returns {any[]} every item chosen in the unit's slots */
const selectedItems = (raw) =>
  Array.isArray(raw.items)
    ? raw.items.flatMap((slot) =>
        Array.isArray(slot.selected) ? slot.selected : [],
      )
    : [];

/**
 * The unit's special rules text: the composition's own if it has one
 * (ok-renegade overrides), then its active options' names (Ambushers,
 * Scouts, The Grail Vow)
 * @param {any} raw
 * @param {string} armyComposition
 * @param {string[]} activeOptions
 */
function rulesTextOf(raw, armyComposition, activeOptions) {
  const compositionRules =
    armyComposition &&
    typeof raw.armyComposition === "object" &&
    raw.armyComposition?.[armyComposition]?.specialRules?.name_en;
  return [
    compositionRules || raw.specialRules?.name_en || "",
    activeOptions.join(", "),
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Magic item names from the item slots, from gear (named characters'
 * equipment) and from the command group (a champion's or standard's)
 * @param {any} raw
 * @param {string[]} gear - equipment and armour
 * @returns {{ names: string[], commandItems: Set<string> }}
 */
function magicItemNamesOf(raw, gear) {
  const names = selectedItems(raw).map((item) => item.name_en);
  for (const part of gear.flatMap((e) => e.split(",").map((s) => s.trim())))
    if (MAGIC_ITEM_NAMES.has(part.toLowerCase())) names.push(part);
  const commandItems = new Set();
  for (const cmd of raw.command ?? []) {
    if (!cmd.active || !Array.isArray(cmd.magic?.selected)) continue;
    for (const mi of cmd.magic.selected) {
      names.push(`${mi.name_en} (${cmd.name_en})`);
      commandItems.add(mi.name_en.toLowerCase());
    }
  }
  return { names, commandItems };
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
  const rulesForWeapons = rulesText.replace(/\([^)]*\)/g, "");
  const kitShooting = resolveShootingWeapons(
    [...equipment, rulesForWeapons],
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
  return weapons;
}

/**
 * The unit's special rules: its list's text, then what the rules version,
 * its gifts, its items and its rules add, less what items take away
 * @param {{ id: string, raw: any, rulesText: string, stats: any[], magicItems: any[], ruleset: import("./resolve.js").Ruleset }} unit
 */
function specialRulesOf({ id, raw, rulesText, stats, magicItems, ruleset }) {
  let rules = resolveSpecialRules(rulesText, ruleset).filter(
    (r) => r.id || !isNotARule(r.displayName),
  );
  const sameName = (a, b) =>
    a.displayName?.toLowerCase() === b.displayName?.toLowerCase();
  /** a named rule, unless the unit has it (by id or name) */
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
  /** rules something grants, unless the unit has one with that id */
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
    const coreRules = resolveStats(id, raw.name_en, CORE_RULESET)?.[0]?.rules;
    if (coreRules) {
      const base = (n) => normaliseRuleName(String(n)).toLowerCase();
      const kept = new Set(versionRules.map(base));
      const dropped = new Set(coreRules.map(base).filter((r) => !kept.has(r)));
      if (dropped.size)
        rules = rules.filter((r) => !dropped.has(base(r.displayName ?? "")));
    }
  }
  for (const name of versionRules ?? []) addNamed(name, { needName: true });

  // Gifts and the like chosen as items are rules (Rune of Khaine)
  for (const item of selectedItems(raw))
    if (!MAGIC_ITEM_TYPES.has(item.type)) addNamed(item.name_en);

  // Rules items grant (Alter Kindred aspects) or say their holder gains
  // (Antlers of the Great Hunt: Move Through Cover), then rules that grant
  // rules (The Exile's Vow: Stubborn and Veteran)
  for (const item of magicItems) grant(item.grantsRules);
  for (const item of magicItems) grant(item.gainsRules);
  for (const rule of [...rules]) grant(rule.grantsRules);

  // Rules items take away (Da Thinkin' Orc's 'At: no Impetuous)
  const removed = new Set(
    magicItems.flatMap((item) => item.removesRules || []),
  );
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
  if (mount?.as === undefined || !armourSave) return false;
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
 * @param {any[]} [command]
 */
function commandFlagsOf(command = []) {
  const active = command
    .filter((cmd) => cmd.active)
    .map((cmd) => cmd.name_en?.toLowerCase() ?? "");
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
 * The unit's lores: a Cursed Coven's or Vortex of Souls', else its list's;
 * a bound-spell engine's (Engine of the Gods, Solar Engine); each as the
 * chosen rules version names it ("naggaroth" → "naggaroth-renegade")
 * @param {any} raw
 * @param {any[]} specialRules
 * @param {string} kitText - equipment and rules text
 * @param {Record<string, string>} loreRemaps
 */
function loresOf(raw, specialRules, kitText, loreRemaps) {
  const has = (id) => specialRules.some((r) => r.id === id);
  const lores = has("vortex of souls")
    ? ["vortex-of-souls"]
    : has("cursed coven")
      ? ["dark-magic", "daemonology"]
      : [...(raw.lores || [])];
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
  const found = [];
  for (const rule of rulesText ? rulesText.split(",") : []) {
    const key =
      LORE_NAME_TO_KEY[
        rule
          .trim()
          .replace(/\s*\{[^}]*\}/g, "")
          .replace(/\*$/, "")
          .trim()
          .toLowerCase()
      ];
    if (key && !found.includes(key)) found.push(key);
  }
  return found.map((l) => loreRemaps[l] || l);
}

/**
 * Display name: the player's name for it, else its profile's (singular),
 * else its list name (plural)
 * @param {any} raw
 * @param {any[]} stats
 */
function displayNameOf(raw, stats) {
  let name = raw.name || "";
  if (!name && stats?.[0]) {
    name = stats[0].Name;
    // the first profile is a rider whose name isn't the unit's: Bloodcrushers
    // of Khorne are Bloodletters on Juggernauts
    if (raw.name_en && !sharesAWord(name, raw.name_en))
      name = formatUnitName(raw.name_en);
  }
  return (name || raw.name_en || "Unit").replace(/\{[^}]*\}/g, "").trim();
}

/**
 * A detachment (the beasts in a Wood Elf Beast Pack)
 * @param {any} det
 * @param {import("./resolve.js").Ruleset} ruleset
 */
function parseDetachment(det, ruleset) {
  return {
    id: det.id,
    name: det.name_en,
    strength: det.strength || 1,
    points: det.points || 0,
    stats: resolveStats(det.id, det.name_en, ruleset),
    weapons: resolveWeapons(collectActive(det.equipment), [], ruleset),
    specialRules: resolveSpecialRules(det.specialRules?.name_en || "", ruleset),
  };
}

/**
 * Parse a single unit from OWB export format to canonical unit
 * @param {any} raw - one unit from the OWB export
 * @param {import("../types").UnitCategory} category
 * @param {string} [armyComposition]
 * @param {import("./resolve.js").Ruleset} [ruleset] - the army's rules data
 * @returns {import("../types").Unit}
 */
function parseCanonicalUnit(
  raw,
  category,
  armyComposition = "",
  ruleset = CORE_RULESET,
) {
  const id = raw.id || "unknown";
  const activeOptions = collectActive(raw.options);
  const listedEquipment = collectActive(raw.equipment);
  const equipment = [...listedEquipment, ...activeOptions];
  const armour = collectActive(raw.armor);
  const rulesText = rulesTextOf(raw, armyComposition, activeOptions);
  const { names: magicItemNames, commandItems } = magicItemNamesOf(raw, [
    ...equipment,
    ...armour,
  ]);

  // Stats from units.js (source of truth)
  const stats = resolveStats(id, raw.name_en, ruleset);
  // A list that names no equipment at all (Battle Builder's Merwyrm): the
  // unit's own kit from its profile (a single-profile unit only: a Squig
  // Herd's kit is split between herders and squigs)
  if (listedEquipment.length === 0 && stats.length === 1 && stats[0]?.equipment)
    equipment.push(...stats[0].equipment);

  const weapons = resolveWeapons(equipment, magicItemNames, ruleset);
  // a command group's items are the champion's (a standard's is the unit's)
  const magicItems = resolveMagicItems(magicItemNames, ruleset).map((item) =>
    commandItems.has(item.name.toLowerCase()) && item.type !== "banner"
      ? { ...item, championOnly: true }
      : item,
  );
  const specialRules = specialRulesOf({
    id,
    raw,
    rulesText,
    stats,
    magicItems,
    ruleset,
  });
  const spellSelectionMode = deriveSpellSelectionMode(magicItems, specialRules);

  const mountName = raw.mounts?.find?.((m) => m.active)?.name_en;
  const mount = resolveMount(
    mountName && mountName !== "On foot" ? mountName : null,
    ruleset,
  );
  const shootingWeapons = shootingWeaponsOf({
    equipment,
    rulesText,
    isWarMachine: (stats[0]?.troopType ?? []).includes("WM"),
    unitName: raw.name_en || "",
    magicItems,
    mount,
    ruleset,
  });

  const armourSave = computeArmourSave(
    equipment,
    armour,
    magicItems,
    mount,
    specialRules,
    stats,
  );
  // stats[0].Stomps / stats[0]["Impact-Hits"] are authoritative for supplement overrides
  // (e.g. war-hydra-renegade has D3+1 stomps vs legacy D3 in the OWB fixture text).
  const stomp = stats?.[0]?.Stomps ?? computeStomp(mount, specialRules);
  const impactHits =
    stats?.[0]?.["Impact-Hits"] ??
    computeImpactHits(mount, specialRules) ??
    magicItems.find((item) => item.impactHits)?.impactHits ??
    null;

  // lores drive spell selection only; whether the unit picks spells is
  // spellSelectionMode
  const lores = loresOf(
    raw,
    specialRules,
    [...equipment, rulesText].join(", "),
    ruleset.loreRemaps,
  );
  const isCaster = lores.length > 0;

  /** @type {Omit<import("../types").Unit, "unitStrength">} */
  const unit = {
    id,
    name: displayNameOf(raw, stats),
    // a name the player gave the unit, shown as written (not pluralised)
    customName: Boolean(raw.name),
    category,
    strength: raw.strength || 1,
    points: calculateUnitPoints(raw),
    stats,
    weapons,
    shootingWeapons,
    magicItems,
    specialRules,
    mount: mount || null,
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
    stomp,
    impactHits,
    detachments: (raw.detachments || []).map((det) =>
      parseDetachment(det, ruleset),
    ),
    ...commandFlagsOf(raw.command),
    isCaster,
    wizardLevel: isCaster ? levelOfWizardry(raw.options, rulesText) : null,
    lores,
    spellSelectionMode,
    activeLore: raw.activeLore || null,
    factionLores: factionLoresOf(rulesText, ruleset.loreRemaps),
  };

  return { ...unit, unitStrength: computeUnitStrength(unit) };
}

/** The list's unit categories, in the order they're read */
const OWB_CATEGORIES = [
  "characters",
  "core",
  "special",
  "rare",
  "mercenaries",
  "allies",
  "lords",
  "heroes",
];

/**
 * Check an Old World Builder list has what the parser relies on: its units
 * in category lists, each a unit with a name. A file that isn't one fails
 * here with a message saying what's wrong, not deep inside the parser.
 * @param {any} json
 */
export function checkOwbList(json) {
  const notOwb = "This doesn't look like an Old World Builder list";
  if (!json || typeof json !== "object" || Array.isArray(json))
    throw new Error(`${notOwb}.`);
  for (const category of OWB_CATEGORIES) {
    const units = json[category];
    if (units === undefined) continue;
    if (!Array.isArray(units))
      throw new Error(`${notOwb}: its "${category}" isn't a list of units.`);
    units.forEach((unit, i) => {
      if (!unit || typeof unit !== "object" || typeof unit.name_en !== "string")
        throw new Error(
          `${notOwb}: unit ${i + 1} in "${category}" has no name.`,
        );
    });
  }
  if (!OWB_CATEGORIES.some((c) => json[c]?.length))
    throw new Error("This army list has no units.");
}

/**
 * Convert OWB export JSON to the app's army format (types.d.ts: Army)
 * @param {any} json - the parsed .owb.json file
 * @returns {import("../types").Army}
 */
export function fromOwb(json) {
  /** @type {import("../types").Unit[]} */
  const units = [];
  /** @type {import("../types").UnitCategory[]} */
  const categories = /** @type {any} */ (OWB_CATEGORIES);

  const composition = json.armyComposition || "";
  // Core data, plus the chosen supplement version for Renegade compositions
  const ruleset = getRuleset(composition, getSupplementVersion(composition));

  // Parse units from each category
  for (const category of categories) {
    const categoryUnits = json[category];
    if (Array.isArray(categoryUnits)) {
      for (const raw of categoryUnits) {
        const unit = parseCanonicalUnit(raw, category, composition, ruleset);
        units.push(unit);
      }
    }
  }

  // Apply Army of Infamy composition bonuses if applicable
  if (composition && ARMY_COMPOSITIONS[composition]) {
    const bonusRules = ARMY_COMPOSITIONS[composition].rules || [];
    for (const bonus of bonusRules) {
      for (const unit of units) {
        const byId = (bonus.unitIds ?? []).some((unitId) =>
          unit.id.startsWith(unitId + "."),
        );
        const byRule = bonus.withRule && hasRule(unit, bonus.withRule);
        if (!byId && !byRule) continue;
        if (unit.specialRules.some((r) => r.displayName === bonus.rule))
          continue;
        // the rule itself, so its ward and the like apply (a name the rules
        // data doesn't know stays a bare name, shown as written)
        const [resolved] = resolveSpecialRules(bonus.rule, ruleset);
        unit.specialRules.push(
          resolved?.id
            ? resolved
            : { id: null, displayName: bonus.rule, phases: [] },
        );
        // e.g. Warriors of Faith: a 5+ Ward save
        unit.ward = computeWard(unit.magicItems, unit.specialRules);
      }
    }
  }

  // Build canonical army
  const phaseConfig = ARMY_PHASE_CONFIG[json.army] || {};
  const army = {
    name: json.name || "Unknown Army",
    armySlug: json.army || "",
    faction: formatFaction(json.army),
    points: json.points || 0,
    composition: composition || null,
    supplementVersion: ruleset.version,
    units,
    skipPhases: phaseConfig.skipPhases || [],
  };

  return army;
}
