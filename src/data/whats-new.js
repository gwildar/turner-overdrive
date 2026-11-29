/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Spells where you need them`,
    text: `Every spell now says what it does, in short. Assailment spells sit on the combat cards under whoever casts them, bound spells from items included (&#129668; Hammerhand from the Ring of Fury). On your opponent's turn, dispel and miscast rules have their own Magic panel, with the Miscast table folded away.`,
  },
  {
    title: `Cleaner steps`,
    text: `Compulsory Moves, Shooting and your opponent's Movement show only what matters there and then: no charge items when nothing is charging, no Quick Shot on your opponent's turn. A Flee Rolls panel lists units that don't flee 2D6, and a Stand &amp; Shoot panel shows your shooting units when you're charged.`,
  },
  {
    title: `More from ranks and banners`,
    text: `A unit with the Battle Standard gets +1 combat result. Leadership with Warband shows on your opponent's turn too, and a musician's +1 to rally shows on the Rally list.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `War Hydra's Fiery Breath: Strength equal to its remaining Wounds (Battle Builder lists had the Salamander's).`,
  `The Spelleater Axe no longer shows as a shooting weapon.`,
  `Spell descriptions are written out in full words.`,
  `The Charmed Shield shows its 5+ Ward on the combat card.`,
];
