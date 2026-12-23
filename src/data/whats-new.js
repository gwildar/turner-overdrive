/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Every Spell Has Its Effect`,
    text: `The last spells without text now have it: the Casket of Souls' Light of Death and Light of Protection, Engine of the Gods, and Solar Engine (Beam of Chotec). Light of Protection has a Cast button too, and these bound spells show their Power Level.`,
  },
  {
    title: `Spells on All Units`,
    text: `Hellish Vigour and Khsar's Incantation of the Desert Wind can be cast on every unit in Command range (a casting result of 10+), as well as on one.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Chaos Rewards rolled twice: Deadly Precision and Unchecked Fury are re-rolled, Flare of Anger gives -1 Ld for the Impetuous test alone, and Ruinous Blessings improves Regeneration by 1.`,
  `Lizardmen draft: Engine of the Gods casts Burning Alignment on 9+ and has its second spell, Portent of Warding. One Engine gives +1 to cast Bound spells within 12".`,
  `Lizardmen, Renegade v1.5: one Engine of the Gods is enough for Wizards within 6" to add +1 to their Casting rolls.`,
  `Rapid Regeneration lasts to the end of your next Start of Turn step.`,
];
