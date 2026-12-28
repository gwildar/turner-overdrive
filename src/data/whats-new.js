/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Left to Spend`,
    text: `A new button at the top opens a list of what your army can still use: Channelling dice (if your game has them), single-use items and once-per-game rules. Tap Use, and it records the round; tap again to take it back. Combat cards have the same button.`,
  },
  {
    title: `Gaze of the Gods`,
    text: `Record a Gaze of the Gods roll, and the card changes for as long as the reward lasts. It's on the Command step, the Start of Turn step, and the combat card after a challenge or, for Wolves of the Sea, a captured standard.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `An effect recorded in your opponent's turn that lasts until your next turn: now ends at the right time.`,
  `The header fits on one line on small phones: the round is short there ("R1").`,
];
