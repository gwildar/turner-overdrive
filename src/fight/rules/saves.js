/** A card's saves, read as numbers for the dice */

/**
 * An armour save: 7 for none. The majority's, where some differ
 * ("6+ (4: 5+)")
 * @param {string | null | undefined} text
 */
export const readSave = (text) => Number(text?.match(/^(\d)\+/)?.[1] ?? 7);

/** What a Ward save in brackets is against
 * @type {[RegExp, import("../types").Ward["only"]][]} */
const ONLY = [
  [/^(vs )?non-magical$/, "non-magical"],
  [/^magical or flaming/, "magical or flaming"],
  [/^flaming/, "flaming"],
];

/**
 * A Ward save, and whether all its text was understood
 * @param {string | null | undefined} text
 * @returns {{ ward: import("../types").Ward | null, known: boolean }}
 */
export function readWard(text) {
  const base = readSave(text);
  if (!text || base === 7) return { ward: null, known: true };
  const bracket = text.match(/\((.*)\)/)?.[1].toLowerCase();
  if (!bracket) return { ward: { base }, known: true };
  const strong = bracket.match(/^(\d)\+ vs s5\+$/);
  if (strong)
    return { ward: { base, vsStrong: Number(strong[1]) }, known: true };
  // against spells alone: no use here
  if (bracket.startsWith("magic missiles")) return { ward: null, known: true };
  const only = ONLY.find(([words]) => words.test(bracket))?.[1];
  if (only) return { ward: { base, only }, known: true };
  return { ward: { base }, known: false };
}
