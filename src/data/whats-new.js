/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Advanced scoring`,
    text: `Record your losses as you play: models or Wounds lost, Fleeing, Destroyed and Standard lost, on the combat cards and on your opponent's Shooting phase. The Scoring step shows your Current Score: points still on the table, the VP your opponent has scored from your losses (as if the game ended now), General, BSB and standard bonuses, and strategic locations held by both sides (30 VP each).`,
  },
  {
    title: `War machines`,
    text: `War machines track the machine's Wounds (lost to shooting) and the crew's (lost in combat) separately; the crew lose an Attack for each Wound.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Magic Resistance takes the best value; Obsidian Lodestones add up (two give -2).`,
  `Items that only help against enemy magic (Obsidian Lodestone, Dispel Scroll…) show on your opponent's turn.`,
  `Identical units each get their own combat card.`,
];
