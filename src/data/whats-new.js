/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Army List: Every Weapon and All the Kit`,
    text: `The army list sheet shows every weapon a unit shoots with, a mount's breath included, and all the kit the list took: weapons, armour and options.`,
  },
  {
    title: `Army List: Mounts' Own Kit`,
    text: `A mount shows its own kit on the army list sheet: the Great Spirit Longma's Crown of horns, a Black Dragon's Wicked claws and Serrated maw.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Primal Warherds, from either builder: the Gors and Ungors each have their own row (with how many), weapons and save ("none (10: 6+)" when only the Ungors have shields); the Foe-render's and a Gor Herd True-horn's great weapon are theirs alone.`,
  `A shield with no armour gives a 6+ save (Gors, Ungors, Cutthroats, a Doombull with only a shield had none), and so does barding (a Vampire Count's Nightmare).`,
  `Battle Builder lists: kit only some models carry (2 Additional Hand Weapons, 10 Great Weapons) is shown with how many, and charged per model taken, as Battle Builder does; cohorts have their Warriors and Archers with their own weapons; Borri Forkbeard's great weapon is his alone. Kit every model takes is the whole unit's, its champion's too.`,
  `Tomb Kings cohorts: the unit is the Warriors and Archers (or Horsemen and Horse Archers) you take, each row says how many, each kind has its own weapons (Warbows ×11), and Counter Charge counts. A count you never changed in Old World Builder is its minimum (10, or 5), as the builder charges it.`,
  `Prince Ulther's Dragon Company is 4 models (Ulther, Borri, the standard bearer and the musician) and the troopers you add, not 1: casualties, ranks and Unit Strength count them, and the trooper row says how many.`,
  `Models a list counts: Packmasters take their Whip or Things-catcher (not the Giant Rats or Rat Ogres) and count towards the unit's models; Giant Slayers show how many there are, and no row when there are none; a Third Giant Wolf and extra Tomb Guard Crew add to the chariot's or Warsphinx's row.`,
  `Motley Crew: a unit where only some models carry shields has the majority's save, with the others' beside it ("AS:6+ (4: 5+)"), and the rule reminds you of armour and casualties when it's shot at and in combat.`,
  `Kit only some of a unit's models carry (Old World Builder's counts: 3 Pistols, 8 Great weapons) shows on the combat card, the shooting panel and the army list sheet, with how many carry it.`,
  `An Empire Engineer from a Battle Builder list has the Empire Engineer's profile, not the Dwarf Engineer's.`,
  `A Plague Drone's Rot Fly fights with hand weapons, not the Vampire Counts' AP -1 Filth-encrusted Claws.`,
  `Renegade Daemons (v1.5.2.1 draft): a Rot Fly may make all its attacks with its Venom Sting, not just one a turn.`,
  `A shooting weapon's rules no longer show in the combat steps (Irondrakes, Chameleon Skinks).`,
  `The Gyrocopter and Gyrobomber have the Dwarf Steam Gun (S3, AP -1), not the Empire one, from a Battle Builder list too.`,
  `A Dragon Mage has its dragon's Dragon Fire.`,
];
