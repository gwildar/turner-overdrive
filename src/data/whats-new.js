/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Tap Equipment in the Army List`,
    text: `A unit's weapons, armour, shields and barding in the army list now open their rules, as special rules do. A weapon shows its Strength, AP and rules; armour its armour value; a shield or barding what it adds.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `The army list names a war machine's weapon once: a Bombard's bombard is on its weapon line, not in its kit too. Each piece of kit is listed once.`,
];
