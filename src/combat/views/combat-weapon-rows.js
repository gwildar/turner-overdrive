/**
 * A model's weapons as rows (S, AP, attacks shared out between them, a
 * mount's own) and as the lines a card draws, their rules as chips
 */
import { getStepInfo } from "../../core/views/chip-coverage.js";
import { plainChip, splitRules } from "../../core/rules/step-chips.js";
import { registerChip, escapeAttr } from "../../widgets/chip.js";
import { normaliseRuleName } from "../../utils/rules.js";
import { HAND_WEAPON } from "../../parsers/profiles.js";
import {
  buildMountWeaponTags,
  weaponPoisonTags,
  mergeTagParts,
} from "../rules/combat-data.js";

/**
 * @param {string} ap
 * @param {number} mod
 * @returns {string}
 */
function applyApMod(ap, mod) {
  if (!mod) return ap;
  if (!ap || ap === "—") return `${mod}`;
  const result = parseInt(ap, 10) + mod;
  return result >= 0 ? "—" : `${result}`;
}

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
 * A plain descriptor for one weapon row — no HTML yet
 * @param {{ i?: any, ws?: any, s?: any }} f - the fighter's I, WS and S
 * @param {any} attacks
 * @param {any} weapon
 * @param {string | null | undefined} label
 * @param {any} tags
 * @param {number} [apMod]
 * @param {number | null} [woundsLeft] - the model's Wounds left: a War
 *   Hydra's Serrated Maws attack once per Wound
 */
function buildWeaponRow(
  f,
  attacks,
  weapon,
  label,
  tags,
  apMod = 0,
  woundsLeft = null,
) {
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
    ap: applyApMod(weapon.ap, apMod),
    rules: weapon.rulesText,
    tags,
  };
}

/** A weapon's row on a combat card, before it's HTML */
/** @typedef {ReturnType<typeof buildWeaponRow>} WeaponRow */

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
 * @param {number} apMod
 * @param {number | null} [woundsLeft]
 */
function mountRows(m, rider, apMod, woundsLeft = null) {
  if (!m) return [];
  const f = { i: m.i || rider?.i, ws: m.ws || rider?.ws, s: m.s };
  if (m.weapons?.length > 0)
    return budgetRows(m.weapons, m.a, splitA, (w, a) =>
      buildWeaponRow(
        f,
        a,
        w,
        m.name,
        buildMountWeaponTags(w),
        apMod,
        woundsLeft,
      ),
    );
  if (!m.a) return [];
  // Attacks but no weapon list: a row for the mount itself
  const weapon = {
    name: m.name || "Mount",
    s: "",
    ap: "—",
    rulesText: m.armourBane ? `Armour Bane (${m.armourBane})` : "",
  };
  return [buildWeaponRow(f, m.a, weapon, null, null, apMod, woundsLeft)];
}

/**
 * What a card shows as links of their own (weapons, their attack rules,
 * banners): its rules and items leave them out. Poisoned Attacks always:
 * it's under each weapon that has it (a magic weapon doesn't)
 * @param {WeaponRow[]} rows
 * @param {string[]} [banners]
 */
export const linkedNames = (rows, banners = []) => [
  ...rows.flatMap((r) => [r.name, ...(r.tags?.rules ?? [])]),
  ...banners,
  "Poisoned Attacks",
];

/**
 * Names without those shown elsewhere on the card
 * @param {string[]} names
 * @param {string[]} shown
 */
export function without(names, shown) {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  const out = new Set(shown.map(base));
  return names.filter((n) => !out.has(base(n)));
}

// Renders a row descriptor as a <tbody class="text-xs"> containing one or two <tr>s.
// Each weapon gets its own tbody so querySelectorAll(".text-xs") still finds individual
// weapon lines (tests depend on this isolation).

// Collects all weapon row descriptors for a full unit entry

/**
 * @param {import("../../types").CombatCard} r
 */
export function collectWeaponRows(r) {
  // the model's Wounds left (Serrated Maws attack once per Wound)
  const woundsLeft =
    r.casualties?.kind === "wounds"
      ? r.casualties.max - r.casualties.lost
      : parseInt(String(r.w)) || null;
  const rows = [];
  const apMod = r.apMod || 0;
  /** @type {(f: Parameters<typeof buildWeaponRow>[0], a: any, w: any, label: string | null | undefined, tags: any) => WeaponRow} */
  const row = (f, a, w, label, tags) =>
    buildWeaponRow(f, a, w, label, tags, apMod, woundsLeft);

  const fighters = r.fighters;
  const rider = fighters.find((f) => f.role === "rider");

  // Champions
  for (const ch of fighters.filter((f) => f.role === "champion")) {
    const tags = ch.tags ?? r.riderTags;
    for (const w of ch.weapons) rows.push(row(ch, ch.a, w, ch.name, tags));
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
          row(
            rider,
            a,
            w,
            rider.name,
            mergeTagParts(r.riderTags, weaponPoisonTags(w)),
          ),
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
          row(c, a, w, c.name, mergeTagParts(r.crewTags, weaponPoisonTags(w))),
      ),
    );
  }

  // Detachments
  for (const d of r.detachments || [])
    for (const w of weaponsOrHand(d.weapons))
      rows.push(row(d, d.a, w, d.name, null));

  rows.push(
    ...mountRows(
      fighters.find((f) => f.role === "mount"),
      rider,
      apMod,
      woundsLeft,
    ),
  );
  return rows;
}

// Collects weapon row descriptors for an assigned character profile

/**
 * @param {import("../../types").JoinedCharacterProfile} ch
 * @param {number} [apMod]
 */
export function collectCharWeaponRows(ch, apMod = 0) {
  return [
    // their weapons all use their Attacks (no reserved split)
    ...ch.weapons.map((w) => buildWeaponRow(ch, ch.a, w, null, ch.tags, apMod)),
    ...mountRows(ch.mount, ch, apMod),
    // crew (ridden monsters, chariots)
    ...ch.crew.flatMap((c) =>
      weaponsOrHand(c.weapons).map((w) =>
        buildWeaponRow(
          c,
          c.a,
          w,
          c.name,
          mergeTagParts(ch.crewTags, weaponPoisonTags(w)),
          apMod,
        ),
      ),
    ),
  ];
}

/**
 * A word that opens a rule (dotted underline): on a chip step the unit's
 * own chip for it ("Stomp Attacks (D3+1)"), else the rule; plain text if
 * the app has no text for it
 * @param {string} rule
 * @param {string} label
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose rule
 * @param {string} [weapon] - the weapon it comes from, if only the weapon has it
 */
export function ruleLinkFor(rule, label, hostId, owner, weapon = "") {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  const chip =
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        base(c.name) === base(rule) &&
        (c.units.includes(owner) || c.units.length > 0),
    ) ?? plainChip(rule, "", "", weapon);
  if (!chip) return label;
  registerChip(chip);
  // a magic item (a magic weapon's name, a banner) in the magic purple
  const look = chip.kind === "item" ? " text-wh-item" : "";
  return `<button type="button" data-info="${escapeAttr(chip.key)}" class="underline decoration-dotted underline-offset-3 hover:brightness-125${look}">${label}</button>`;
}

/**
 * The chip a word on a card opens: on a chip step the unit's own chip for
 * it ("Stomp Attacks (D3+1)"), else the rule's; null if the app has no
 * text for it
 * @param {string} rule
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose rule
 * @param {string} [weapon] - the weapon it comes from, if only the weapon has it
 * @returns {import("../../types").Chip | null}
 */
function ruleChipFor(rule, hostId, owner, weapon = "") {
  /** @param {string} n */
  const base = (n) => normaliseRuleName(n).toLowerCase();
  return (
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        base(c.name) === base(rule) &&
        (c.units.includes(owner) || c.units.length > 0),
    ) ??
    plainChip(rule, "", "", weapon) ??
    null
  );
}

/**
 * A combat weapon's rules: on a chip step, the ones the app knows are
 * chips that open (Armour Bane, Multiple Wounds); notes ("Charge turn
 * only") stay as text
 * @param {string} rules - "Armour Bane (1), Charge turn only"
 * @returns {{ chips: import("../../types").Chip[], notes: string[] }}
 */
function weaponRules(rules) {
  if (!getStepInfo()) return { chips: [], notes: [rules] };
  // split on commas outside brackets ("Multiple Wounds (D3, …)" stays whole)
  const parts = rules
    .split(/[,.]\s+(?![^()]*\))/)
    .map((p) => p.trim().replace(/\.$/, ""))
    .filter(Boolean);
  const { chips, rest } = splitRules(parts);
  return { chips, notes: rest };
}

/**
 * A card's weapons as lines: I, A, WS, S, AP, then the name (opening its
 * rule); a model's or mount's name above its profiles; its attack rules
 * (Magical, Poisoned) and other rules as chips under it
 * @param {WeaponRow[]} rows
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose weapons
 * @returns {import("../../types").WeaponLine[]}
 */
export function weaponLinesOf(rows, hostId, owner) {
  /** @type {string | null | undefined} */
  let label;
  return rows.map((row) => {
    const shownLabel = row.label !== label ? row.label : null;
    label = row.label;
    const who = row.label ?? owner;
    const { markers = [], rules: attackRules = [] } = row.tags ?? {};
    const inline = /** @type {string[]} */ (markers)
      .map(
        (m) => `<span class="text-wh-phase-combat font-mono ml-1">${m}</span>`,
      )
      .join("");
    const attack = /** @type {string[]} */ (attackRules)
      .map((rule) => ruleChipFor(rule, hostId, who, row.name))
      .filter((c) => c !== null)
      // under its weapon, just the rule's name (not "… (X and Y only)")
      .map((c) => ({ ...c, name: normaliseRuleName(c.name) }));
    const { chips, notes } = row.rules
      ? weaponRules(row.rules)
      : { chips: [], notes: [] };
    return {
      ...(shownLabel ? { label: shownLabel } : {}),
      cells: [
        { text: `I${row.i}`, tint: /** @type {const} */ ("combat") },
        { text: `A${row.displayA}`, tint: /** @type {const} */ ("combat") },
        { text: row.ws === null ? "Auto" : `WS${row.ws}`, tint: "muted" },
        { text: `S${row.displayS}`, tint: "muted" },
        { text: row.ap !== "—" ? `AP${row.ap}` : "-", tint: "muted" },
      ],
      name: `${ruleLinkFor(row.name, row.name, hostId, who)}${inline}`,
      chips: [...attack, ...chips],
      ...(notes.length
        ? {
            notes: [
              { text: notes.join(", "), tint: /** @type {const} */ ("muted") },
            ],
          }
        : {}),
    };
  });
}
