/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Wizarding Hat`,
    text: `A character or champion with a Wizarding Hat is now a Level 1 Wizard on the Spell Selection step. Choose a Lore of Magic, then the spell you rolled from it, or that lore's signature spell instead. Their unit gets Stupidity, and a joined character's Stupidity is tested on the unit.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Wizarding Hat: choose the Lore of Magic from a dropdown, now with every lore it may use (Waaagh! Magic and the faction lores, such as Troll Magic and Primal Magic), and pick one spell. A signature spell replaces the rolled spell instead of coming on top.`,
  `The Shooting phase no longer lists units that can't shoot just because they have Poisoned Attacks, Flaming Attacks or Multiple Wounds (Doomfire Warlocks, for one).`,
];
