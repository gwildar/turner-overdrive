/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Big bases in the ranks`,
    text: `A Cauldron of Blood, Screaming Bell or Plague Furnace that joins a unit fills a 3 × 4 block in the centre of its front ranks. The Formations screen draws it, and ranks beside it only count with enough rank and file of their own. It joins a unit of Unit Strength 10 or more.`,
  },
  {
    title: `Tap for the rules on combat cards`,
    text: `A magic weapon's name, each banner, and Magical and Poisoned Attacks (now with their ✨ and ☠️ beside them) open their rules, and no longer repeat in the card's special rules.`,
  },
  {
    title: `Losses count down`,
    text: `The casualty counters show what's left: Models 24, Wounds 3. − loses one, + takes one back.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A Death Hag on a Cauldron of Blood can join Witch Elves (v1.5 and the v1.5.2.2 draft).`,
  `In the Skaven v1.5.2.2 draft, the Screaming Bell joins Clanrats or Stormvermin and the Plague Furnace joins Plague Monks, whatever id the army list gives them.`,
  `A crew's weapons show their Poisoned Attacks, even when the character riding carries a magic weapon.`,
  `A slain character fades on its unit's combat card.`,
  `The start screen's title sits on the left.`,
  `In a game the header shows the round on the left; New Game is the way out (Home is on the setup screens), and the start screen says Continue Game while one is in progress.`,
  `With a Cauldron, Bell or Furnace in a unit, the Formations hint says what +1 takes: 10 models 8 wide, 5 beside it in a rank. A unit can be one rank of every model and the block.`,
];
