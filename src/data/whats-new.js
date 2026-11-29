/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Random Movers`,
    text: `The Random Movers panel shows each unit's dice (e.g. Squig Hoppers 3D6", Chaos Spawn 2D6+1"), including characters on a Giant Cave Squig. Random movers no longer appear in charge and movement ranges.`,
  },
  {
    title: `Battle Builder Lists Stay Current`,
    text: `A <span class="font-mono text-wh-text">.bb.json</span> list picks up Battle Builder data fixes each time the app starts, without importing it again. Lists imported before 5.4 need one re-import.`,
  },
  {
    title: `Unit Names`,
    text: `Every panel shows units the same way: plural names with the model count (Witch Elves x24, Knights Errant, Men-at-Arms), and names you gave your units exactly as you wrote them.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `A character's item that poisons their unit (Amulet of the Serpent, Da Spider Banner, Vitriolic Totem) now shows on the unit's own attacks.`,
  `Continue Game no longer fails for a game saved before 5.1.`,
  `Doomfire Warlocks no longer get the Hellcannon's Doomfire.`,
  `Evasive from a mount (e.g. a Warhawk) shows for its rider.`,
  `Deployment rules show the Renegade version's text for Renegade armies.`,
];
