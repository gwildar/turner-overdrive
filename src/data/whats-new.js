/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Characters' own mounts fight alongside them`,
    text: `A named character whose mount is part of their profile (Lady Élisse on Ariandir, the Green Knight on the Shadow Steed, a Shugengan on a Great Spirit Longma) keeps the mount's attacks when they join a unit, and a ridden Pegasus keeps its Armour Bane.`,
  },
  {
    title: `Battle Builder lists, read directly`,
    text: `Battle Builder files are read straight into the app's own list format, and a file that isn't an army list now says what's wrong with it.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Goad Beast only targets monstrous creatures and behemoths.`,
  `No weapon row for a mount that doesn't fight (a Cauldron of Blood, Mortis Engine or Screaming Bell).`,
];
