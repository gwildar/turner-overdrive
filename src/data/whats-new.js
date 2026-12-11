/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Green Knight Stays Asleep`,
    text: `On Start of Turn, a Green Knight gets a "Stays asleep?" toggle. Turn it on and the placement reminder at Compulsory Moves is left out for that turn.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `War machine crew no longer show as a champion.`,
  `A character who has joined a unit shoots with it: their weapons are on the unit's card on the Shooting and Stand &amp; Shoot panels, not a card of their own.`,
  `Your Shoot step's Units panel is gone: shooting rules show only for units that shoot, The Newly Dead and Wisdom of the Old Ones are in the Magic panel, and a Mortis Engine's Wailing Dirge is on the Shooting panel.`,
  `A rule with a toggle on Start of Turn Rolls or Command Abilities (Guardian of the Sacred Sites, Stupidity, Eternal Taskmaster…) isn't shown again under Units.`,
];
