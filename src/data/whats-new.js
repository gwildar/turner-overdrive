/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Rules on the units, every step`,
    text: `Every step of your turn and every phase of your opponent's now puts each unit's special rules and items on the unit as chips. Tap one to read it. The long Special Rules, Magic Items and Virtues lists are gone.`,
  },
  {
    title: `A Magic panel on your opponent's turn`,
    text: `Your Wizards, what you have against their spells (Dispel Scroll, Oaken Stave, Lodestones…) and each unit's Magic Resistance, with the Miscast table folded inside.`,
  },
  {
    title: `Reserve Moves`,
    text: `A Reserve Move panel lists the units that may make one and how far.`,
  },
  {
    title: `New colours`,
    text: `Panels take their phase's colour. Strategy is now teal and Magic is purple.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Shooting cards show each rule once: the unit's rules below its weapons, and a weapon's own rules (Needs More Nails, Multiple Wounds) on that weapon. Armour Bane, Cannon Fire and Bombardment can now be opened.`,
  `A war machine's cannon rules no longer show on its combat card.`,
  `The fly charge distance is next to the ground one (Fly 19" / 15").`,
];
