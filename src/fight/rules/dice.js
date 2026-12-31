/**
 * Dice for a fight: where rolls come from, and amounts written with dice
 * ("D6+1", "2D3", "3+D3")
 */

/** @returns {import("../types").Dice} */
export const randomDice = () => () => Math.floor(Math.random() * 6) + 1;

/**
 * Rolls given in order (a test's)
 * @param {number[]} rolls
 * @returns {import("../types").Dice}
 */
export function fixedDice(rolls) {
  let n = 0;
  return () => {
    if (n >= rolls.length) throw new Error("out of dice");
    return rolls[n++];
  };
}

/** One part of an amount: "3", "D6", "2D3" */
const PART = /^(\d*)D([36])$|^(\d+)$/i;

/** @typedef {{ fixed: number, dice: [count: number, sides: 3 | 6][] }} Amount */

/** @type {Map<string, Amount | null>} read once each: a fight rolls thousands */
const read = new Map();

/**
 * @param {string} text
 * @returns {Amount | null} null when it isn't an amount
 */
function amountOf(text) {
  const known = read.get(text);
  if (known !== undefined) return known;
  /** @type {Amount} */
  const amount = { fixed: 0, dice: [] };
  let ok = true;
  for (const part of text.split("+")) {
    const m = part.trim().match(PART);
    if (!m) ok = false;
    else if (m[3]) amount.fixed += Number(m[3]);
    else amount.dice.push([Number(m[1] || 1), m[2] === "3" ? 3 : 6]);
  }
  read.set(text, ok ? amount : null);
  return ok ? amount : null;
}

/** @param {string} text */
export const isDiceExpr = (text) => amountOf(text) !== null;

/**
 * An amount rolled: 0 for one that can't be read ("-", "*")
 * @param {string | number} expr
 * @param {import("../types").Dice} d
 */
export function rollExpr(expr, d) {
  if (typeof expr === "number") return expr;
  const amount = amountOf(expr);
  if (!amount) return 0;
  let total = amount.fixed;
  for (const [count, sides] of amount.dice)
    for (let n = 0; n < count; n++)
      total += sides === 3 ? Math.ceil(d() / 2) : d();
  return total;
}
