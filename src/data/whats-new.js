/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Abilities and spells that last`,
    text: `Record a passed Command ability (Eternal Taskmaster, My Will Be Done, Prayers…), a Start of Turn test or roll (Stupidity, Drunken…), or a lasting enchantment you cast (Oaken Shield…). It shows on the unit until it ends: the end of your turn, your next Start of Turn, or when you end it.`,
  },
  {
    title: `Leadership help on every list`,
    text: `👑 the General's Ld, 🚩 Hold Your Ground (or the Wight Banner), a helm with a Knight's Ld for peasants, and 🧌 a Troll Hag's Ld: beside each unit's Ld on combat cards, Rally Leadership and Your Units. Levies and Mercenaries get none.`,
  },
  {
    title: `Your units on your opponent's Strategy`,
    text: `Toughness, Wounds, saves, Magic Resistance and Ld for their hexes and vortices, with losses recorded right there. The Magic panel now comes first.`,
  },
  {
    title: `Who's who`,
    text: `👑 General, 🚩 BSB and ✨ Wizard marked the same way everywhere, with a coloured edge on their combat cards.`,
  },
  {
    title: `More rules on the combat cards`,
    text: `Ethereal, Flammable, Indomitable, Terror, Giant Attacks, Dark Runes and more; weapon rules as chips; the musician's 🎺 opens its rule.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Battle Builder lists keep a musician the catalog lists with a shield.`,
  `A Peasantry unit's standard isn't a trophy (no +50 VP).`,
  `The rule sheet lists every unit with the rule.`,
  `Rules named with an apostrophe (The Exile's Vow) are found.`,
  `A destroyed unit's characters go on alone, and rejoin if the losses are undone.`,
];
