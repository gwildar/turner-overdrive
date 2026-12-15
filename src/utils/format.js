/**
 * Text for the screens: an army's slug as a name, a game's length
 */

/**
 * @param {string} slug
 * @returns {string}
 */
export function formatSlug(slug) {
  // small words stay lower-case after the first ("Kingdom of Bretonnia")
  const SMALL = new Set(["of", "the", "and", "in", "on", "a", "an", "to"]);
  return slug
    .split("-")
    .map((w, i) =>
      i > 0 && SMALL.has(w.toLowerCase())
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1),
    )
    .join(" ");
}

/**
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
