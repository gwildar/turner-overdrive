/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Shorter Combat Cards`,
    text: `A combat card lists each weapon once. Models with the same weapons come first, then the weapons they share. A weapon with a choice of profiles (a polearm) has its name and note once, with its profiles under it. Models whose weapons differ keep their own.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Chaos Rewards and the Darkforged Weapon's roll change the combat card: the profile, the saves, and Deadly Precision's AP on an Ensorcelled or magic weapon too.`,
  `Renegade armies show their own version's rules everywhere, the army list included, not the legacy rule of the same name (the Dark Elves' Dark Runes).`,
  `Chaos Dwarfs: an Iron Daemon with a Skullcracker has Impact Hits (2D6+2) and, in the draft, Stomp Attacks (D6+1) and Armour Bane (1). From a Battle Builder list, it no longer has the Steam Cannonade it replaces.`,
  `Daemons of Chaos draft: Scintillating Sorcery's Power Level comes from the champion and standard bearer, and Daemonic no longer gives Immune to Psychology.`,
  `Skaven draft: Eshin Infiltration keeps 6" from the enemy, counts as having moved and can't be used while hidden. Warpstone Weapons says whether it's the rider's or the handler's.`,
];
