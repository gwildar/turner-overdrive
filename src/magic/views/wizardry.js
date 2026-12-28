/**
 * A Wizard's Level of Wizardry and what it gives (rulebook, Magic):
 * Level ÷ 2 (rounded up) added to Casting and Dispel rolls; a Dispel range
 * of 18" at Levels 1-2, 24" at 3-4; and, with Channelling the Winds of
 * Magic, a pool of Channelling dice.
 */
import { getScenarioOptions } from "../../state.js";

/** @param {number} level */
const castingBonus = (level) => Math.ceil(level / 2);

/** @param {number} level */
const dispelRange = (level) => (level <= 2 ? 18 : 24);

/** An item's text that adds 3" to the bearer's Dispel range */
const PLUS_THREE =
  /(increases?[^.]*dispel range[^.]*by 3"|\+3" to dispel range|dispel range \+3"|dispel range increases by 3")/i;

/**
 * A Wizard's Dispel range, with items that add to it (the Prayer Icon of
 * Quenelles: +3"); one that only works sometimes (the Oaken Stave, near a
 * woodland) is given as a note
 * @param {{ wizardLevel?: number | null, magicItems?: ({ name: string, effect?: string } | null)[] }} unit
 * @returns {{ range: number, note: string }}
 */
export function dispelRangeOf(unit) {
  let range = dispelRange(unit.wizardLevel ?? 1);
  const notes = [];
  for (const item of unit.magicItems || []) {
    const text = item?.effect ?? "";
    if (!PLUS_THREE.test(text)) continue;
    if (/^\s*when within[^.]*woodland/i.test(text))
      notes.push(`${range + 3}\u2033 near a woodland`);
    else range += 3;
  }
  return { range, note: notes.join(", ") };
}

/** Channelling dice by Level of Wizardry */
/** @type {Record<number, string>} */
const CHANNELLING = { 1: "D3", 2: "D3+1", 3: "2D3", 4: "2D3+1" };

/** @param {number} level */
export const channellingDice = (level) => CHANNELLING[level] ?? null;

/**
 * "Level 3 · +2 to cast · Channelling 2D3" for a Wizard (to dispel on your
 * opponent's turn: "+2 to dispel · 24″ range"); "" when the level isn't
 * known (a model with only Bound spells)
 * @param {{ wizardLevel?: number | null }} unit
 * @param {{ dispel?: boolean, channelling?: boolean, both?: boolean }} [opts] -
 *   channelling: the Channelling dice to roll (Select Spells), when that
 *   game option is on; not shown in play, where they're already rolled.
 *   both: casting and dispelling (your Conjuration: you may dispel their
 *   Remains in Play spells and vortices)
 */
export function wizardryLine(unit, opts = {}) {
  const level = unit?.wizardLevel;
  if (!level) return "";
  return `<span class="text-[11px] text-wh-magic font-normal">${[`Level ${level}`, wizardryText(unit, opts)].join(" \u00B7 ")}</span>`;
}

/**
 * What a Wizard's Level gives, as text, without the Level itself ("+2 to
 * cast · Channelling 2D3"); "" when the level isn't known
 * @param {{ wizardLevel?: number | null }} unit
 * @param {{ dispel?: boolean, channelling?: boolean, both?: boolean }} [opts] - as wizardryLine
 */
export function wizardryText(
  unit,
  { dispel = false, channelling = false, both = false } = {},
) {
  const level = unit?.wizardLevel;
  if (!level) return "";
  const rangeText = () => {
    const { range, note } = dispelRangeOf(unit);
    return `${range}\u2033${note ? ` (${note})` : ""}`;
  };
  const parts = [
    both
      ? `+${castingBonus(level)} to cast and dispel · ${rangeText()} dispel range`
      : dispel
        ? `+${castingBonus(level)} to dispel · ${rangeText()} range`
        : `+${castingBonus(level)} to cast`,
  ];
  if (channelling && getScenarioOptions().winds === "channelling")
    parts.push(`Channelling ${channellingDice(level)}`);
  return parts.join(" \u00B7 ");
}
