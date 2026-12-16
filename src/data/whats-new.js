/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Magic Weapons Show Their Rules`,
    text: `A magic weapon now shows its rules as chips that open them, and what else it does as a short note. Tap its name to read the item in full, in the Shooting panel too, and at Stand &amp; Shoot in your opponent's turn.`,
  },
  {
    title: `Runes as Chips`,
    text: `A Dwarf runic weapon shows each of its runes as a chip: tap one to read it. The rune's rules (Multiple Shots, Through &amp; Through) sit with the weapon's own.`,
  },
  {
    title: `Great Blade Profiles`,
    text: `The Grand Cathay Great Blade has a line for each way it strikes, Scything Blow (+2D3 Attacks) and Deadly Strike, as a polearm does: choose one at the start of each round.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A magic weapon's combat line showed only its first rule: the Meteor Hammer now shows Requires Two Hands, the Spelleater Axe Magic Resistance (-2), and others what they were missing.`,
  `Magical Attacks shows once on a magic weapon's line, not twice.`,
  `A weapon rule written together with a note now works as a rule: the Engineer's blunderbuss is Ponderous, the War Wagon's gun Cumbersome.`,
  `A magic weapon with two profiles (the Dolorous Blade, the Sword of the Quest) shows its note on each profile.`,
  `The Mace of Helsturm's double-handed profile has Multiple Wounds (D6).`,
];
