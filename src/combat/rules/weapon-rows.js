/**
 * A model's weapons as rows: S and AP (with modifiers), the Attacks shared out between them, a mount's own, and the names a card already shows
 */
import { ruleKey } from "../../utils/rules.js";
import { HAND_WEAPON } from "../../parsers/fighter-weapons.js";
import { applyApMod } from "../../parsers/weapons.js";
import {
  buildMountWeaponTags,
  weaponPoisonTags,
  mergeTagParts,
} from "./combat-data.js";

/**
 * @param {string} baseS
 * @param {string} weaponS
 * @returns {string}
 */
function mergeStrength(baseS, weaponS) {
  if (!weaponS || weaponS === "S") return `${baseS}`;
  const mod = weaponS.match(/^S([+-]\d+)$/);
  if (mod) return `${parseInt(baseS) + parseInt(mod[1])}`;
  // a dice bonus (a Daemonsword's S+D3): the model's S, plus the dice
  const dice = weaponS.match(/^S(\+D\d+)$/);
  if (dice && /^\d+$/.test(`${baseS}`)) return `${baseS}${dice[1]}`;
  return weaponS;
}

/**
 * One row's own parts: the Attacks it makes, its label (a champion's or
 * mount's name) and its tags
 * @typedef {{ attacks: any, label?: string | null, tags?: any }} RowLine
 */

/**
 * What changes every row on a card: an AP modifier, and the model's Wounds
 * left (a War Hydra's Serrated Maws attack once per Wound)
 * @typedef {{ apMod?: number, woundsLeft?: number | null }} CardMods
 */

/**
 * A plain descriptor for one weapon row — no HTML yet
 * @param {{ i?: any, ws?: any, s?: any }} f - the fighter's I, WS and S
 * @param {any} weapon
 * @param {RowLine} line - its Attacks, label and tags
 * @param {CardMods} [mods]
 */
function buildWeaponRow(f, weapon, { attacks, label, tags }, mods = {}) {
  const { apMod = 0, woundsLeft = null } = mods;
  return {
    i: f.i,
    // a weapon that hits automatically needs no WS
    ws: weapon.autoHit ? null : f.ws,
    displayS: mergeStrength(f.s, weapon.s),
    displayA:
      weapon.attacksFrom === "wounds" && woundsLeft != null
        ? `${woundsLeft}`
        : weapon.bonusAttacks
          ? `${weapon.bonusAttacks}`
          : weapon.attacks
            ? `${attacks}${weapon.attacks}`
            : `${attacks}`,
    label: label || null,
    name: weapon.name,
    /** @type {string | null} the weapon it's one of the profiles of */
    choiceOf: weapon.choiceOf ?? null,
    /** @type {number | null} how many models carry it, when not all */
    models: weapon.models ?? null,
    ap: applyApMod(weapon.ap, apMod),
    /** @type {string[]} */
    rules: weapon.lineRules ?? [],
    /** @type {string[]} */
    notes: weapon.notes ?? [],
    /** @type {string[]} */
    items: weapon.items ?? [],
    tags,
    /** @type {RowWas | undefined} */
    was: undefined,
  };
}

/** A row's numbers as they were, those a spell or a tracked item has changed
 * @typedef {{ i?: string, ws?: string, a?: string, s?: string, ap?: string }} RowWas */

/** A weapon's row on a combat card, before it's HTML */
/** @typedef {ReturnType<typeof buildWeaponRow>} WeaponRow */

/**
 * Rows with what each number a spell changed was
 * @param {WeaponRow[]} rows
 * @param {WeaponRow[] | null} before - the same rows without the spell, if any
 * @returns {WeaponRow[]}
 */
function markChanged(rows, before) {
  if (!before) return rows;
  return rows.map((row, n) => {
    const old = before[n];
    const was = {
      ...(old.i !== row.i ? { i: `${old.i}` } : {}),
      ...(old.ws !== row.ws ? { ws: `${old.ws}` } : {}),
      ...(old.displayA !== row.displayA ? { a: old.displayA } : {}),
      ...(old.displayS !== row.displayS ? { s: old.displayS } : {}),
      ...(old.ap !== row.ap ? { ap: old.ap } : {}),
    };
    return Object.keys(was).length ? { ...row, was } : row;
  });
}

/**
 * Rows for weapons sharing a model's Attacks: a reserved weapon (a tail's
 * one attack each turn) takes its own; the rest take what's left
 * @param {any[]} weapons
 * @param {string | number} totalA
 * @param {(freeA: number, remaining: number, reserved: number) => string | number} mainA
 *   - the attacks shown for the unreserved weapons
 * @param {(w: any, attacks: string | number) => any} row
 */
function budgetRows(weapons, totalA, mainA, row) {
  const reserved = weapons.filter((w) => w.reservedAttacks);
  // a weapon the model may use for one of its attacks (Goring Horns):
  // both ways of using them, in step, "3/4" and "1/0"
  const optional = weapons.filter((w) => w.optionalAttacks);
  const remaining = weapons.filter(
    (w) => !w.reservedAttacks && !w.optionalAttacks,
  );
  const used = reserved.reduce((sum, w) => sum + w.reservedAttacks, 0);
  const freeA = Math.max((parseInt(String(totalA)) || 0) - used, 0);
  // a bonus attack (Troll Vomit) is on top of the model's own: it doesn't
  // share them
  // a weapon's profiles (a polearm's two) are one weapon: either is used
  const a = mainA(
    freeA,
    new Set(
      remaining.filter((w) => !w.bonusAttacks).map((w) => w.choiceOf ?? w.name),
    ).size,
    reserved.length,
  );
  const optionalA = optional.reduce((sum, w) => sum + w.optionalAttacks, 0);
  const n = parseInt(String(a));
  const mainShown =
    optional.length && String(n) === String(a) ? `${n - optionalA}/${n}` : a;
  return [
    ...remaining.map((w) => row(w, mainShown)),
    ...reserved.map((w) => row(w, w.reservedAttacks)),
    ...optional.map((w) => row(w, `${w.optionalAttacks}/0`)),
  ];
}

/**
 * Several unreserved weapons: the split between them is the player's
 * @param {number} freeA
 * @param {number} remaining
 */
const splitA = (freeA, remaining) => (remaining === 1 ? freeA : "?");

/**
 * A fighter's weapons, or a hand weapon if it lists none
 * @param {any[] | null | undefined} weapons
 */
const weaponsOrHand = (weapons) => (weapons?.length ? weapons : [HAND_WEAPON]);

/**
 * A mount's weapon rows (a unit's or a joined character's)
 * @param {Extract<import("../../types").Fighter, { role: "mount" }> | null | undefined} m
 * @param {{ i?: any, ws?: any } | undefined} rider - the mount's I and WS when it has
 *   none of its own
 * @param {CardMods} mods
 */
function mountRows(m, rider, mods) {
  if (!m) return [];
  const f = { i: m.i || rider?.i, ws: m.ws || rider?.ws, s: m.s };
  if (m.weapons?.length > 0)
    return budgetRows(m.weapons, m.a, splitA, (w, a) =>
      buildWeaponRow(
        f,
        w,
        { attacks: a, label: m.name, tags: buildMountWeaponTags(w) },
        mods,
      ),
    );
  if (!m.a) return [];
  // Attacks but no weapon list: a row for the mount itself
  const weapon = {
    name: m.name || "Mount",
    s: "",
    ap: "—",
    lineRules: m.armourBane ? [`Armour Bane (${m.armourBane})`] : [],
  };
  return [buildWeaponRow(f, weapon, { attacks: m.a }, mods)];
}

/**
 * What a card shows as links of their own (weapons, their attack rules and
 * items such as runes, banners): its rules and items leave them out.
 * Poisoned Attacks always: it's under each weapon that has it (a magic
 * weapon doesn't)
 * @param {WeaponRow[]} rows
 * @param {string[]} [banners]
 */
export const linkedNames = (rows, banners = []) => [
  ...rows.flatMap((r) => [
    r.name,
    ...(r.choiceOf ? [r.choiceOf] : []),
    ...(r.tags?.rules ?? []),
    ...r.items,
  ]),
  ...banners,
  "Poisoned Attacks",
];

/**
 * Names without those shown elsewhere on the card
 * @param {string[]} names
 * @param {string[]} shown
 */
export function without(names, shown) {
  const out = new Set(shown.map(ruleKey));
  return names.filter((n) => !out.has(ruleKey(n)));
}

/**
 * The model's Wounds left (Serrated Maws attack once per Wound)
 * @param {import("../types").CombatCard} r
 */
const woundsLeftOf = (r) =>
  r.casualties?.kind === "wounds"
    ? r.casualties.max - r.casualties.lost
    : parseInt(String(r.w)) || null;

// Collects all weapon row descriptors for a full unit entry

/**
 * A row's name with how many have its profile, when the list counts them:
 * "Packmaster (x2)"
 * @param {{ name: string | null, count?: number }} f
 */
const countedLabel = (f) =>
  (f.count ?? 1) > 1 ? `${f.name} (x${f.count})` : f.name;

/**
 * @param {import("../types").CombatCard} r
 * @returns {WeaponRow[]}
 */
export function collectWeaponRows(r) {
  const rows = [];
  const mods = { apMod: r.apMod || 0, woundsLeft: woundsLeftOf(r) };
  /** @type {(f: Parameters<typeof buildWeaponRow>[0], w: any, line: RowLine) => WeaponRow} */
  const row = (f, w, line) => buildWeaponRow(f, w, line, mods);

  const fighters = r.fighters;
  const rider = fighters.find((f) => f.role === "rider");

  // Champions
  for (const ch of fighters.filter((f) => f.role === "champion")) {
    const tags = ch.tags ?? r.riderTags;
    for (const w of ch.weapons)
      rows.push(row(ch, w, { attacks: ch.a, label: countedLabel(ch), tags }));
  }

  // Rank and file (or rider): a reserved weapon leaves the rest, as on
  // mounts (a slash means "either/or": an optional weapon's). Every unit
  // read from a list has one; a card without (no profile) shows the rest.
  if (rider)
    rows.push(
      ...budgetRows(
        rider.weapons,
        rider.a,
        (freeA, _n, reserved) => (reserved ? freeA : rider.a),
        (w, a) =>
          row(rider, w, {
            attacks: a,
            label: rider.name && countedLabel(rider),
            tags: mergeTagParts(r.riderTags, weaponPoisonTags(w)),
          }),
      ),
    );

  // Crew
  for (const c of fighters.filter((f) => f.role === "crew")) {
    rows.push(
      ...budgetRows(
        weaponsOrHand(c.weapons),
        c.a,
        (freeA, remaining, reserved) =>
          reserved ? splitA(freeA, remaining) : c.a,
        (w, a) =>
          row(c, w, {
            attacks: a,
            label: c.name,
            tags: mergeTagParts(r.crewTags, weaponPoisonTags(w)),
          }),
      ),
    );
  }

  // Detachments
  for (const d of r.detachments || [])
    for (const w of weaponsOrHand(d.weapons))
      rows.push(row(d, w, { attacks: d.a, label: d.name }));

  rows.push(
    ...mountRows(
      fighters.find((f) => f.role === "mount"),
      rider,
      mods,
    ),
  );
  return markChanged(rows, r.before ? collectWeaponRows(r.before) : null);
}

// Collects weapon row descriptors for an assigned character profile

/**
 * @param {import("../types").JoinedCharacterProfile} ch
 * @returns {WeaponRow[]}
 */
export function collectCharWeaponRows(ch) {
  const { apMod } = ch;
  const rows = [
    // their weapons all use their Attacks (no reserved split)
    ...ch.weapons.map((w) =>
      buildWeaponRow(ch, w, { attacks: ch.a, tags: ch.tags }, { apMod }),
    ),
    ...mountRows(ch.mount, ch, { apMod }),
    // crew (ridden monsters, chariots)
    ...ch.crew.flatMap((c) =>
      weaponsOrHand(c.weapons).map((w) =>
        buildWeaponRow(
          c,
          w,
          {
            attacks: c.a,
            label: c.name,
            tags: mergeTagParts(ch.crewTags, weaponPoisonTags(w)),
          },
          { apMod },
        ),
      ),
    ),
  ];
  return markChanged(rows, ch.before ? collectCharWeaponRows(ch.before) : null);
}
