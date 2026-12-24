/**
 * Reading a list's unit, its magic: Wizard level, lores and how it picks
 * spells
 */

import { LORES, LORE_NAME_TO_KEY } from "../../data/spells.js";
import { deriveSpellSelectionMode, spellLimitOf } from "../spell-limits.js";
import { findRule } from "../../data/special-rules.js";
import { withoutArmyTag, withoutFootnote } from "../../utils/kit.js";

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
 * The core lores its data gives a unit the list makes a Wizard (a level or
 * a lore): those it may choose from, not an army's own lore (that gives
 * signature spells only). The list's own come first, in its order (the
 * first is the lore a Troll Hag starts on)
 * @param {import("../../types").ListUnit} unit
 * @param {import("../../data/types").UnitProfile[]} stats - its profiles
 * @returns {string[]}
 */
function dataLoresOf(unit, stats) {
  if (unit.lores.length === 0 && unit.wizardLevel == null) return [];
  const keys = stats
    .flatMap((p) => p.magic ?? [])
    .map((m) => LORE_NAME_TO_KEY[m] ?? m)
    .filter((k) => LORES[k] && !LORES[k].signatureOnly);
  return [...new Set([...unit.lores.filter((l) => keys.includes(l)), ...keys])];
}

/**
 * The unit's lores: a rule's that names them (Cursed Coven, Vortex of
 * Souls, Deepwood Coven); else, if the list makes it a Wizard (a level
 * or a lore), its data's (none for a unit that can't be one: a Tomb King);
 * a bound-spell engine's (Engine of the Gods, Solar Engine); each as the
 * chosen rules version names it ("naggaroth" → "naggaroth-renegade")
 * @param {import("../../types").ListUnit} unit
 * @param {object} read - what's been read of it so far
 * @param {any[]} read.specialRules
 * @param {string} read.kitText - equipment and rules text
 * @param {import("../../data/types").UnitProfile[]} read.stats - its profiles
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function loresOf(
  unit,
  { specialRules, kitText, stats },
  { loreRemaps, rulesVersion },
) {
  const ruleLores = specialRules
    .map(
      (r) =>
        (
          r.spells ??
          findRule(r.id ?? r.displayName ?? "", rulesVersion)?.spells
        )?.lores,
    )
    .find(Boolean);
  const lores = ruleLores ? [...ruleLores] : dataLoresOf(unit, stats);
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
 * The Lores of Magic a Wizarding Hat's spell may come from: any full lore,
 * a faction's too (Troll Magic), but not one a special rule grants (Lore of
 * Beasts: signatureOnly) nor a bound lore
 */
const HAT_LORES = Object.keys(LORES).filter(
  (k) => !LORES[k].signatureOnly && !LORES[k].bound,
);

/**
 * The unit's lores, and whether it casts. Lores drive spell selection
 * only; whether the unit picks spells is spellSelectionMode. A Wizarding
 * Hat makes its wearer a Level 1 Wizard (a real Wizard keeps their own
 * lores and level)
 * @param {import("../../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {import("../../types").ResolvedRule[]} read.specialRules
 * @param {string} read.kitText - its equipment and rules, as text
 * @param {any} read.spellSelectionMode - set here: wizardingHat, spellLimit
 * @param {import("../../data/types").UnitProfile[]} read.stats - its profiles
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function castingOf(
  u,
  { specialRules, kitText, spellSelectionMode, stats },
  ruleset,
) {
  const lores = loresOf(u, { specialRules, kitText, stats }, ruleset);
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
 * A Wizard's lores and those added (by a composition, an item), as the app's lore keys
 * @param {string[]} lores - the lores it knows
 * @param {string[]} magic - the lores added, by lower-case name
 * @param {{ loreRemaps: Record<string, string> }} ruleset
 * @returns {string[]}
 */
export function withLores(lores, magic, ruleset) {
  const added = magic.map((m) => {
    const key = LORE_NAME_TO_KEY[m] ?? m;
    return ruleset.loreRemaps[key] || key;
  });
  return [...new Set([...lores, ...added])];
}

/**
 * Its magic: whether it casts, at what level, its lores and how it picks
 * its spells
 * @param {import("../../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {import("../../types").ResolvedRule[]} read.specialRules
 * @param {any[]} read.magicItems
 * @param {string[]} read.equipment
 * @param {string} read.rulesText - its rules and options, as text
 * @param {import("../../data/types").UnitProfile[]} read.stats - its profiles
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function magicOf(
  u,
  { specialRules, magicItems, equipment, rulesText, stats },
  ruleset,
) {
  const spellSelectionMode = deriveSpellSelectionMode(
    magicItems,
    specialRules,
    ruleset.rulesVersion,
  );
  const remap = (/** @type {string} */ l) => ruleset.loreRemaps[l] || l;
  spellSelectionMode.signatureLores =
    spellSelectionMode.signatureLores.map(remap);
  spellSelectionMode.loreLimits = Object.fromEntries(
    Object.entries(spellSelectionMode.loreLimits).map(([l, n]) => [
      remap(l),
      n,
    ]),
  );
  const { lores, isCaster, hatWizard } = castingOf(
    u,
    {
      specialRules,
      kitText: [...equipment, rulesText].join(", "),
      spellSelectionMode,
      stats,
    },
    ruleset,
  );
  // with those an item lets it also know (Da Hag's Brew: Troll Magic)
  const withItems =
    isCaster && !hatWizard
      ? withLores(
          lores,
          magicItems.flatMap((i) => i.magic ?? []),
          ruleset,
        )
      : lores;
  if (stats.some((p) => p.allLores))
    spellSelectionMode.loreCount = withItems.length;
  return {
    isCaster,
    wizardLevel: hatWizard ? 1 : isCaster ? u.wizardLevel : null,
    lores: withItems,
    spellSelectionMode,
    activeLore: u.activeLore || null,
    factionLores: factionLoresOf(rulesText, ruleset.loreRemaps),
  };
}
