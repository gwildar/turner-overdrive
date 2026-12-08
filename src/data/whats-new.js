/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Strength on Impact and Stomp`,
    text: `A combat card's Impact and Stomp hits show their Strength beside the count: 💥 Impact D3 S5 | 🦶 Stomp 1 S6. It is the S of the monster, chariot or mount.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Combat cards show a weapon's Magical or Poisoned Attacks and its rules on one line, in the same small size.`,
  `Tapping Poisoned Attacks under a weapon, like the Kharibdyss's Writhing Tentacles, opens the rule, and says it comes from that weapon.`,
  `Flee Rolls shows a Swiftstride unit's extra D6 as optional, since the unit may choose to roll it.`,
];
