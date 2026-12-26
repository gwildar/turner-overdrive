/**
 * Command-step abilities whose effect lasts beyond the step: what each
 * gives once its Leadership test is passed, who it affects and until when.
 * The app records them on the Command step and reminds you on later steps.
 *
 * target: "self" - the character and its mount (wholeUnit: and the unit it
 *           has joined)
 *         "other" - one friendly unit the player picks
 *         "area" - friendly units within a range (shown on the bearer)
 * until:  "turn" - the end of this turn
 *         "next-start" - your next Start of Turn
 *
 * test:   "failed" - recorded when the test is failed (Stupidity), not
 *         passed
 *
 * @typedef {{ target: "self" | "other" | "area",
 *   until: "turn" | "next-start" | "moves",
 *   effect?: string, moves?: true, wholeUnit?: true,
 *   choices?: ([string, string] | [string, string, { moves?: true, wholeUnit?: true }])[],
 *   test?: "failed" | "used", asleep?: boolean, targets?: "monster" }} Buff
 * targets: "monster" - only monstrous creatures and behemoths (and models
 *         riding one) may be picked
 */

/** @type {Record<string, Buff>} rule id → buff */
export const COMMAND_BUFFS = {
  "eternal taskmaster": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    effect: "+1 Attack (Extra Attacks) and Hatred (all enemies)",
  },
  "infernal taskmaster": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    effect: "+1 Attack (Extra Attacks) and Hatred (all enemies)",
  },
  "waaagh!": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    effect: "Re-roll To Hit rolls of 1; +1 combat result (Orc units only)",
  },
  "prayer of the damned": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    effect:
      "6+ Ward (5+ against wounds in combat from Fear- or Terror-causing enemies)",
  },
  "butcher's cauldron": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    effect: "Regeneration (5+)",
  },
  "spectral coach": {
    moves: true,
    target: "self",
    until: "next-start",
    effect: "Incorporeal: Ethereal and Fly (10); no Impact Hits",
  },
  "my will be done": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    choices: [
      ["Forward to Glory!", "+D3 Movement", { moves: true }],
      ["My Worthy Champions!", "+1 Weapon Skill"],
      ["Strike like the Cobra!", "+D3 Initiative"],
    ],
  },
  "honour thy king": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    choices: [
      ["Hasty Advance", "+1 Movement (max 10)", { moves: true }],
      [
        "Finest Warriors",
        "Re-roll To Hit rolls of a natural 1 in the Combat phase of your turn",
      ],
      ["Swiftest Swords", "+D3 Initiative (max 10)"],
    ],
  },
  // Soulfire's hits are at once: nothing to remember
  "prayers of sigmar": {
    target: "self",
    until: "next-start",
    choices: [
      [
        "Hammer of Sigmar",
        "Re-roll To Hit and To Wound 1s in combat; also one friendly unit in Command range",
      ],
      [
        "Shield of Faith",
        "5+ Ward in the Shooting phase; also one friendly unit in Command range",
      ],
    ],
  },
  "prayers of ulric": {
    target: "self",
    until: "next-start",
    choices: [
      [
        "Battle Howl",
        "May add +D3 to Charge rolls; also one friendly unit in Command range (infantry and cavalry only)",
        { moves: true },
      ],
      [
        "Winter's Chill",
        "Enemies attacking them in combat re-roll To Hit 6s",
        { wholeUnit: true },
      ],
      ["Wrath of Winter", "Multiple Wounds (2)", { wholeUnit: true }],
    ],
  },
  "discipline of the dragon": {
    target: "area",
    until: "next-start",
    choices: [
      ["Defiance of the Dragon", 'Stubborn, Cathayan units within 12"'],
      [
        "Strength of the Everlasting Empire",
        "Can't be wounded on a 2, Cathayan units within 12\"",
      ],
      [
        "Fury of the Falling Blade",
        '+1 Movement; re-roll Charge, Flee and Pursuit, Cathayan units within 12"',
        { moves: true },
      ],
    ],
  },
  // the Renegade version is a Leadership test here; the core one is a
  // bound spell, recorded from the Magic panel like other enchantments
  "blessings of khaine-renegade": {
    target: "self",
    until: "next-start",
    choices: [
      [
        "Fury of Khaine",
        "Extra Attacks (1); also one friendly Death Hag, Khainite Assassin, Witch Elf or Har Ganeth unit in Command range",
      ],
      [
        "Strength of Khaine",
        "Cleaving Blow; also one friendly Death Hag, Khainite Assassin, Witch Elf or Har Ganeth unit in Command range",
      ],
      [
        "Bloodshield of Khaine",
        "5+ Ward save; also one friendly Death Hag, Khainite Assassin, Witch Elf or Har Ganeth unit in Command range",
      ],
    ],
  },
  // the final Renegade versions of the two (v1.5.3.2.1)
  "blessings of khaine-v1.5.3.2.1": {
    target: "self",
    until: "next-start",
    choices: [
      [
        "Fury of Khaine",
        'Extra Attacks (+1); also one friendly Khainite character or unit within 12"',
      ],
      [
        "Strength of Khaine",
        'Cleaving Blow; also one friendly Khainite character or unit within 12"',
      ],
      [
        "Bloodshield of Khaine",
        '5+ Ward save; also one friendly Khainite character or unit within 12"',
      ],
    ],
  },
  "butcher's cauldron-v1.5.3.2.1": {
    wholeUnit: true,
    target: "self",
    until: "next-start",
    choices: [
      ["Hatred (all enemies)", "Hatred (all enemies)"],
      ["Regeneration (5+)", "Regeneration (5+)"],
      ["Stubborn", "Stubborn"],
    ],
  },
  // Entrenched until the unit moves: ended by hand (✕)
  "dig in!": {
    wholeUnit: true,
    target: "self",
    until: "moves",
    effect:
      "Entrenched: behind partial cover and defending a low linear obstacle",
  },
  "primeval roar": {
    moves: true,
    target: "area",
    until: "turn",
    effect: 'Furious Charge for friendly Lizardmen units within 7"',
  },
  "goad beast": {
    target: "other",
    // a monstrous creature or behemoth, or a model riding one (the
    // Beastmaster's own mount too); not a chariot or howdah
    targets: "monster",
    until: "turn",
    effect: "+D3 Attacks (max 10)",
  },
  "immortal overseer": {
    target: "other",
    until: "next-start",
    effect: "+D3 Initiative (max 10)",
  },
  "relentless march": {
    moves: true,
    target: "other",
    until: "turn",
    effect: "+D3 Movement (max 10)",
  },
  "stone shaper": {
    target: "other",
    until: "turn",
    effect: "Regeneration save improves by 1",
  },
};

/**
 * Start of Turn: tests and rolls whose result lasts (a failed Stupidity
 * test, a Drunken roll), recorded there and shown on the unit
 * @type {Record<string, Buff>}
 */
export const START_OF_TURN_ROLLS = {
  stupidity: {
    wholeUnit: true,
    moves: true,
    target: "self",
    until: "next-start",
    test: "failed",
    effect: "Can't move, shoot, cast or dispel; must Hold if charged",
  },
  "wilful beast": {
    target: "self",
    until: "next-start",
    test: "failed",
    effect: "The mount has Frenzy (not the rider; no +1 Attack for the rider)",
  },
  "spirit of galrauch": {
    moves: true,
    target: "self",
    until: "next-start",
    test: "failed",
    effect:
      "Wizard Level 1 (one spell a turn) and Random Movement (2D6); in combat D3 of his attacks hit himself",
  },
  "indiscriminate hunger": {
    target: "self",
    until: "turn",
    test: "failed",
    effect:
      "Attacks the nearest friendly unit this turn instead of the nearest enemy",
  },
  "guardian of the sacred sites": {
    moves: true,
    target: "self",
    until: "turn",
    test: "failed",
    asleep: true,
    effect: "Stays asleep: no placement at Compulsory Moves",
  },
  drunken: {
    target: "self",
    until: "next-start",
    choices: [
      ["Unsteady (1)", "Random Movement, Movement D6+2", { moves: true }],
      ["Belligerent Drunks (6)", "Frenzy"],
    ],
  },
  "the elemental winds": {
    target: "area",
    until: "turn",
    choices: [
      [
        "Winds of Yang (3-4)",
        'Lore of Yang Wizards: +3" range for Dispel and Enchantment spells; Will of the Dragons: +1 M or +1 I',
      ],
      [
        "Winds of Yin (5-6)",
        'Lore of Yin Wizards: +3" range for Hex and Magic Missile spells; Will of the Dragons: +1 WS or +1 Ld',
      ],
    ],
  },
};

/**
 * Items used on the Command step whose effect lasts until your next Start
 * of Turn (from their text): the bearer's rows on the Command step
 * @param {import("../types").Unit} unit
 * @returns {[string, Buff][]}
 */
export function itemBuffs(unit) {
  return (unit.magicItems || [])
    .filter(
      (i) =>
        i?.effect &&
        /command sub-phase/i.test(i.effect) &&
        /until (your|the) next start of turn/i.test(i.effect),
    )
    .map((i) => [
      i.name,
      {
        target: "self",
        until: "next-start",
        test: "used",
        moves: i.moves,
        ...(/(their|its) unit|unit they have joined/i.test(i.effect)
          ? { wholeUnit: true }
          : {}),
        effect: i.effect
          .replace(/^\s*single use\.\s*/i, "")
          .replace(/^[^.]*?\bduring the command sub-phase,?\s*/i, "")
          .replace(/^\w/, (c) => c.toUpperCase()),
      },
    ]);
}
