/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Wizarding Hat`,
    text: `A character or champion with a Wizarding Hat is now a Level 1 Wizard on the Spell Selection step. Pick the spell you rolled from any Lore of Magic, plus any signature spell. Their unit gets Stupidity, and a joined character's Stupidity is tested on the unit.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A Waystalker now shoots its Asrai longbow in the Shooting phase and can Stand & Shoot, even though the army list doesn't name the bow.`,
  `The Shooting phase no longer lists units that can't shoot just because they have Poisoned Attacks, Flaming Attacks or Multiple Wounds (Doomfire Warlocks, for one).`,
];
