/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Sorcerous Ruses`,
    text: `On the Spells screen, choose the ruse each Wizard rolled. It's then with that Wizard in your opponent's turn (Escapology on its combat card), and in the list the button at the top opens, to mark it used.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Command: a Leadership test you can take once a game (Waaagh!, Primeval Roar) has a Failed button too, so a failed one counts as used.`,
  `A destroyed unit no longer shows in the steps, nor do its special rules (a Stupidity test), and a step with nothing else to show is skipped. It stays, crossed out, where you record losses, so you can bring it back.`,
  `The Green Knight, once slain, has his reminders to come back again: 5.57.2 had hidden them.`,
  `A destroyed unit's card is short, and below the rest: its name, its losses and the points it gives away. What acts as it dies (a phoenix's rebirth, a Grail Pendant) stays on it.`,
];
