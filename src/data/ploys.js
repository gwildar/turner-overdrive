/**
 * Arcane Magic's ploys (tow.whfb.app, Magic: Arcane Magic Ploys): what 2D6
 * rolls each, how many of it a player may have (any number, without max),
 * and what it does
 */

/** How many ploys each player draws */
export const PLOYS_DRAWN = 6;

/** @type {{ roll: number, name: string, max?: number, text: string }[]} */
export const PLOYS = [
  {
    roll: 2,
    name: "Towering Conjuration",
    max: 1,
    text: "Before choosing a spell's target: ignore its range and line of sight.",
  },
  {
    roll: 3,
    name: "Unseen Assailment",
    max: 2,
    text: "Wizardly dispel: choose any of your Wizards, even out of range or in combat. Not one that is fleeing or Stupid.",
  },
  {
    roll: 4,
    name: "Duplicitous Duplication",
    max: 4,
    text: "After you cast a spell, dispelled or not: cast it again at once, at the same target or another. It's not one of the Wizard's casts for the turn.",
  },
  {
    roll: 5,
    name: "Twist of Fate",
    text: "After rolling on the Miscast table: re-roll, and keep the second result.",
  },
  {
    roll: 6,
    name: "Winds of Fortune",
    text: "Wizardly or Fated dispel: roll another D6 and drop the lowest. On a double 1, you can drop one of them.",
  },
  {
    roll: 7,
    name: "Fated Conjuration",
    text: "Re-roll a failed Casting roll or a miscast. For a Bound spell, a failed roll only.",
  },
  {
    roll: 8,
    name: "Fortuitous Intervention",
    text: "Re-roll a failed Dispel roll: Wizardly (Outclassed in the Art too) or Fated.",
  },
  {
    roll: 9,
    name: "Winds of Power",
    text: "Your Wizard's Casting roll: roll another D6 and drop the lowest. On a double 1, you can drop one of them.",
  },
  {
    roll: 10,
    name: "Unerring Confidence",
    max: 4,
    text: "After a miscast, before the Miscast table: roll twice on it and pick one.",
  },
  {
    roll: 11,
    name: "Dissolution",
    max: 2,
    text: "Wizardly or Fated dispel: it works, without a roll.",
  },
  {
    roll: 12,
    name: "Absolute Power",
    max: 1,
    text: "A natural double, not 1s, that beats the casting value: the spell is a perfect invocation. Bound spells too.",
  },
];
