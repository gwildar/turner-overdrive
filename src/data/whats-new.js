/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Lost Characteristics`,
    text: `Items and rules that change a model for the rest of the game now have a control beside its Wounds: the Armour of Dust's Toughness, the Flail of Wrecks' Initiative, the Ring of Doom, The Black Maul, Blood Armour, the Axe of Men, Sorcerer's Curse and more. The card shows the old value and the new.`,
  },
  {
    title: `Armour That Can't Be Improved`,
    text: `The army screen warns you when you paid for a shield or barding on a model whose armour can't be improved, such as the Armour of Dust or the Armour of Meteoric Iron.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `A shield no longer improves the Armour of Dust, Meteoric Iron or Silvered Steel, the Master Rune of Gromril, the Trappings of Nurgle or the Armour of Khorne.`,
  `Trappings of Nurgle: now gives its 4+ armour save.`,
  `Flail of Wrecks: has its rules text, and says that its Strength bonus and Armour Bane count only against enemies charged this turn.`,
  `The Battle March magic items have their rules text, and change the card: saves, characteristics, weapons, spell scrolls and a control for the Elixir of Power.`,
  `Thorgrim, Ungrim, Settra and Nekaph fight with their own magic weapons, and have their own armour and Ward saves. Thorgrim's armour save is 4+.`,
  `Rune of Grit, Rune of Wrath and Warrior's Rune: the card now shows their +1 Toughness, Attacks or Weapon Skill.`,
  `Crown of Kings: corrected to a Leadership test that heals a Skeleton unit in Command range.`,
  `Collar of Khorne: makes its wearer's Magic Resistance 1 better.`,
  `Vampire Counts Renegade: added Red Fury and Honour or Death.`,
];
