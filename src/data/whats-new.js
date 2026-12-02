/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Look Out, Sir!`,
    text: `In your opponent's Shooting and Strategy phases, each character joined to a unit shows 🙋LOS:2+ while the unit has 5 or more rank and file of its troop type (champions count). Record casualties and it greys out with the reason. Protect Da Boss and Look-out Gnoblar need only 2; Look-out Gnoblar and Champions of Chrace add a re-roll.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A few rare cases that could show a wrong value or stop a screen drawing: Magic Resistance from a rule with no number, the combat card for a unit with no rider, and the spells of a caster no longer in the army.`,
];
