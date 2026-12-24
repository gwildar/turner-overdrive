/**
 * Which spells a Wizard may still pick, by the limits an item sets on a
 * lore's spells. (How many spells, and signature spells, it may know in all
 * are the counters on Select Spells.)
 */
import { LORES } from "../../data/spells.js";

/** @param {string} spellKey - "athel-loren:S:Tree Singing" */
const loreOf = (spellKey) => spellKey.split(":")[0];

/** @param {string} spellKey */
export const isSignature = (spellKey) => spellKey.split(":")[1] === "S";

/**
 * Whether these spells are all of one granted lore (the Cloak of Po Mei: Yin
 * or Yang) and those the Wizard knows without it: no more than it rolled,
 * and a signature spell only of its own lores
 * @param {import("../../types").Unit} caster
 * @param {string[]} picks
 * @param {string} granted
 */
function fitsGrant(caster, picks, granted) {
  const { spellLimit, signatureLimit, knowsOneOf } = caster.spellSelectionMode;
  const extra = LORES[granted].spells.length;
  const others = picks.filter((k) => loreOf(k) !== granted);
  return (
    others.length <= (spellLimit ?? Infinity) - extra &&
    others.filter(isSignature).length <= (signatureLimit ?? Infinity) - extra &&
    others.every(
      (k) =>
        !knowsOneOf.includes(loreOf(k)) ||
        caster.factionLores.includes(loreOf(k)),
    )
  );
}

/**
 * Whether a Wizard with these spells may also pick this one
 * @param {import("../../types").Unit} caster
 * @param {string[]} picks - the spell keys it has
 * @param {string} spellKey
 */
export function mayPick(caster, picks, spellKey) {
  const { loreLimits, knowsOneOf } = caster.spellSelectionMode;
  const lore = loreOf(spellKey);
  const ofLore = picks.filter((k) => loreOf(k) === lore).length;
  if (ofLore >= (loreLimits[lore] ?? Infinity)) return false;
  return (
    knowsOneOf.length === 0 ||
    knowsOneOf.some((g) => fitsGrant(caster, [...picks, spellKey], g))
  );
}
