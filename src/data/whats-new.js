/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Rules From the Rules`,
    text: `A unit's special rules, lores and Wizard levels now come from the rules for the version you play (legacy, Renegade v1.5 or a Renegade draft), not from the list builder's copy. Your list says which units, options and kit you took; the app gives them their rules. Units whose list left rules out now have them (an Orc Mob's Furious Charge, a Primal Warherd's rules).`,
  },
  {
    title: `Chaos Rewards`,
    text: `Narrative play: on the Deployment screen, tap the Chaos Reward each roll gave your Champions and Chieftains of Ruin (3 rolls, plus those your list bought). Their profile, combat card and reminders change for the game.`,
  },
  {
    title: `Function Over Form, Knightly Orders and More`,
    text: `Dwarfs: Function Over Form, with the rulebook's cannon and fire thrower. Empire Knightly Orders and Marks of Chaos give their rules. Rules that change a characteristic change the profile. The Blessed Triptych, the Darkforged Weapon's roll and the Blood of Hashut have their reminders, and Kinbands of Cavaroc give +1 Movement.`,
  },
  {
    title: `Detachments Shoot`,
    text: `A detachment's shooting weapons (a Skaven Weapon Team's, a Packmaster's) show in the Shooting phase.`,
  },
  {
    title: `Lizardmen Draft v1.5.2.2`,
    text: `The Renegade Lizardmen draft v1.5.2.2: its units, options, points and Disciplines.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `Renegade drafts: Skaven Weapon Teams are Skirmishers, Packmasters and Master Moulders count as the draft has them, and Plague Monks are a Regimental Unit. Vampire Counts Skeleton and Grave Guard Warriors may take Implacable Defence, and the Vampire Lord and Thrall have Accursed Weapons. Rules the drafts give units that were missing are there (a Hunter's Ogre Club and Vanguard, Nurglings' Scouts).`,
  `Dark Elves draft: the Cold One Knights' Cold Ones have Close Order. The War Hydra regrows heads in the draft only, as the draft gives it.`,
  `Bretonnia: the Crusader's Vow replaces the Knight's Vow. Pegasus Knights no longer have Lance Formation (FAQ).`,
  `Beastmen: Old World Builder's Sons of Ghorros gives the Centigors their upgrade, and Ghorros Warhoof no longer takes it. The Herdstone's five rules each show in their own phase.`,
  `Wood Elves: Orion's and his Hounds' rules, on every profile. A Shadowdancer in a Host of Talsyn knows the Lore of the Wilds.`,
  `Options that change a unit's formation replace the old one (Chaos Marauders with Open Order lose Close Order). A Beast Pack's animals keep their own rules.`,
  `Battle Builder lists: a Weapon Team is its host's detachment, and an option's weapons come from its name. Old World Builder lists: the choice inside an option group (a Mark of Khorne, Open Order) and the army's lores are read.`,
  `Rules some of a unit's models have say which ("Furious Charge (Riders only)"). Warpstone Weapons is never a mount's. Monstrous Ranks is a Renegade v1.5 rule only.`,
  `The Chimera has Stomp Attacks (D3), the Scout Gyrocopter Dispersed Formation, the Brotherhood of Grimnir Deathblow, and Slayers Furious Charge. Poisoned Attacks (javelins only) poisons the javelins.`,
];
