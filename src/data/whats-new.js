/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `A Spell's Effect in the Numbers`,
    text: `Mark a spell as cast, and its unit's card shows the old number and the new: S 6 ▸ 7. It works for 14 spells with a fixed bonus or save, such as Daemonic Vessel and Oaken Shield. Spells that depend on the casting roll still show as text.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A Remains in Play spell stops showing on unit cards when its caster is slain.`,
  `Battle Lust says who gets Frenzy's +1 Attack: riders and crew, not mounts or beasts.`,
];
