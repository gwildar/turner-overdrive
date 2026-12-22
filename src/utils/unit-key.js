/**
 * Which unit a list's unit is: its id starts with the unit's key, before
 * what makes it unique ("gor-herd.abc123")
 */

/**
 * A unit's key: "gor-herd.abc123" → "gor-herd"
 * @param {{ id: string }} unit
 */
export const unitKey = (unit) => unit.id.split(".")[0];

/**
 * Whether a unit is the one the rules data names: its key, singular or
 * plural (Battle Builder's is often plural: "gor-herds"), or a list's
 * Renegade id for it ("clanrats-renegade")
 * @param {{ id: string }} unit
 * @param {string} key - e.g. "gor-herd"
 */
export function isUnit(unit, key) {
  const own = unitKey(unit);
  return [own, own.replace(/-renegade$/, "")].some(
    (k) => k === key || k === `${key}s` || k.replace(/s$/, "") === key,
  );
}
