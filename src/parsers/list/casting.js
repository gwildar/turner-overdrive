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
 * The unit's lores: a rule's that names them (Cursed Coven, Vortex of
 * Souls), else its list's;
 * a bound-spell engine's (Engine of the Gods, Solar Engine); each as the
 * chosen rules version names it ("naggaroth" → "naggaroth-renegade")
 * @param {import("../../types").ListUnit} unit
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
 * @param {import("../resolve.js").Ruleset} ruleset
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
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function magicOf(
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
    // with those an item lets it also know (Da Hag's Brew: Troll Magic)
    lores:
      isCaster && !hatWizard
        ? withLores(
            lores,
            magicItems.flatMap((i) => i.magic ?? []),
            ruleset,
          )
        : lores,
    spellSelectionMode,
    activeLore: u.activeLore || null,
    factionLores: factionLoresOf(rulesText, ruleset.loreRemaps),
  };
}
