/**
 * Reading a list's unit, its magic items: resolved, and the characteristics
 * they (and runes) change
 */

import { resolveMagicItems, itemKey } from "../resolve.js";
import { MAGIC_ITEMS } from "../../data/magic-items.js";
import { withoutFootnote } from "../../utils/kit.js";
import { championLines, isBigMount } from "../mounts.js";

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
 * Whose lines an item changes: a pledge's, every model of the unit (its
 * mounts too for Movement); its champion's, the champion; any
 * other, its bearer, the first line
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {import("../../types").ResolvedMagicItem} item
 * @returns {(line: import("../../data/types").UnitProfile, stat: string) => boolean}
 */
function linesChangedBy(stats, item) {
  if (item.type === "pledge")
    return (line, stat) => line.Ld !== "-" || stat === "M";
  if (!item.championOnly) return (line) => line === stats[0];
  // more than one: the list's item doesn't say whose it is
  const champions = championLines(stats);
  return (line) => champions.length === 1 && line === champions[0];
}

/**
 * A unit's profiles with its items' characteristic changes (Virtue of the
 * Ideal, Rune of Fortitude for each one), from 1 to 10. A weapon's and an
 * engineer's runes are applied separately, and a banner's during the game
 * (core/rules/banners.js): it may be lost, or its bearer join a unit.
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {import("../../types").ResolvedMagicItem[]} items
 * @param {import("../../types").Mount | null} [mount] - its bearer's
 */
export function withItemStatMods(stats, items, mount = null) {
  /** @type {any[]} */
  const out = stats.map((line) => ({ ...line }));
  for (const item of items) {
    if (item.rune || item.type === "banner") continue;
    const changes = linesChangedBy(stats, item);
    const mods = [
      ...Object.entries(item.statMods ?? {}),
      ...(isBigMount(mount)
        ? []
        : Object.entries(item.footOrCavalryStatMods ?? {})),
    ];
    for (const [stat, by] of mods)
      stats.forEach((line, i) => {
        const n = parseInt(out[i][stat], 10);
        if (Number.isNaN(n) || !changes(line, stat)) return;
        out[i][stat] =
          `${Math.max(1, Math.min(10, n + by * (item.count ?? 1)))}`;
      });
  }
  return out;
}

/**
 * A mount with the changes its rider's items (Daemon-Blooded Steed) and its
 * own rules (Two Heads) make to it, to a maximum of 10
 * @param {import("../../types").Mount | null | undefined} mount
 * @param {{ mountMods?: import("../../data/types").MagicItem["mountMods"] }[]} sources
 */
export function withMountMods(mount, sources) {
  if (!mount) return null;
  const out = /** @type {any} */ ({ ...mount });
  for (const { mountMods } of sources)
    for (const [stat, by] of Object.entries(mountMods ?? {})) {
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
