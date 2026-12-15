/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `One Look for Every Unit`,
    text: `Every panel that lists units now draws them the same way: each unit edge to edge with its stats on the right, its buttons in one row, and a gap before the next. A character who has joined a unit sits under it on a lighter shade, below a "↳ Joined" strip with its name and Leadership.`,
  },
  {
    title: `Banners on the Command Line`,
    text: `A unit's champion, standard, musician and magic banners share one Command line, and a lost Standard strikes through its banner too. A Battle Standard Bearer's banner is on its own Command line, even when it has joined a unit.`,
  },
  {
    title: `Fleeing Loses the Blessing`,
    text: `Marking a Bretonnian unit that prayed as fleeing now removes its Blessing of the Lady.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Signature spells (such as the Lore of the Lady's) are now greyed out with the rest when a Wizard reaches its spell limit.`,
  `A weapon's rules, such as a Lance's Armour Bane, now sit on the weapon's own line.`,
];
