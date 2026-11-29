/**
 * The Magic panel on your casting steps (Conjuration, Shoot, Remaining
 * Moves): for each unit that can cast now, its spells (a Wizard's chosen
 * spells, bound spells from items and rules), then its own casting rules
 * and arcane items; rules that affect Wizards around them; and the
 * Miscast table, folded away.
 */
import { panel } from "./panel.js";
import { renderMiscastTable } from "./miscast.js";
import { magicRulesAt } from "./special-rules-context.js";
import {
  castableSpells,
  castingExtrasOf,
  renderSpellLines,
} from "./combat-spells.js";
import { findRule } from "../data/special-rules.js";
import { getSpellTypeLabel } from "../data/spells.js";

/**
 * A rule that grants a spell to choose or roll for (Jade Sentinel…), at
 * this step: shown as text, as the unit's spell
 * @param {import("../types").Unit} unit
 */
const grantsSpell = (unit) =>
  (unit.specialRules || []).some(
    (r) => r?.grantsSpell || (r?.id && findRule(r.id)?.grantsSpell),
  );

/**
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {import("../types").SpellType[]} types - the spells cast at this step
 * @returns {string}
 */
export function renderMagicPanel(army, stepId, types) {
  const blocks = army.units
    .map((unit) => ({
      unit,
      spells: castableSpells(unit, types),
      extras: castingExtrasOf(unit, stepId),
    }))
    // casting rules and items only matter to a unit that can cast now
    .filter(
      ({ unit, spells, extras }) =>
        spells.length > 0 ||
        (grantsSpell(unit) && extras.some((e) => findRule(e.name))),
    );

  // rules that affect Wizards around them (Witch Bane…)
  /** @type {Map<string, { text: string, units: string[] }>} */
  const around = new Map();
  for (const { unit, rule, description } of magicRulesAt(army, stepId)) {
    if (rule.magic !== "aura") continue;
    if (!around.has(rule.displayName))
      around.set(rule.displayName, { text: description, units: [] });
    const { units } = around.get(rule.displayName);
    if (!units.includes(unit.name)) units.push(unit.name);
  }

  if (blocks.length === 0 && around.size === 0) return "";

  const title =
    types.length === 1 ? `Magic · ${getSpellTypeLabel(types[0])}` : "Magic";
  return panel(
    "magic",
    title,
    `
      <div class="space-y-2">
        ${blocks
          .map(
            ({ unit, spells, extras }) => `
          <div class="p-2 rounded bg-wh-card space-y-0.5">
            <div class="font-semibold text-wh-text text-sm">${unit.name}</div>
            ${renderSpellLines(spells, extras)}
          </div>`,
          )
          .join("")}
        ${
          around.size
            ? `<div class="p-2 rounded bg-wh-card">
          <div class="text-xs uppercase tracking-wide text-wh-muted mb-1">Also affecting casting</div>
          ${[...around.entries()]
            .map(
              ([name, { text, units }]) =>
                `<p class="text-[11px] leading-snug"><span class="text-wh-accent">${name}:</span> <span class="text-wh-muted">${text}</span> <span class="text-wh-text">(${units.join(", ")})</span></p>`,
            )
            .join("")}
        </div>`
            : ""
        }
      </div>
      ${blocks.length ? renderMiscastTable() : ""}
  `,
  );
}
