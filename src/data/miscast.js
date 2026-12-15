/**
 * The Miscast tables (rulebook, Magic: Miscasts)
 */

const MISCAST_ROWS = [
  {
    roll: "2–4",
    result: "Dimensional Cascade",
    effect:
      'Centre a 5" blast template over the Wizard. All models underneath suffer Strength 10 hits with AP −4.',
  },
  {
    roll: "5–6",
    result: "Calamitous Detonation",
    effect:
      'Centre a 3" blast template over the Wizard. All models underneath suffer Strength 6 hits with AP −2.',
  },
  {
    roll: "7",
    result: "Careless Conjuration",
    effect: "The Wizard takes a Strength 4 hit with AP −1.",
  },
  {
    roll: "8–9",
    result: "Barely Controlled Power",
    effect:
      "Spell casts, but the Wizard cannot cast any more spells for the remainder of the current turn.",
  },
  {
    roll: "10–12",
    result: "Power Drain",
    effect:
      "Spell casts, but you cannot attempt to cast any more spells for the remainder of the current turn.",
  },
];

// Disastrous Miscast table (tow.whfb.app, Magic: Disastrous Miscasts). Used
// instead of the Miscast table with Channelling or Arcane Magic, or by
// agreement ("The Perils of Magic") — enabled in Scenario Setup.
const DISASTROUS_MISCAST_ROWS = [
  {
    roll: "2–3",
    result: "A Tear in Reality",
    effect:
      "Roll a Scatter dice. Arrow: flame template, narrow end on the Wizard, wide end in the arrow's direction. Hit: 5\" blast template centred on the Wizard. Every model underneath except the Wizard (friend or foe) risks a S10 AP −4 hit. Then the Wizard is reduced to zero Wounds and removed.",
  },
  {
    roll: "4–5",
    result: "Ethereal Tornado",
    effect:
      'Centre a 5" blast template over the Wizard: every model underneath (friend or foe) risks a S8 AP −3 hit. The Wizard cannot cast any more spells this turn.',
  },
  {
    roll: "6–7",
    result: "Calamitous Detonation",
    effect:
      'Centre a 3" blast template over the Wizard: every model underneath (friend or foe) risks a S6 AP −2 hit.',
  },
  {
    roll: "8–9",
    result: "Backlash",
    effect:
      "The Wizard takes a S4 AP −1 hit and is Bewildered for the rest of the game: −1 to Casting and Dispel rolls (−2 if Bewildered again, and so on).",
  },
  {
    roll: "10–11",
    result: "Magical Fulcrum",
    effect:
      "The Wizard (and their unit) Gives Ground directly away from the nearest enemy and becomes Bewildered. If they can't Give Ground, the Wizard takes a S6 AP −2 hit instead.",
  },
  {
    roll: "12",
    result: "The Price of Power",
    effect:
      "The spell is cast with a perfect invocation, but the Wizard loses a Level of Magic and forgets the spell for the rest of the game. You cannot cast any more spells this turn.",
  },
];

/** @type {{ miscast: import("../types").RulesTable, disastrous: import("../types").RulesTable }} */
export const MISCAST_TABLES = {
  miscast: { name: "Miscast Table", dice: "2D6", rows: MISCAST_ROWS },
  disastrous: {
    name: "Disastrous Miscast Table",
    dice: "2D6",
    rows: DISASTROUS_MISCAST_ROWS,
  },
};
