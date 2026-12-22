/**
 * Models a list counts (Old World Builder's "Any model may…" options that
 * add or upgrade models: "Packmaster, Whip" ×1, "Giant Slayers" ×4, a
 * "Third Giant Wolf" per chariot). The unit's data says which profile each
 * counts (countedBy), so nothing here knows a unit by name.
 */
import { singular, withoutBrackets } from "../../utils/kit.js";

/**
 * The counted options that give a profile its models: those naming it, in
 * whole words ("gor" names a Gor, not an Ungor), not as kit's owner
 * ("Thrusting spears for Squig Herder" are the Herders' spears)
 * @param {import("../../data/types").UnitProfile} line
 * @param {import("../../types").CountedOption[]} counted
 */
const countsFor = (line, counted) =>
  counted.filter((c) =>
    (line.countedBy ?? []).some((w) =>
      wordsOf(c.name.split(/\sfor\s/i)[0]).includes(` ${wordsOf(w).trim()} `),
    ),
  );

/**
 * A name's words, singular and space-bounded, to match whole words
 * @param {string} name
 */
const wordsOf = (name) =>
  ` ${singular(
    name
      .toLowerCase()
      .replace(/[^a-z]+/g, " ")
      .trim(),
  )} `;

/**
 * A count of one of the unit's profiles ("Royal Host Warrior": Battle
 * Builder's modelQuantities), not kit
 * @param {import("../../types").CountedOption} c
 * @param {import("../../data/types").UnitProfile[]} stats
 */
const namesProfile = (c, stats) =>
  stats.some(
    (l) => singular(l.Name.toLowerCase()) === singular(c.name.toLowerCase()),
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
 * New profile lines with what resolveStats keeps on its array (a variant)
 * @param {import("../../data/types").UnitProfile[]} lines
 * @param {import("../../data/types").UnitProfile[]} stats - as resolved
 */
function keepingExtras(lines, stats) {
  for (const key of Object.keys(stats))
    if (!/^\d+$/.test(key))
      /** @type {any} */ (lines)[key] = /** @type {any} */ (stats)[key];
  return lines;
}

/**
 * Profiles that add models, when a list gives only the unit's size: a
 * Dragon Company of 6 has 4 troopers (all but Ulther and Borri)
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {number} strength
 */
function bySize(stats, strength) {
  return stats.map((line) => {
    const base = line.baseModels ?? 0;
    if (!line.addsModels || !line.count || !base) return line;
    return {
      ...line,
      count: Math.max(line.count, strength - (base - line.count)),
    };
  });
}

/**
 * A profile name as the list's command group gives it, without its role
 * ("Master Moulder (champion)": "master moulder")
 * @param {string} name
 */
const commandName = (name) => singular(withoutBrackets(name).toLowerCase());

/**
 * Its profiles less the models the list upgraded: a Master Moulder bought
 * is one of the Packmasters, so they're one fewer (upgradeOf)
 * @param {import("../../data/types").UnitProfile[]} lines
 * @param {string[]} command - the list's command group
 */
function lessUpgraded(lines, command) {
  const bought = new Set(command.map(commandName));
  const upgraded = lines
    .filter((l) => l.upgradeOf && bought.has(commandName(l.Name)))
    .map((l) => commandName(/** @type {string} */ (l.upgradeOf)));
  if (!upgraded.length) return lines;
  return lines.flatMap((line) => {
    const fewer = upgraded.filter((n) => n === commandName(line.Name)).length;
    if (!fewer) return [line];
    if (line.count === undefined) return [];
    const count = line.count - fewer;
    return count > 0 ? [{ ...line, count }] : [];
  });
}

/**
 * The unit's profiles with the models its list counts, less those it
 * upgraded (a Master Moulder is one of the Packmasters), and the rest
 * countedOf gives
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 */
export function countedModelsOf(u, stats) {
  const counts = countedOf(u, stats);
  const lines = lessUpgraded(counts.stats, u.command ?? []);
  return lines === counts.stats
    ? counts
    : { ...counts, stats: keepingExtras(lines, counts.stats) };
}

/**
 * The unit's profiles with the models its list counts, its size (with the
 * models they add), the kit each counted option gives its profile ("Packmaster,
 * Whip": the Packmasters' Whip, on one of them) and the options it used
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 */
function countedOf(u, stats) {
  const counted = u.counted;
  /** @type {Record<string, { name: string, count: number }[]>} */
  const kit = {};
  /** @type {Set<string>} */
  const used = new Set();
  let added = 0;
  const listed = Math.max(u.strength, stats[0]?.baseModels ?? 0);
  if (!stats.some((l) => l.countedBy))
    return {
      stats,
      size: listed,
      kit,
      used,
      // not a count of one of its profiles (a Warherd's 10 Gor): models
      kitCounts: {
        counted: (u.counted ?? []).filter((c) => !namesProfile(c, stats)),
        strength: listed,
      },
    };
  // Battle Builder lists don't count models, but give the unit's size: a
  // profile that adds models has the ones the others don't take
  if (!counted)
    return {
      stats: keepingExtras(bySize(stats, u.strength), stats),
      size: listed,
      kit,
      used,
      kitCounts: { counted: [], strength: listed },
    };
  const lines = stats.flatMap((line) => {
    if (!line.countedBy) return [line];
    const mine = countsFor(line, counted);
    for (const c of mine) used.add(c.name);
    // uncounted, the list's size may be its models (a Squig Herd's Squigs)
    const n = mine.length
      ? mine.reduce((sum, c) => sum + c.count, 0)
      : line.listedModels
        ? u.strength
        : 0;
    const base = parseInt(/\(x(\d+)\)/.exec(line.Name)?.[1] ?? "", 10);
    if (base) return [n ? perModelLine(line, base, n, u.strength || 1) : line];
    // the models it always has (count), and those the list adds
    const total = (line.count ?? 0) + n;
    if (!total) return [];
    if (line.addsModels) added += n;
    kit[line.Name] = mine.flatMap((c) => {
      const part = c.name.split(/,\s*/).slice(1).join(", ");
      return part ? [{ name: part, count: c.count }] : [];
    });
    return [{ ...line, count: total }];
  });
  // a cohort is its counted models; else they're beside the list's size
  const size = stats[0]?.sizeFromCounts ? added : listed + added;
  return {
    stats: keepingExtras(lines, stats),
    size,
    kit,
    used,
    // its counts that are kit, not models, of its models
    kitCounts: {
      counted: counted.filter((c) => !used.has(c.name)),
      strength: size,
    },
  };
}

/**
 * Its detachments that are models of its own profiles (Old World Builder's
 * Primal Warherd: Gors and Ungors), as counted models with their kit named
 * for them ("Shields (Gors)"), as a Battle Builder list gives them; other
 * detachments (a Beast Pack's beasts) stay
 * @param {import("../../types").ListUnit} u
 * @param {import("../../data/types").UnitProfile[]} stats
 * @returns {import("../../types").ListUnit}
 */
export function withDetachmentsCounted(u, stats) {
  const ours = u.detachments.filter((d) =>
    stats.some(
      (l) => countsFor(l, [{ name: d.name, count: d.strength }]).length,
    ),
  );
  if (!ours.length) return u;
  return {
    ...u,
    counted: [
      ...(u.counted ?? []),
      ...ours.map((d) => ({ name: d.name, count: d.strength })),
    ],
    equipment: [
      ...u.equipment,
      ...ours.flatMap((d) =>
        d.equipment.flatMap((e) =>
          e.split(/,\s*/).map((part) => `${part} (${d.name})`),
        ),
      ),
    ],
    detachments: u.detachments.filter((d) => !ours.includes(d)),
  };
}
