/**
 * A model's weapon rows (rules/weapon-rows.js) as the lines a card draws:
 * their rules as chips on a chip step, else words that open the rule
 */
import { getStepInfo } from "../../core/views/chip-coverage.js";
import { plainChip, splitRules } from "../../core/rules/step-chips.js";
import { registerChip, escapeAttr } from "../../widgets/chip.js";
import { normaliseRuleName } from "../../utils/rules.js";

/** @typedef {import("../rules/weapon-rows.js").WeaponRow} WeaponRow */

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
    const { chips, notes: ruleNotes } = row.rules
      ? weaponRules(row.rules)
      : { chips: [], notes: [] };
    const notes = [...ruleNotes, ...(row.notes ?? [])];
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
