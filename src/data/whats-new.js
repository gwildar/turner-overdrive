/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Charge odds`,
    text: `Load your opponent's list from your army summary, pick a unit from each side, and see roughly how likely the charge is to win: the first round of combat, with who breaks and the Wounds each side takes. Set the weapons, width, characters, distance and a challenge. Rules the odds leave out are listed under "Not counted"; spells, prayers and Giants' special attacks aren't in them.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Charge odds says which magic weapon a model fights with, and when an extra effect of it isn't counted.`,
  `Charge odds counts the Master Runes of Skalf Blackhammer and Alaric the Mad, and the Blade of Revered Tzunki's lack of saves. It lists the other Dwarf weapon runes it leaves out.`,
];
