/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Command Groups`,
    text: `Each unit's combat card names its command group under its stats: 🏆 its champion, ⚑ its standard and 🎺 its musician, each opening what it does. A standard marked lost is struck through and no longer adds +1.`,
  },
  {
    title: `Combat Result Sum`,
    text: `Tap a unit's CR pill to see how it's added up (ranks, standard, Battle Standard, banners) and what to add in the fight: wounds caused, flank or rear, high ground, overkill, and a musician's +1 in a draw.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Vampire Counts and Tomb Kings rules that apply when a combat is lost, such as Unstable and the Banner of the King, now show at Choose & Fight.`,
  `Gromril Weapons: a Dwarf unit's hand weapons (its champion's and crew's too) are AP -1 on the combat cards.`,
];
