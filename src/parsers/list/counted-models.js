/**
 * Models a list counts (Old World Builder's "Any model may…" options that
 * add or upgrade models: "Packmaster, Whip" ×1, "Giant Slayers" ×4, a
 * "Third Giant Wolf" per chariot). The unit's data says which profile each
 * counts (countedBy), so nothing here knows a unit by name.
 */

/**
 * The counted options that give a profile its models
 * @param {import("../../data/types").UnitProfile} line
 * @param {import("../../types").CountedOption[]} counted
 */
const countsFor = (line, counted) =>
  counted.filter((c) =>
    (line.countedBy ?? []).some((w) => c.name.toLowerCase().includes(w)),
  );

/**
 * A profile named per model ("Giant Wolves (x2)") with its counted extras:
 * "(x3)" when each model has one, else "(x2, x3 on 3)"
 * @param {import("../../data/types").UnitProfile} line
 * @param {number} base - its "(xN)"
 * @param {number} extra - how many the list adds, across the unit
 * @param {number} strength - the unit's models
 */
function perModelLine(line, base, extra, strength) {
  const each = extra / strength;
  const count = Number.isInteger(each)
    ? `(x${base + each})`
    : `(x${base}, x${base + 1} on ${extra})`;
  return { ...line, Name: line.Name.replace(`(x${base})`, count) };
}

/**
 * The unit's profiles with the models its list counts, the models they add
 * beside its own, the kit each counted option gives its profile ("Packmaster,
 * Whip": the Packmasters' Whip, on one of them) and the options it used
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 */
export function countedModelsOf(u, stats) {
  const counted = u.counted;
  /** @type {Record<string, { name: string, count: number }[]>} */
  const kit = {};
  /** @type {Set<string>} */
  const used = new Set();
  let added = 0;
  // Battle Builder lists don't count models: the profiles as they are
  if (!counted || !stats.some((l) => l.countedBy))
    return { stats, added, kit, used };
  const lines = stats.flatMap((line) => {
    if (!line.countedBy) return [line];
    const mine = countsFor(line, counted);
    for (const c of mine) used.add(c.name);
    const n = mine.reduce((sum, c) => sum + c.count, 0);
    const base = parseInt(/\(x(\d+)\)/.exec(line.Name)?.[1] ?? "", 10);
    if (base) return [n ? perModelLine(line, base, n, u.strength || 1) : line];
    if (!n) return [];
    if (line.addsModels) added += n;
    kit[line.Name] = mine.flatMap((c) => {
      const part = c.name.split(/,\s*/).slice(1).join(", ");
      return part ? [{ name: part, count: c.count }] : [];
    });
    return [{ ...line, count: n }];
  });
  // what resolveStats keeps on the array (its variant) stays
  for (const key of Object.keys(stats))
    if (!/^\d+$/.test(key))
      /** @type {any} */ (lines)[key] = /** @type {any} */ (stats)[key];
  return { stats: lines, added, kit, used };
}
