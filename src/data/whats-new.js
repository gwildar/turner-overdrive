/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Winds of Magic`,
    text: `On the Scenario screen, choose None, Channelling or Ploys. A new setup step then takes your Channelling dice, before you choose spells, or the six ploys you drew, after. Setup now starts with Formations. In the game, the button at the top lists your ploys, what each does, and whether you've used one this phase.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Channelling and Ploys always use the Disastrous Miscast table, as the rules require: it's no longer an option of its own.`,
];
