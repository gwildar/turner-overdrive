/**
 * Sorcerous Ruses (tow.whfb.app, Magic: Sorcerous Ruses): what a Wizard
 * that bought one may roll before the game, each as an item it then has.
 * "Ruse: …", as an item can share a ruse's name (Spell Eater)
 */

/** What a list says it bought: a roll on the table */
export const RUSE_BOUGHT = "Sorcerous Ruse";

/**
 * Against an enemy spell, in place of a Wizardly dispel
 * @type {Omit<import("../types").MagicItem, "name" | "effect">}
 */
const AGAINST_SPELLS = {
  type: "arcane-item",
  points: 25,
  singleUse: true,
  opponentOnly: true,
  phases: ["strategy", "shooting"],
  subPhases: ["conjuration"],
};

/** How the two rolls end, less what winning does */
const VERSUS = "Lower: the spell is cast. Equal: it's dispelled. Higher:";

/**
 * The table, in the order of its D6
 * @type {import("../types").MagicItem[]}
 */
export const RUSES = [
  {
    name: "Ruse: Escapology",
    whenSlain: "then",
    type: "enchanted-item",
    points: 25,
    singleUse: true,
    effect:
      "Single use. The first time this Wizard loses its last Wound: roll a D6. On a 4+, it gets one Wound back and isn't removed.",
    phases: ["shooting", "combat"],
  },
  {
    ...AGAINST_SPELLS,
    name: "Ruse: Daemonic Assailants",
    effect: `Single use. In place of a Wizardly dispel: roll D6 + your Level against D6 + the caster's Toughness. ${VERSUS} it's dispelled, and the caster loses a Wound (no Regeneration).`,
  },
  {
    ...AGAINST_SPELLS,
    name: "Ruse: Spell Thief",
    effect: `Single use. In place of a Wizardly dispel: each rolls D6 + half their Level, rounded up. ${VERSUS} it's dispelled, and the caster can't cast it again this game.`,
  },
  {
    ...AGAINST_SPELLS,
    name: "Ruse: Duplicitous Mirror",
    effect: `Single use. In place of a Wizardly dispel: roll D6 + your Level against D6 + the caster's Initiative. ${VERSUS} it hits the caster and their unit instead.`,
  },
  {
    ...AGAINST_SPELLS,
    name: "Ruse: Magical Syphon",
    effect: `Single use. In place of a Wizardly dispel: roll 2D6 + your Level against D6 + the caster's Leadership. ${VERSUS} it's dispelled, and so is every other enemy spell in play.`,
  },
  {
    ...AGAINST_SPELLS,
    name: "Ruse: Spell Eater",
    effect:
      "Single use. In place of a Wizardly dispel: the spell is dispelled, without a roll. A perfect invocation needs a Dispel roll of a natural double 6. Then, on this Wizard's next Casting roll: roll another D6 and drop the lowest; on a double 1, you can drop one of them.",
  },
];

/** @type {import("../types").MagicItem[]} */
export default [
  {
    name: RUSE_BOUGHT,
    type: "arcane-item",
    points: 25,
    effect:
      "Just before spells are generated, roll a D6 for this Wizard's ruse, and choose it on the Spells screen.",
    phases: ["passive"],
  },
  ...RUSES,
];
