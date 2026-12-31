/** How the rules site's units match the app's, and reading their base sizes */

/** Comparison key for names: lowercase, no accents or apostrophes. */
export const key = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// Site slugs that the app stores under a different key.
const UNIT_KEY_ALIASES = {
  "great-cannon": "great-cannon-empire",
  mortar: "mortar-empire",
  "bolt-thrower": "bolt-thrower-dwarfs",
  cannon: "cannon-dwarfs",
  "treemen-ancient": "treeman-ancient",
  "warhorse-realms-of-men": "warhorse",
  "great-eagle-mount": "great-eagle",
  "orion-the-king-in-the-woods": "orion",
};

/**
 * The app's key for a site unit's slug, if the app has the unit
 * @param {Record<string, unknown>} units - UNIT_STATS
 */
export function unitKeysIn(units) {
  const keys = new Map(Object.keys(units).map((k) => [key(k), k]));
  return (/** @type {string} */ slug) =>
    keys.get(key(UNIT_KEY_ALIASES[slug] ?? slug));
}

/** Those with a unit who aren't its own models */
const ATTENDANTS = /crew|handlers|keeper/i;

/**
 * A unit's base, [front, depth] in mm: the smallest where several are
 * allowed, and the machine's or beast's, not its crew's
 * @param {string | null | undefined} text - "50 x 75 mm (min), …"
 * @returns {[number, number] | null}
 */
export function baseSizeOf(text) {
  const round = text?.match(/(\d+) mm \(round/)?.[1];
  if (round) return [Number(round), Number(round)];
  const sizes = [
    ...(text ?? "").matchAll(/(\d+) x (\d+)(?: ?mm)?(?: \(([^)]*)\))?/g),
  ];
  const size = sizes.find((m) => !ATTENDANTS.test(m[3] ?? "")) ?? sizes[0];
  return size ? [Number(size[1]), Number(size[2])] : null;
}
