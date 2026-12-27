// missing-facts.mjs — what a rule's official text says that the app's own
// wording of it doesn't: its numbers, and the phrases that limit or change
// what it does. A lead to check by eye, not proof of a mistake

/** Phrases that matter: in the official text, and how ours may say them */
const PHRASES = [
  {
    name: "single use",
    says: /\bsingle use\b|once per (game|battle)/i,
    ours: /single use|once per (game|battle)|one use/i,
  },
  {
    name: "once per turn/phase/round",
    says: /once per (turn|phase|round)/i,
    ours: /once (per|a|each) (turn|phase|round)/i,
  },
  {
    name: "remainder of the game",
    says: /(remainder|rest) of the (game|battle)|permanent/i,
    ours: /(remainder|rest) of the (game|battle)|for the (game|battle)|permanent|this game/i,
  },
  {
    name: "can't be improved or modified",
    says: /(cannot|can never|may not) be (improved|modified|increased)/i,
    ours: /(can't|cannot|can never|may not|never) be (improved|modified|increased)|unmodified/i,
  },
  {
    name: "maximum",
    says: /to a maximum|maximum of/i,
    ours: /\bmax/i,
  },
  {
    name: "minimum",
    says: /to a minimum|minimum of/i,
    ours: /\bmin/i,
  },
  {
    name: "only against / only applies",
    says: /only (against|appl)|applies only|only when|only if/i,
    ours: /\bonly\b/i,
  },
  {
    name: "charged",
    says: /\bcharg(ed|es|ing)\b/i,
    ours: /charg/i,
  },
  {
    name: "troop type only",
    says: /models whose troop type is|troop type is [^.]{0,60} only/i,
    ours: /only|infantry|cavalry|chariot|monster/i,
  },
  {
    name: "not cumulative",
    says: /not cumulative|(cannot|can't) be combined/i,
    ours: /not cumulative|don't add|doesn't add|doesn't stack|(cannot|can't) be combined|highest|best/i,
  },
  {
    name: "no armour save",
    says: /no armour sav|armour saves? (is|are) (not )?(permitted|allowed)/i,
    ours: /(no|without|ignores?) (any )?(armour|save)|(cannot|can't) (make|take) armour saves|armour saves? (is|are|not)/i,
  },
  {
    name: "Leadership test",
    says: /leadership test/i,
    ours: /leadership|\bld\b/i,
  },
  {
    name: "re-roll",
    says: /re-?roll/i,
    ours: /re-?roll/i,
  },
];

const numbers = (/** @type {string} */ text) =>
  new Set((text.match(/\d*D\d+|\d+/gi) ?? []).map((n) => n.toUpperCase()));

/**
 * @param {string} official
 * @param {string} ours
 * @returns {{ numbers: string[], phrases: string[] }}
 */
export function missingFacts(official, ours) {
  const has = numbers(ours);
  return {
    numbers: [...numbers(official)].filter((n) => !has.has(n)),
    phrases: PHRASES.filter(
      ({ says, ours: said }) => says.test(official) && !said.test(ours),
    ).map(({ name }) => name),
  };
}

/** The fields of an entry that are only words, or say when it's shown */
const WORDS = new Set(
  "id name displayName aliases type points effect description notes label phases subPhases yourTurnOnly yourTurnPhases opponentOnly singleUse source army fromMount".split(
    " ",
  ),
);

const CHARACTERISTIC =
  /movement|(weapon|ballistic) skill|strength|toughness|wounds? char|initiative|attacks char|leadership|armour value/i;

/** "+1 modifier to its Toughness", "improves their armour value by 1" */
const CHANGE = new RegExp(
  `([+-] ?[\\dD]+ modifier to|improves?|reduces?) (its|their|his|her) (${CHARACTERISTIC.source})`,
  "i",
);

/**
 * What the official text makes the app work out, that this entry only
 * says: a change for the rest of the game with nothing to record it, or a
 * change to a characteristic with no data at all
 * @param {string} official
 * @param {any} entry - the app's item or rule
 * @returns {string[]}
 */
export function onlySaid(official, entry) {
  const lasting =
    /(remainder|rest) of the (game|battle)|permanent/i.test(official) &&
    CHARACTERISTIC.test(official) &&
    !entry.tracks;
  const changes =
    CHANGE.test(official) && Object.keys(entry).every((k) => WORDS.has(k));
  return [
    ...(lasting ? ["lasts for the game, not recorded"] : []),
    ...(changes ? ["changes a characteristic, only in words"] : []),
  ];
}
