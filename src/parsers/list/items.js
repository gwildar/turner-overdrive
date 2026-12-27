/**
 * Reading a list's unit, its magic items: resolved, and the characteristics
 * they (and runes) change
 */

import { resolveMagicItems, itemKey } from "../resolve.js";
import { MAGIC_ITEMS } from "../../data/magic-items.js";
import { withoutFootnote } from "../../utils/kit.js";

// by the item resolver's key: "Spear of Kurnous" is "The Spear of Kurnous"
export const MAGIC_ITEM_NAMES = new Set(
  MAGIC_ITEMS.map((i) => itemKey(i.name)),
);

/**
 * A unit's profile with its runes' changes to their wielder (Rune of Fury:
 * +1 Attacks each, to a maximum of 10): its first line, the model itself
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {[string, number][]} mods
 */
export function withRuneStats(stats, mods) {
  if (mods.length === 0 || !stats[0]) return stats;
  const first = /** @type {any} */ ({ ...stats[0] });
  for (const [stat, by] of mods) {
    const n = parseInt(first[stat], 10);
    if (!Number.isNaN(n)) first[stat] = `${Math.min(10, n + by)}`;
  }
  return [first, ...stats.slice(1)];
}

/**
 * A unit's profiles with its items' characteristic changes (Virtue of the
 * Ideal: the bearer's first line; Pledge of Annihilation: every model of the
 * unit, not its mount), to a maximum of 10. Runes are applied separately.
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {import("../../types").ResolvedMagicItem[]} items
 */
export function withItemStatMods(stats, items) {
  let out = stats;
  for (const item of items) {
    if (item.rune || !item.statMods) continue;
    const mods = Object.entries(item.statMods);
    const wholeUnit = item.type === "pledge";
    out = out.map((line, i) => {
      if (wholeUnit ? line.Ld === "-" : i !== 0) return line;
      const next = /** @type {any} */ ({ ...line });
      for (const [stat, by] of mods) {
        const n = parseInt(next[stat], 10);
        if (!Number.isNaN(n)) next[stat] = `${Math.min(10, n + by)}`;
      }
      return next;
    });
  }
  return out;
}

/**
 * A mount with its rider's items' changes to it (Daemon-Blooded Steed), to
 * a maximum of 10
 * @param {import("../../types").Mount | null | undefined} mount
 * @param {import("../../types").ResolvedMagicItem[]} items
 */
export function withMountMods(mount, items) {
  if (!mount) return null;
  const out = /** @type {any} */ ({ ...mount });
  for (const item of items)
    for (const [stat, by] of Object.entries(item.mountMods ?? {})) {
      const n = parseInt(out[stat], 10);
      if (Number.isNaN(n)) continue;
      const to = Math.min(10, n + by);
      // Movement is a number, the rest are text
      out[stat] = typeof out[stat] === "number" ? to : `${to}`;
    }
  return /** @type {import("../../types").Mount} */ (out);
}

/**
 * The unit's magic items, each with how many are carried when more than
 * one ("Obsidian Lodestone*" ×2); a command group's items are the
 * champion's (a standard's is the unit's)
 * @param {ReturnType<typeof import("./kit.js").listItemsOf>} listed
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function magicItemsOf({ items, magicItemNames, commandItems }, ruleset) {
  const bare = (/** @type {string} */ name) =>
    withoutFootnote(name).toLowerCase();
  const counts = new Map(
    items
      .filter((i) => !i.holder && (i.count ?? 1) > 1)
      .map((i) => [bare(i.name), /** @type {number} */ (i.count)]),
  );
  return resolveMagicItems(magicItemNames, ruleset).map((item) => {
    const count = counts.get(bare(item.name));
    const counted = count ? { ...item, count } : item;
    return commandItems.has(item.name.toLowerCase()) && item.type !== "banner"
      ? { ...counted, championOnly: true }
      : counted;
  });
}
