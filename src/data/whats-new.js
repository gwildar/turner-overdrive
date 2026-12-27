/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Battle Standard Banners`,
    text: `A Battle Standard Bearer's magic banner now changes the unit he joins, with the old number and the new: Icon of the Sacred Eye, The Big Red Raggedy Flag, Banner of Resilience, The Banner of the Resolute Dead and Standard of Chaotic Glory. It shows on the combat card, Your Units, Leadership tests, and move and charge distances, and stops when he leaves, is slain or loses the standard.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Armour of Dust and Ring of Doom: on a ridden monster, the counter now takes the character's Toughness down to 1. It stopped at the monster's bonus.`,
  `The app shows its logo and name while it loads, not a black screen. On an iPhone you may need to add it to the home screen again to see them from the start.`,
  `A unit's own banner that changes a characteristic: changes the characters who join it too, and stops once the standard is lost.`,
];
