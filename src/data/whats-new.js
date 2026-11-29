/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `A Magic panel on your turn`,
    text: `Conjuration, Shooting and Remaining Moves show each caster's spells with what they do, then their casting rules (Hekarti's Blessing, Untutored Arcanist…) and arcane items. Bound spells from items and rules are proper spells, at the step their spell is cast. Rules affecting Wizards nearby (Witch Bane…) are listed too, with the Miscast table folded away.`,
  },
  {
    title: `The Blessings of the Lady`,
    text: `Bretonnia can kneel and pray on the First Turn screen (your opponent then goes first). Knights show their 6+ Ward (5+ vs S5+), with a toggle on each combat card for when it's lost. Grail Vow knights always have it. Bretonnian Exiles can't pray: they earn it in battle (Reclaimed Glory).`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Combat cards: no more double lines above spells or a joined character.`,
  `Arcane items aren't listed twice on a combat card.`,
  `A Wizard's Miscast table now sits under their spells on the combat card.`,
  `Max Declarable Charge flags Terror and Impetuous units; combat cards list Finest Warhorses, Lance Formation and Peasantry.`,
  `Rules an item gives its holder (Antlers of the Great Hunt: Move Through Cover…) show at their step.`,
  `Feigned Flight shows on your opponent's turn, when you react to a charge.`,
];
