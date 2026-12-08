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
  `Orion and his Hounds are one unit: Unit Strength 5 (Orion is Monstrous Infantry), and Orion is T6. Hounds are lost on their own counter, each taking 1 off his Unit Strength, and Spectral Hounds goes once the last is gone.`,
  `A Waystalker now shoots its Asrai longbow in the Shooting phase and can Stand & Shoot, even though the army list doesn't name the bow.`,
  `Rally: whoever lends their Leadership says so after their name, as a link to the rule: the General's Inspiring Presence, the BSB's Hold Your Ground, a Knight's Vow (for Peasantry units) and a Troll Hag's Motherly Love. The icons by every other unit's Ld are gone, from the combat cards too, and a unit now lists the characters who've joined it.`,
  `Bretonnian Exiles: the Exile's Vow replaces the Knight's Vow, so exiles no longer lend their Leadership to peasants, and their Panic rule covers Levies as well as Peasantry.`,
  `Wizarding Hat: choose the Lore of Magic from a dropdown, now with every lore it may use (Waaagh! Magic and the faction lores, such as Troll Magic and Primal Magic), and pick one spell. A signature spell replaces the rolled spell instead of coming on top.`,
  `The Shooting phase no longer lists units that can't shoot just because they have Poisoned Attacks, Flaming Attacks or Multiple Wounds (Doomfire Warlocks, for one).`,
];
