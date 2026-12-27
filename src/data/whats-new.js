/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Final Renegade Rules`,
    text: `Dark Elves and Ogre Kingdoms have their final Renegade rules, v1.5.3.2.1. Choose them in Settings, beside v1.5 and the v1.5.2.2 draft.`,
  },
  {
    title: `Pegasus Vision Arc`,
    text: `Declare Charges marks units that see only 90° to the front: Pegasus Knights, Gyrocopters, and riders of a Barded or Empire Pegasus, or of a Dark Pegasus in the final rules.`,
  },
  {
    title: `Who May Join`,
    text: `Formations says when a unit's rule, such as Khainite or Loner, keeps some of your characters out.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Battle Builder: the army screen now warns you when a list has an option or item the app doesn't know yet, instead of leaving it out silently.`,
  `The army screen no longer warns about a rider's armour when it's the free armour they always have, only when you paid for it.`,
  `Battle Builder: Dark Elves and Ogre Kingdoms Renegade lists now load with the final rules, their costs and options, such as Reserve Move on Dark Riders and Drilled on Cold One Knights.`,
  `Drilled: also shown on Declare Charges, as the unit may redress its ranks just before its charge move.`,
  `Renegade Thundertusk: its Ogre Crew is an option in the final rules. In the draft, it always has it, as a character's mount too.`,
  `Renegade Stonehorn: its optional Ogre Crew fights and shoots when the list takes it, on Stonehorn Riders and as a character's mount.`,
  `Renegade v1.5: a Dark Elf Manticore gives its rider +2 Toughness, not +1.`,
  `Renegade Cauldron of Blood: its rider has the Altar of Khaine's 5+ Ward save in the draft and the final, and the unit it joins a 6+ (in the final, only a Khainite unit).`,
  `Dark Elves draft: corrected the Manticore's Toughness, Whip of Agony, Black Dragon Egg and Petrifying Gaze.`,
  `Ogre Kingdoms draft: corrected the Stonehorn and Thundertusk as mounts, the rules a character loses when mounted, Thundermace and the Scraplauncher.`,
];
