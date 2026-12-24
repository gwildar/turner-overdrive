/**
 * How many spells a Wizard picks, and how (by Level of Wizardry, or set by an item or rule)
 */
import { findRule } from "../data/special-rules.js";
import { present } from "../utils/present.js";

/**
 * How many spells a Wizard may know: its Level of Wizardry and what items
 * add, one for a Wizarding Hat, or the count an item or rule sets; null
 * when unknown
 * @param {import("../types").SpellSelectionMode} mode
 * @param {number | null | undefined} level
 * @returns {number | null}
 */
export function spellLimitOf(mode, level) {
  if (mode.wizardingHat) return 1;
  if (mode.maxSpells != null) return mode.maxSpells;
  return level ? level + mode.extraSpells : null;
}

/**
 * How a Wizard chooses spells, from what its items and rules say
 * (`spells`): free choice, how many lores, a Wizarding Hat's one spell, a
 * fixed count, spells beyond its Level
 * @param {import("../types").ResolvedMagicItem[]} magicItems
 * @param {import("../types").ResolvedRule[]} specialRules
 * @param {string | null} version - the army's rulesVersion
 * @returns {import("../types").SpellSelectionMode}
 */
export function deriveSpellSelectionMode(magicItems, specialRules, version) {
  const effects = [
    ...magicItems.map((i) => i.spells),
    ...specialRules.map(
      (r) => r.spells ?? findRule(r.id ?? r.displayName ?? "", version)?.spells,
    ),
  ].filter(present);
  const counts = effects.flatMap((e) => (e.count ? [e.count] : []));
  return {
    canChoose: effects.some((e) => e.free),
    loreCount: effects.some((e) => e.loreCount === 0)
      ? 0
      : Math.max(1, ...effects.map((e) => e.loreCount ?? 1)),
    wizardingHat: effects.some((e) => e.hat),
    maxSpells: counts.length ? Math.min(...counts) : null,
    extraSpells: effects.reduce((n, e) => n + (e.extra ?? 0), 0),
    spellLimit: null,
    signatureLimit: effects.some((e) => e.free || e.signatures === "any")
      ? null
      : Math.max(1, ...effects.map((e) => Number(e.signatures ?? 1))),
    signatureLores: effects.flatMap((e) => e.signaturesOf ?? []),
    loreLimits: Object.assign({}, ...effects.map((e) => e.loreLimits ?? {})),
    knowsOneOf: effects.flatMap((e) => e.knowsOneOf ?? []),
    badge: effects.find((e) => e.badge)?.badge ?? null,
    note: effects.find((e) => e.note)?.note ?? null,
  };
}
