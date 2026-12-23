/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `The Leadership to March`,
    text: `Remaining Moves shows the Leadership each unit tests on to march within 8" of an enemy, with a Warband's ranks and a musician's +1. Drilled units need no test, and a flyer has a line of its own.`,
  },
  {
    title: `Combat Result: What to Add in the Fight`,
    text: `Tap a unit's CR to see Massed Infantry (+1 for the higher Unit Strength) and its items that depend on the fight, such as a +D3 banner.`,
  },
  {
    title: `Spells on the Whole Unit`,
    text: `A spell or ability on a character and their unit, such as Daemonic Vessel or Eternal Taskmaster, shows on the unit's combat card.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Undead, the Steam Tank and Chaos Dwarf engines such as the Iron Daemon can't march. Undead that fly still can by flying.`,
  `The Jade Banner, Rune of Battle, Stalwart Rune, Master Rune of Stromni Redbeard and Banner of the Wild Hunt count towards combat result. The Banner of the Eternal Queen counts only near a woodland.`,
  `Prayers of Sigmar and Prayers of Ulric list the right prayers.`,
  `Compulsory Moves says how far a fleeing unit moves: 2D6".`,
  `Renegade v1.5 Ogres: Monstrous Ranks shows on the combat cards.`,
  `A lost standard no longer counts its magic banner towards combat result, and a lost Battle Standard no longer counts at all.`,
  `Every combat card has a CR pill, at +0 too, so you can always see what to add in the fight.`,
];
