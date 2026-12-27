/**
 * The controls that record what changes a unit for the rest of the game: a
 * − + for what can happen again, a button for what happens once. Bound by
 * bindFormationControls (src/steps/views/formation-controls.js)
 */

/**
 * A caster's, for what happens when it casts (the Ring of Doom), as a band
 * on the Magic panel
 * @param {string} unitId
 * @param {import("../types").Tracked[]} tracked
 * @returns {import("../../widgets/types").Band[]}
 */
export function castingBand(unitId, tracked) {
  const casting = tracked.filter(({ tracks }) => tracks.casting);
  if (!casting.length) return [];
  return [{ kind: "controls", ...trackedControls(unitId, casting), lines: [] }];
}

/** The most a − + counts to */
const MOST = 9;

/**
 * @param {string} unitId
 * @param {import("../types").Tracked[]} tracked
 * @returns {{ counters: import("../../widgets/types").Counter[], controls: import("../../widgets/types").Control[] }}
 */
export function trackedControls(unitId, tracked) {
  const shown = tracked.filter(({ tracks }) => !tracks.fromWounds);
  /** Its button's hooks: the count it sets @param {string} key @param {number} n */
  const sets = (key, n) => ({
    trackedUnit: unitId,
    trackedKey: key,
    count: String(Math.max(0, Math.min(MOST, n))),
  });
  return {
    counters: shown
      .filter(({ tracks }) => !tracks.once)
      .map(({ key, name, count, tracks }) => ({
        label: `${name}: ${tracks.label}`,
        value: count,
        minus: sets(key, count - 1),
        plus: sets(key, count + 1),
        aria: { minus: `${name}: one fewer`, plus: `${name}: one more` },
      })),
    controls: shown
      .filter(({ tracks }) => tracks.once)
      .map(({ key, name, count, tracks }) => ({
        label: name,
        data: sets(key, count ? 0 : 1),
        pressed: count > 0,
        look: /** @type {const} */ ("good"),
        title: tracks.label,
      })),
  };
}
