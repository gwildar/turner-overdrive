/**
 * A model's weapon rows (rules/weapon-rows.js) as the lines a card draws:
 * their rules as chips on a chip step, else words that open the rule
 */
import { getStepInfo } from "../../core/views/chip-coverage.js";
import {
  itemChips,
  plainChip,
  chipsOrText,
} from "../../core/rules/step-chips.js";
import { normaliseRuleName, ruleKey } from "../../utils/rules.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";

/** @typedef {import("../rules/weapon-rows.js").WeaponRow} WeaponRow */

/**
 * The chip a word on a card opens: on a chip step the unit's own chip for
 * it ("Stomp Attacks (D3+1)"), else the rule's; null if the app has no
 * text for it
 * @param {string} rule
 * @param {At} at
 * @param {string} weapon - the weapon it comes from, if only the weapon has it
 * @returns {import("../../widgets/types").Chip | null}
 */
function ruleChipFor(rule, { hostId, who, version }, weapon) {
  return (
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        ruleKey(c.name) === ruleKey(rule) &&
        (c.units.includes(who) || c.units.length > 0),
    ) ??
    plainChip(rule, { weapon, version }) ??
    null
  );
}

/** Where weapons are shown: the card's unit, whose they are, and their rulesVersion
 * @typedef {{ hostId: string, who: string, version: string | null | undefined }} At */

/**
 * A combat weapon's rules: on a chip step, chips that open them (Armour
 * Bane, Multiple Wounds); off one, a line of text
 * @param {string[]} rules - "Armour Bane (1)", "Requires Two Hands"
 * @param {string | null | undefined} version
 * @returns {{ chips: import("../../widgets/types").Chip[], notes: string[] }}
 */
function weaponRules(rules, version) {
  if (!rules.length) return { chips: [], notes: [] };
  if (!getStepInfo()) return { chips: [], notes: [rules.join(", ")] };
  const { chips, rest } = chipsOrText(rules, version);
  return rest.length
    ? { chips, notes: [rest.join(", ")] }
    : { chips, notes: [] };
}

/**
 * One number: "S4", or "S" and 4 ▸ 5 when a spell has changed it
 * @param {string} label
 * @param {any} now
 * @param {string | undefined} was
 * @param {import("../../widgets/types").Tint} tint
 */
const cell = (label, now, was, tint) =>
  was === undefined
    ? { text: `${label}${now}`, tint }
    : { text: label, tint, changed: { was, now: `${now}` } };

/** A weapon's AP: "AP-1", or "-" for none @param {WeaponRow} row */
function apCell({ ap, was }) {
  if (ap === "—") return cell("", "-", was?.ap, "muted");
  return was?.ap === "—"
    ? cell("", `AP${ap}`, "-", "muted")
    : cell("AP", ap, was?.ap, "muted");
}

/** A model's cells: when it fights, how often and how well @param {WeaponRow} row */
const modelCells = (row) => [
  cell("I", row.i, row.was?.i, "combat"),
  cell("A", row.displayA, row.was?.a, "combat"),
  row.ws === null
    ? { text: "Auto", tint: /** @type {const} */ ("muted") }
    : cell("WS", row.ws, row.was?.ws, "muted"),
];

/** A weapon's cells: its Strength and AP @param {WeaponRow} row */
const weaponCells = (row) => [
  cell("S", row.displayS, row.was?.s, "muted"),
  apCell(row),
];

/** @param {string[]} notes */
const notesLine = (notes) =>
  notes.length
    ? {
        notes: [
          { text: notes.join(" · "), tint: /** @type {const} */ ("muted") },
        ],
      }
    : {};

/**
 * Items in runs: each with the one before it when `same` says so
 * @template T
 * @param {T[]} items
 * @param {(a: T, b: T) => boolean} same
 * @returns {T[][]}
 */
function runsOf(items, same) {
  /** @type {T[][]} */
  const runs = [];
  for (const item of items) {
    const run = runs.at(-1);
    if (run && same(run[0], item)) run.push(item);
    else runs.push([item]);
  }
  return runs;
}

/**
 * What a model's weapons are, whoever has them; null when they can't be
 * shared: the model has no name, or its Attacks or WS go with the weapon
 * (a reserved or bonus attack, one that hits automatically)
 * @param {WeaponRow[]} model - its rows
 * @returns {string | null}
 */
function weaponsKey(model) {
  const [first] = model;
  if (
    !first.label ||
    model.some((r) => r.displayA !== first.displayA || r.ws !== first.ws)
  )
    return null;
  return JSON.stringify(
    model.map((r) => ({
      ...r,
      i: null,
      ws: null,
      displayA: null,
      label: null,
      was: [r.was?.s, r.was?.ap],
    })),
  );
}

/**
 * A card's weapons as lines. Models with the same weapons come first (I, A,
 * WS, name), then the weapons they share (S, AP, name); any other model's
 * name is above its own full profiles. A weapon's attack rules (Magical,
 * Poisoned) and other rules follow it as chips
 * @param {WeaponRow[]} rows
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose weapons
 * @param {string | null | undefined} version - the card's rulesVersion
 * @returns {import("../../widgets/types").WeaponLine[]}
 */
export function weaponLinesOf(rows, hostId, owner, version) {
  const models = runsOf(rows, (a, b) => a.label === b.label);
  const sharing = runsOf(models, (a, b) => {
    const key = weaponsKey(a);
    return key !== null && key === weaponsKey(b);
  });
  return sharing.flatMap((group, g) => {
    const [first] = group;
    const { label } = first[0];
    if (group.length === 1) {
      const [line, ...rest] = profileLines(
        first,
        (r) => [...modelCells(r), ...weaponCells(r)],
        { hostId, who: label ?? owner, version },
      );
      return [{ ...(label ? { label } : {}), ...line }, ...rest];
    }
    const weapons = profileLines(first, weaponCells, {
      hostId,
      who: owner,
      version,
    });
    // the next model's (a mount's) aren't among the weapons they share
    if (g < sharing.length - 1) weapons[weapons.length - 1].divide = true;
    return [
      ...group.map(([row], i) => ({
        role: /** @type {const} */ ("model"),
        ...(i === group.length - 1 ? { divide: true } : {}),
        cells: modelCells(row),
        name: row.label ?? owner,
        chips: [],
      })),
      ...weapons,
    ];
  });
}

/**
 * A model's weapons as lines, a weapon with a choice of profiles as its
 * name, with the notes they all have, over them
 * @param {WeaponRow[]} rows
 * @param {(row: WeaponRow) => import("../../widgets/types").WeaponLine["cells"]} cellsOf
 * @param {At} at
 * @returns {import("../../widgets/types").WeaponLine[]}
 */
function profileLines(rows, cellsOf, at) {
  return runsOf(
    rows,
    (a, b) => a.choiceOf !== null && a.choiceOf === b.choiceOf,
  ).flatMap((profiles) => {
    const { choiceOf } = profiles[0];
    if (!choiceOf || profiles.length === 1)
      return profiles.map((r) => profileLine(r, cellsOf(r), at));
    const shared = profiles[0].notes.filter((n) =>
      profiles.every((p) => p.notes.includes(n)),
    );
    return [
      {
        role: /** @type {const} */ ("choice"),
        cells: [],
        name: ruleLinkFor(choiceOf, choiceOf, {
          hostId: at.hostId,
          owner: at.who,
          version: at.version,
        }),
        chips: [],
        ...notesLine(shared),
      },
      ...profiles.map((r) => ({
        role: /** @type {const} */ ("profile"),
        ...profileLine(
          { ...r, notes: r.notes.filter((n) => !shared.includes(n)) },
          cellsOf(r),
          at,
        ),
      })),
    ];
  });
}

/**
 * A profile's name under its weapon's: "Polearm (single-handed)" is
 * "Single-handed"
 * @param {WeaponRow} row
 */
function shortName({ name, choiceOf }) {
  const start = `${choiceOf} (`;
  if (!choiceOf || !name.startsWith(start) || !name.endsWith(")")) return name;
  const own = name.slice(start.length, -1);
  return own[0].toUpperCase() + own.slice(1);
}

/**
 * One weapon profile: its cells, then the name (opening its rule), its
 * attack rules and other rules
 * @param {WeaponRow} row
 * @param {import("../../widgets/types").WeaponLine["cells"]} cells
 * @param {At} at
 * @returns {import("../../widgets/types").WeaponLine}
 */
function profileLine(row, cells, at) {
  const { hostId, who, version } = at;
  const { markers = [], rules: attackRules = [] } = row.tags ?? {};
  const inline = /** @type {string[]} */ (markers)
    .map((m) => `<span class="text-wh-phase-combat font-mono ml-1">${m}</span>`)
    .join("");
  const attack = /** @type {string[]} */ (attackRules)
    .map((rule) => ruleChipFor(rule, at, row.name))
    .filter((c) => c !== null)
    // under its weapon, just the rule's name (not "… (X and Y only)")
    .map((c) => ({ ...c, name: normaliseRuleName(c.name) }));
  const { chips, notes: ruleNotes } = weaponRules(row.rules ?? [], version);
  return {
    cells,
    name: `${ruleLinkFor(row.name, shortName(row), { hostId, owner: who, version })}${row.models ? ` ×${row.models}` : ""}${inline}`,
    chips: [
      ...attack,
      ...chips,
      ...itemChips(row.items ?? [], { owner: who, version }),
    ],
    ...notesLine([...ruleNotes, ...(row.notes ?? [])]),
  };
}
