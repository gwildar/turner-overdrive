/**
 * Dwarf runes: not weapons themselves, but inscribed on one. Weapon runes go
 * on a hand weapon or great weapon, which becomes a magic weapon with
 * Magical Attacks; Engineers' weapon runes go on a crossbow or handgun.
 * What each rune does is data on its item (`rune`, `runeMod`, `statMods`).
 */

import { withParsedRules } from "./weapon-rules.js";

/**
 * How many of each rune a list gives (Old World Builder's `amount`, or the
 * rune named again), keyed by name without a footnote mark ("Rune of Fury*")
 * @param {import("../types").ListItem[]} items
 */
function runeCounts(items) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const i of items) {
    const key = i.name.replace(/\*+$/, "").trim().toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + (i.count ?? 1));
  }
  return counts;
}

/** "S" plus n: "S+1", "S+3"; a fixed Strength ("4") plus n */
function addStrength(/** @type {string} */ s, /** @type {number} */ n) {
  if (!n) return s;
  if (/^\d+$/.test(s)) return `${parseInt(s, 10) + n}`;
  const m = s.match(/^S([+-]\d+)?$/);
  if (!m) return s;
  const total = parseInt(m[1] ?? "0", 10) + n;
  return total === 0 ? "S" : `S${total > 0 ? "+" : ""}${total}`;
}

/** an AP ("—", "-1") improved by n (n is negative: -1 is one better) */
function addAp(/** @type {string} */ ap, /** @type {number} */ n) {
  if (!n) return ap;
  const base = /^-?\d+$/.test(ap) ? parseInt(ap, 10) : 0;
  return `${base + n}`;
}

/**
 * A rune's name with how many are inscribed: "Rune of Fury ×2"
 * @param {{ item: import("../types").ResolvedMagicItem, n: number }} r
 */
const label = ({ item, n }) => (n > 1 ? `${item.name} ×${n}` : item.name);

/**
 * The weapon a rune changes, with its runes: the rules they add, and the
 * text of those the card can't show as a number
 * @param {any} base
 * @param {{ item: import("../types").ResolvedMagicItem, n: number }[]} runes
 */
function inscribe(base, runes) {
  let { s, ap } = base;
  const rules = [...(base.rules ?? [])];
  for (const { item, n } of runes) {
    s = addStrength(s, (item.runeMod?.s ?? 0) * n);
    ap = addAp(ap, (item.runeMod?.ap ?? 0) * n);
    rules.push(...(item.runeMod?.rules ?? []));
  }
  const notes = runes
    .filter(({ item }) => !item.runeMod && !item.statMods && !item.ranged)
    .map(({ item }) => `${item.name}: ${item.effect}`);
  return withParsedRules({
    ...base,
    name: `Runic ${base.name}`,
    s,
    ap,
    rules: [
      ...new Set(["Magical Attacks", ...rules]),
      `Runes: ${runes.map(label).join(", ")}.`,
      ...notes,
    ],
    magical: true,
  });
}

/**
 * What a set of runes does: the wielder's characteristic changes, and its
 * weapon (great weapon, else hand weapon) with them inscribed
 * @param {{ item: import("../types").ResolvedMagicItem, n: number }[]} runes
 * @param {any[]} weapons - the model's weapons, before runes
 */
function weaponRunesOn(runes, weapons) {
  /** @type {[string, number][]} */
  const statMods = runes.flatMap(({ item, n }) =>
    Object.entries(item.statMods ?? {}).map(
      ([stat, by]) => /** @type {[string, number]} */ ([stat, by * n]),
    ),
  );
  const weaponRunes = runes.filter((r) => r.item.rune === "weapon");
  const base =
    weapons.find((w) => w.name === "Great Weapon") ??
    weapons.find((w) => w.name === "Hand Weapon");
  return {
    statMods,
    weapons: weaponRunes.length && base ? [inscribe(base, weaponRunes)] : null,
  };
}

/**
 * A unit's weapons and characteristics with its runes: its own, and its
 * champion's (an Ironbeard's runes are the Ironbeard's alone)
 * @param {{
 *   items: import("../types").ListItem[],
 *   magicItems: import("../types").ResolvedMagicItem[],
 *   weapons: any[],
 *   shootingWeapons: any[],
 * }} unit
 * @returns {{ weapons: any[], shootingWeapons: any[], statMods: [string, number][], champion: { statMods: [string, number][], weapons: any[] | null } | null }}
 */
export function applyRunes({ items, magicItems, weapons, shootingWeapons }) {
  const counts = runeCounts(items);
  /** @param {boolean} champion */
  const runesOf = (champion) =>
    magicItems
      .filter((i) => i.rune && Boolean(i.championOnly) === champion)
      .map((item) => ({
        item,
        n: counts.get(item.name.toLowerCase()) ?? 1,
      }));
  const runes = runesOf(false);
  const championRunes = runesOf(true);
  // a champion's: its weapon and characteristics, and a thrown weapon (the
  // Master Rune of Flight) among the unit's, marked as the champion's
  const champion = championRunes.length
    ? weaponRunesOn(championRunes, weapons)
    : null;
  const thrown = championRunes
    .filter(({ item }) => item.ranged)
    .map(({ item }) => ({
      name: item.name,
      ...item.ranged,
      rules: [...(item.ranged?.rules ?? []), item.effect],
      magical: true,
      attacks: null,
      crewName: "champion",
    }))
    .map(withParsedRules);
  shootingWeapons = [
    ...shootingWeapons.filter((w) => !thrown.some((t) => t.name === w.name)),
    ...thrown,
  ];
  if (runes.length === 0)
    return { weapons, shootingWeapons, statMods: [], champion };

  // the wielder's characteristics (Rune of Fury: +1 Attacks each), and
  // its weapon: a magic weapon, so its only weapon in combat
  const own = weaponRunesOn(runes, weapons);
  const statMods = own.statMods;
  const runicWeapons = own.weapons ?? weapons;

  // Engineers' runes: on its crossbow or handgun
  const engineerRunes = runes.filter((r) => r.item.rune === "engineer");
  const runicShooting = engineerRunes.length
    ? shootingWeapons.map((w) =>
        /crossbow|handgun/i.test(w.name) ? inscribe(w, engineerRunes) : w,
      )
    : shootingWeapons;

  return {
    weapons: runicWeapons,
    shootingWeapons: runicShooting,
    statMods,
    champion,
  };
}
