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
  // Core identity
  const id = raw.id || "unknown";
  const strength = raw.strength || 1;

  // Gather equipment and armour strings
  const activeOptions = collectActive(raw.options);
  const equipment = [...collectActive(raw.equipment), ...activeOptions];
  const armour = collectActive(raw.armor);

  // Gather special rules text — include active option names so rules like
  // Ambushers, Scouts, The Grail Vow etc. are resolved from the options array.
  // If the unit has composition-specific rules (e.g. ok-renegade overrides),
  // prefer those over the top-level specialRules.
  const compositionRules =
    armyComposition &&
    typeof raw.armyComposition === "object" &&
    raw.armyComposition?.[armyComposition]?.specialRules?.name_en;
  let specialRulesText = compositionRules || raw.specialRules?.name_en || "";
  if (activeOptions.length > 0) {
    const optionRulesText = activeOptions.join(", ");
    specialRulesText = specialRulesText
      ? `${specialRulesText}, ${optionRulesText}`
      : optionRulesText;
  }

  // Gather magic items from various sources
  const magicItemNames = [];

  // From items slots
  if (Array.isArray(raw.items)) {
    for (const slot of raw.items) {
      if (Array.isArray(slot.selected)) {
        for (const item of slot.selected) {
          magicItemNames.push(item.name_en);
        }
      }
    }
  }

  // From equipment (named characters)
  const gearParts = [...equipment, ...armour].flatMap((e) =>
    e.split(",").map((s) => s.trim()),
  );
  for (const part of gearParts) {
    if (MAGIC_ITEM_NAMES.has(part.toLowerCase())) {
      magicItemNames.push(part);
    }
  }

  // From command group magic
  const commandItemNames = new Set();
  if (Array.isArray(raw.command)) {
    for (const cmd of raw.command) {
      if (cmd.active && Array.isArray(cmd.magic?.selected)) {
        for (const mi of cmd.magic.selected) {
          magicItemNames.push(`${mi.name_en} (${cmd.name_en})`);
          commandItemNames.add(mi.name_en.toLowerCase());
        }
      }
    }
  }

  // Look up stats from units.js (source of truth)
  const stats = resolveStats(id, raw.name_en, ruleset);

  // A list that names no equipment at all (Battle Builder's Merwyrm): the
  // unit's own kit from its profile
  // (a single-profile unit only: a Squig Herd's kit is split between
  // herders and squigs, so herders don't get the squigs' Huge Gobs)
  if (
    collectActive(raw.equipment).length === 0 &&
    stats.length === 1 &&
    stats[0]?.equipment
  )
    equipment.push(...stats[0].equipment);

  // Resolve weapons and items (composition-aware for supplement overrides)
  const weapons = resolveWeapons(equipment, magicItemNames, ruleset);
  // A war machine's list entry may name only the machine ("Bolt Thrower"),
  // so its name stands in for equipment — but only then: other units'
  // names aren't weapons ("Pistoliers" don't carry a lone Pistol)
  // Rules can grant shooting attacks (breath weapons), but their bracketed
  // qualifiers name units: "Poisoned Attacks (Doomfire Warlocks and Master
  // only)" doesn't arm anyone with Doomfire
  const rulesForWeapons = (specialRulesText || "").replace(/\([^)]*\)/g, "");
  const kitShooting = resolveShootingWeapons(
    [...equipment, rulesForWeapons],
    ruleset,
  );
  const isWarMachine = (stats[0]?.troopType ?? []).includes("WM");
  const shootingWeapons =
    kitShooting.length > 0 || !isWarMachine
      ? kitShooting
      : resolveShootingWeapons([raw.name_en || ""], ruleset);
  const magicItems = resolveMagicItems(magicItemNames, ruleset).map((item) =>
    commandItemNames.has(item.name.toLowerCase()) && item.type !== "banner"
      ? { ...item, championOnly: true }
      : item,
  );
  // Magic bows and other magic missile weapons (e.g. Hunter's Scorn)
  for (const w of resolveMagicShootingWeapons(magicItems, ruleset)) {
    if (!shootingWeapons.some((sw) => sw.name === w.name))
      shootingWeapons.push(w);
  }
  let specialRules = resolveSpecialRules(specialRulesText, ruleset).filter(
    (r) => r.id || !isNotARule(r.displayName),
  );

  // Inject rules from supplement unit definition that aren't in the OWB text.
  // Renegade supplement variants (e.g. war-hydra-renegade) may add draft rules
  // (e.g. "If One Head is Severed") that the OWB export doesn't include.
  const versionHasUnits = Object.keys(ruleset.units).length > 0;
  // …and drop the rules the version takes away: the list's text was
  // written for the core rules (a v1.5.2.2 Bloodwrack Medusa has no Frenzy)
  if (versionHasUnits && stats[0]?.rules && ruleset !== CORE_RULESET) {
    const coreRules = resolveStats(id, raw.name_en, CORE_RULESET)?.[0]?.rules;
    if (coreRules) {
      const base = (n) => normaliseRuleName(String(n)).toLowerCase();
      const kept = new Set(stats[0].rules.map(base));
      const dropped = new Set(coreRules.map(base).filter((r) => !kept.has(r)));
      if (dropped.size)
        specialRules = specialRules.filter(
          (r) => !dropped.has(base(r.displayName ?? "")),
        );
    }
  }
  if (versionHasUnits && stats[0]?.rules) {
    for (const ruleName of stats[0].rules) {
      const resolved = resolveSpecialRules(ruleName, ruleset);
      for (const r of resolved) {
        if (
          r.id &&
          !specialRules.some(
            (sr) =>
              sr.id === r.id ||
              (sr.displayName &&
                sr.displayName.toLowerCase() === r.displayName?.toLowerCase()),
          )
        ) {
          specialRules.push(r);
        }
      }
    }
  }

  // Inject gift/attribute-type items as special rules (e.g. Rune of Khaine from Gifts of Khaine).
  // These items don't appear in magic-items.js but are named special rules (e.g. phases: ["choose-fight"]).
  const MAGIC_ITEM_TYPES = new Set([
    "weapon",
    "armour",
    "talisman",
    "enchanted-item",
    "banner",
    "standard",
    "virtue",
  ]);
  if (Array.isArray(raw.items)) {
    for (const slot of raw.items) {
      for (const item of slot.selected || []) {
        if (!MAGIC_ITEM_TYPES.has(item.type)) {
          const resolved = resolveSpecialRules(item.name_en, ruleset);
          for (const r of resolved) {
            if (
              r.id &&
              !specialRules.some(
                (sr) =>
                  sr.id === r.id ||
                  sr.displayName?.toLowerCase() ===
                    r.displayName?.toLowerCase(),
              )
            ) {
              specialRules.push(r);
            }
          }
        }
      }
    }
  }

  // Inject rules granted by magic items (e.g. Alter Kindred aspects)
  for (const item of magicItems) {
    for (const ruleName of item.grantsRules || []) {
      if (!specialRules.some((r) => r.id === ruleName)) {
        const resolved = resolveSpecialRules(ruleName, ruleset);
        specialRules.push(...resolved);
      }
    }
  }

  // Rules an item says its holder gains (Antlers of the Great Hunt: Move
  // Through Cover), listed with its special rules
  for (const item of magicItems) {
    for (const ruleName of item.gainsRules || []) {
      if (!specialRules.some((r) => r.id === ruleName)) {
        specialRules.push(...resolveSpecialRules(ruleName, ruleset));
      }
    }
  }

  // Inject rules granted by special rules (e.g. The Exile's Vow grants Stubborn + Veteran)
  for (const rule of [...specialRules]) {
    for (const ruleName of rule.grantsRules || []) {
      if (!specialRules.some((r) => r.id === ruleName)) {
        const resolved = resolveSpecialRules(ruleName, ruleset);
        specialRules.push(...resolved);
      }
    }
  }

  // Remove rules suppressed by magic items (e.g. Da Thinkin' Orc's 'At removes Impetuous)
  const removedRuleIds = new Set(
    magicItems.flatMap((item) => item.removesRules || []),
  );
  if (removedRuleIds.size > 0) {
    specialRules = specialRules.filter((r) => !removedRuleIds.has(r.id));
  }

  const spellSelectionMode = deriveSpellSelectionMode(magicItems, specialRules);

  // Find the active mount (if any)
  let mountName = null;
  if (Array.isArray(raw.mounts)) {
    const activeMount = raw.mounts.find((m) => m.active);
    if (activeMount && activeMount.name_en !== "On foot") {
      mountName = activeMount.name_en;
    }
  }
  const mount = resolveMount(mountName, ruleset);

  // Append mount crew shooting weapons (e.g. Scourgerunner Chariot's Ravager Harpoon
  // and Repeater Crossbows are on the crew, not the character's equipment list).
  // Tag with crew BS and name so the shooting display uses crew stats, not character's.
  if (mount?.crew) {
    for (const crew of mount.crew) {
      const crewShooting = resolveShootingWeapons(
        crew.equipment || [],
        ruleset,
      );
      for (const sw of crewShooting) {
        if (!shootingWeapons.some((w) => w.name === sw.name)) {
          sw.crewBS = crew.bs && crew.bs !== "-" ? crew.bs : null;
          sw.crewName = crew.name;
          shootingWeapons.push(sw);
        }
      }
    }
  }

  // Compute saves
  const armourSave = computeArmourSave(
    equipment,
    armour,
    magicItems,
    mount,
    specialRules,
    stats,
  );
  // Flag when a ridden monster's natural AS is strictly better than the rider's
  // equipment save. Used to generate an import warning.
  let armourSaveFromMount = false;
  if (mount?.as !== undefined && armourSave) {
    const mountSave = Math.max(2, Math.min(6, mount.as));
    const riderSave = parseInt(armourSave);
    armourSaveFromMount =
      riderSave === mountSave &&
      (armour.length > 0 ||
        equipment.some((e) => e.toLowerCase().includes("armour")));
    // Only flag if rider's equipment alone would be worse — avoid false positives
    // when rider's own save already equals the mount's (e.g. heavy armour + shield = 4+, mount 4+)
    if (armourSaveFromMount) {
      let riderBase = null;
      for (const a of armour.map((s) => s.toLowerCase())) {
        if (a.includes("full plate") || a.includes("chaos armour")) {
          riderBase = 4;
          break;
        }
        if (a.includes("heavy")) {
          riderBase = 5;
          break;
        }
        if (a.includes("light")) {
          riderBase = 6;
          break;
        }
      }
      if (riderBase !== null) {
        let mod = 0;
        const hasShield =
          equipment.some((e) => e.toLowerCase().includes("shield")) ||
          armour.some((a) => a.toLowerCase().includes("shield"));
        if (hasShield) mod -= 1;
        const riderFinal = riderBase + mod;
        // Flag if rider's save is worse OR equal — equal means the mundane
        // armour is wasted points since the mount's natural save is the same.
        armourSaveFromMount = riderFinal >= mountSave;
      }
    }
  }
  const ward = computeWard(magicItems, specialRules);
  const regen = computeRegen(magicItems, specialRules);
  const magicResistance = computeMR(magicItems, specialRules, mount);
  const poisonedAttacks = computePoisonedAttacks(specialRules, ruleset);
  // stats[0].Stomps / stats[0]["Impact-Hits"] are authoritative for supplement overrides
  // (e.g. war-hydra-renegade has D3+1 stomps vs legacy D3 in the OWB fixture text).
  const stomp = stats?.[0]?.Stomps ?? computeStomp(mount, specialRules);
  const itemImpactHits =
    magicItems.find((item) => item.impactHits)?.impactHits ?? null;
  const impactHits =
    stats?.[0]?.["Impact-Hits"] ??
    computeImpactHits(mount, specialRules) ??
    itemImpactHits;

  // Command group flags
  const isGeneral =
    raw.command?.some(
      (cmd) => cmd.active && cmd.name_en?.toLowerCase() === "general",
    ) || false;
  const isBSB =
    raw.command?.some(
      (cmd) =>
        cmd.active && cmd.name_en?.toLowerCase() === "battle standard bearer",
    ) || false;
  const hasStandard =
    raw.command?.some(
      (cmd) =>
        cmd.active && cmd.name_en?.toLowerCase().includes("standard bearer"),
    ) || false;
  const hasMusician =
    raw.command?.some(
      (cmd) => cmd.active && cmd.name_en?.toLowerCase().includes("musician"),
    ) || false;
  const hasChampion =
    raw.command?.some((cmd) => {
      if (!cmd.active) return false;
      const n = cmd.name_en?.toLowerCase() ?? "";
      return (
        !n.includes("standard bearer") &&
        !n.includes("musician") &&
        !n.includes("general") &&
        !n.includes("battle standard bearer")
      );
    }) || false;

  // Caster check and faction lores extraction
  // These locals drive lore assignment only (see lores derivation below).
  // They are NOT put on the unit — spell selection behaviour is in spellSelectionMode.
  const hasCursedCoven = specialRules.some((r) => r.id === "cursed coven");
  const hasVortexOfSouls = specialRules.some((r) => r.id === "vortex of souls");
  const lores = hasVortexOfSouls
    ? ["vortex-of-souls"]
    : hasCursedCoven
      ? ["dark-magic", "daemonology"]
      : [...(raw.lores || [])];

  // Detect bound spell weapons in equipment (treated as spells, not shooting weapons)
  const equipmentFlat = [...equipment, specialRulesText || ""]
    .join(", ")
    .toLowerCase();
  if (
    equipmentFlat.includes("engine of the gods") &&
    !lores.includes("engine-of-the-gods")
  ) {
    lores.push("engine-of-the-gods");
  }
  if (
    equipmentFlat.includes("solar engine") &&
    !lores.includes("solar-engine")
  ) {
    lores.push("solar-engine");
  }

  // Remap lores for composition variants: the chosen supplement version's
  // lores (e.g. "naggaroth" → "naggaroth-renegade" for the v1.5.2.2 draft),
  // else the composition's own (v1.5).
  const loreRemaps = ruleset.loreRemaps;
  for (let i = 0; i < lores.length; i++) {
    if (loreRemaps[lores[i]]) lores[i] = loreRemaps[lores[i]];
  }

  const isCaster = lores.length > 0;
  const wizardLevel = isCaster
    ? levelOfWizardry(raw.options, specialRulesText)
    : null;

  // Extract faction lores from special rules
  const factionLores = [];
  if (specialRulesText) {
    const rules = specialRulesText.split(",").map((r) => r.trim());
    for (const rule of rules) {
      const cleaned = rule
        .replace(/\s*\{[^}]*\}/g, "")
        .replace(/\*$/, "")
        .trim()
        .toLowerCase();
      if (
        LORE_NAME_TO_KEY[cleaned] &&
        !factionLores.includes(LORE_NAME_TO_KEY[cleaned])
      ) {
        factionLores.push(LORE_NAME_TO_KEY[cleaned]);
      }
    }
  }
  // Apply same lore remap to faction lores (LORE_NAME_TO_KEY may resolve to
  // draft lore keys like "naggaroth-renegade" regardless of toggle state).
  for (let i = 0; i < factionLores.length; i++) {
    if (loreRemaps[factionLores[i]]) {
      factionLores[i] = loreRemaps[factionLores[i]];
    }
  }

  // Display name: custom name > stat name (singular) > unit name (plural)
  let displayName = raw.name || "";
  if (!displayName && stats?.[0]) {
    displayName = stats[0].Name;
    // the first profile is a rider whose name isn't the unit's: Bloodcrushers
    // of Khorne are Bloodletters on Juggernauts
    if (raw.name_en && !sharesAWord(displayName, raw.name_en))
      displayName = formatUnitName(raw.name_en);
  }
  if (!displayName) {
    displayName = raw.name_en || "Unit";
  }
  displayName = displayName.replace(/\{[^}]*\}/g, "").trim();

  // Parse detachments (e.g. beasts in a Wood Elf Beast Pack)
  const detachments = (raw.detachments || []).map((det) => {
    const detEquipment = collectActive(det.equipment);
    const detStats = resolveStats(det.id, det.name_en, ruleset);
    const detWeapons = resolveWeapons(detEquipment, [], ruleset);
    const detSpecialRules = resolveSpecialRules(
      det.specialRules?.name_en || "",
      ruleset,
    );
    return {
      id: det.id,
      name: det.name_en,
      strength: det.strength || 1,
      points: det.points || 0,
      stats: detStats,
      weapons: detWeapons,
      specialRules: detSpecialRules,
    };
  });

  // Build canonical unit
  /** @type {Omit<import("../types").Unit, "unitStrength">} */
  const unit = {
    id,
    name: displayName,
    // a name the player gave the unit, shown as written (not pluralised)
    customName: Boolean(raw.name),
    category,
    strength,
    points: calculateUnitPoints(raw),
    stats,
    weapons,
    shootingWeapons,
    magicItems,
    specialRules,
    mount: mount || null,
    armourSave,
    armourSaveFromMount: armourSaveFromMount || false,
    ward,
    regen,
    magicResistance,
    poisonedAttacks,
    stomp,
    impactHits,
    detachments,
    isGeneral,
    isBSB,
    hasChampion,
    hasStandard,
    hasMusician,
    isCaster,
    wizardLevel,
    lores,
    spellSelectionMode,
    activeLore: raw.activeLore || null,
    factionLores,
  };

  return { ...unit, unitStrength: computeUnitStrength(unit) };
}

/**
 * Convert OWB export JSON to canonical army schema
 * @param {any} json - the parsed .owb.json file
 * @returns {import("../types").Army}
 */
export function fromOwb(json) {
  /** @type {import("../types").Unit[]} */
  const units = [];
  /** @type {import("../types").UnitCategory[]} */
  const categories = [
    "characters",
    "core",
    "special",
    "rare",
    "mercenaries",
    "allies",
    "lords",
    "heroes",
  ];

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
