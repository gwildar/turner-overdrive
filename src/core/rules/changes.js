/**
 * A characteristic once something has changed it: a spell, a tracked item,
 * a banner
 */

/**
 * A characteristic with a bonus: "4" is "5", "2+1" is "3+1", a roll
 * has it added ("D6" is "D6+1"). None ("-", "?", 0) stays as it is, and so
 * does one already at the highest it may go. Taken from, it's 1 at least
 * @template T
 * @param {T} value
 * @param {number} by
 * @param {number} max
 * @returns {T | string}
 */
export function raise(value, by, max) {
  if (!by) return value;
  const text = String(value ?? "");
  if (/^\d*D\d/.test(text)) return `${text}${by > 0 ? "+" : ""}${by}`;
  const n = parseInt(text);
  if (!n || (by > 0 && n >= max)) return value;
  return `${Math.max(1, Math.min(n + by, max))}${text.slice(String(n).length)}`;
}

/**
 * A characteristic with every change to it
 * @template T
 * @param {T} value
 * @param {import("../../data/types").SpellChange[]} changes
 * @param {"m" | "ws" | "s" | "t" | "i" | "a" | "ld"} key
 * @returns {T | string}
 */
export const raised = (value, changes, key) =>
  changes.reduce(
    (/** @type {T | string} */ v, c) => raise(v, c[key] ?? 0, c.max ?? 10),
    value,
  );
