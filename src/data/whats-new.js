/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Tap a Phase to Go There`,
    text: `The phases along the top of the game screen are buttons now: in Combat, tap Movement to go straight to its first step. On your turn it skips steps your army doesn't use, as Next does; on your opponent's, it goes to that phase of their turn. The whole segment, bar and name, is the button, so it's easy to hit at the table.`,
  },
  {
    title: `General, BSB and Wizard on Every Panel`,
    text: `Every panel now marks a unit's 👑 GENERAL, 🚩 BSB and ✨ WIZARD after its name, as the combat card already did. Before, most panels showed the icon alone.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A unit's name and model count stay on one line; its role tags wrap under them when there isn't room.`,
];
