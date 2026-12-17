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
import { normaliseRuleName } from "../../utils/rules.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";

/** @typedef {import("../rules/weapon-rows.js").WeaponRow} WeaponRow */

/**
 * The chip a word on a card opens: on a chip step the unit's own chip for
 * it ("Stomp Attacks (D3+1)"), else the rule's; null if the app has no
 * text for it
 * @param {string} rule
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose rule
 * @param {string} [weapon] - the weapon it comes from, if only the weapon has it
 * @returns {import("../../widgets/types").Chip | null}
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
 * A combat weapon's rules: on a chip step, chips that open them (Armour
 * Bane, Multiple Wounds); off one, a line of text
 * @param {string[]} rules - "Armour Bane (1)", "Requires Two Hands"
 * @returns {{ chips: import("../../widgets/types").Chip[], notes: string[] }}
 */
function weaponRules(rules) {
  if (!rules.length) return { chips: [], notes: [] };
  if (!getStepInfo()) return { chips: [], notes: [rules.join(", ")] };
  const { chips, rest } = chipsOrText(rules);
  return rest.length
    ? { chips, notes: [rest.join(", ")] }
    : { chips, notes: [] };
}

/**
 * A card's weapons as lines: I, A, WS, S, AP, then the name (opening its
 * rule); a model's or mount's name above its profiles; its attack rules
 * (Magical, Poisoned) and other rules as chips under it
 * @param {WeaponRow[]} rows
 * @param {string} hostId - the card's unit
 * @param {string} owner - whose weapons
 * @returns {import("../../widgets/types").WeaponLine[]}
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
    const { chips, notes: ruleNotes } = weaponRules(row.rules ?? []);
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
      name: `${ruleLinkFor(row.name, row.name, { hostId, owner: who })}${row.models ? ` ×${row.models}` : ""}${inline}`,
      chips: [...attack, ...chips, ...itemChips(row.items ?? [], who)],
      ...(notes.length
        ? {
            notes: [
              { text: notes.join(" · "), tint: /** @type {const} */ ("muted") },
            ],
          }
        : {}),
    };
  });
}
