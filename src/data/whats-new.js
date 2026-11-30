/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Level of Wizardry`,
    text: `Each Wizard's casting bonus and Dispel range (with items like the Prayer Icon of Quenelles), on every magic step. Turn on Channelling in the game options to see each Wizard's Channelling dice when choosing spells.`,
  },
  {
    title: `Breath weapons in full`,
    text: `Every breath weapon has its Breath Weapon chip and its whole note: Briny Breath's -1 Initiative, Noxious Breath's -1 Weapon Skill and no armour saves, and the rest. No BS shown, as they hit automatically.`,
  },
  {
    title: `War Hydras and Merwyrms`,
    text: `A War Hydra's Serrated Maws attack once per Wound it has left, and on the Command step you can set its Wounds back up as its heads regrow. A Merwyrm fights with its Lashing Talons and Serpentine Tail.`,
  },
  {
    title: `Your opponent's turn, like yours`,
    text: `Their charges get the same Max Declarable Charge panel as yours (folded away), with Terror showing the Fear it causes; their Strategy Magic panel matches Movement's.`,
  },
  {
    title: `More armies, checked`,
    text: `Lists from Battle Builder and Old World Rankings for most armies now test the app, with 44 more rules given their text and Renegade draft versions taking rules away as well as adding them.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Breath weapons can't Stand & Shoot.`,
  `Hatred shows who it's against: Hatred (High Elves).`,
  `A lord with only a lance also has a hand weapon after the charge.`,
  `Goad Beast only targets monsters.`,
  `A War Hydra's regrowing heads show once.`,
  `Battle Builder points for per-model upgrades and Renegade templates.`,
];
