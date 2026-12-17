/**
 * What the app finds for a step, as text for tests: the special rules and
 * magic items the live filters pick (yourRulesAt, itemShownAt), with the
 * units that have them. The panels that used to print these are gone; the
 * chips and sheets show them now.
 */
import { yourRulesAt, inMagicPanel } from "../core/rules/rules-at-step.js";
import { itemShownAt } from "../core/rules/items.js";
import { renderRulesTable } from "../widgets/rules-table.js";
import { casualtyBand } from "../core/views/casualty-band.js";
import { bandBody } from "../widgets/blocks.js";
import { currentGame } from "../state.js";

/**
 * Your special rules at a step (less the Magic panel's): each rule's name,
 * its text, its table and its units; "" when there are none
 * @param {import("../types").Army} army
 * @param {{ id: string }} subPhase
 */
export function rulesAtText(army, subPhase) {
  /** @type {Map<string, { name: string, text: string, table: any, units: string[] }>} */
  const groups = new Map();
  for (const { unit, rule, phase } of yourRulesAt(
    army,
    subPhase.id,
    currentGame(),
  )) {
    if (inMagicPanel(rule, subPhase.id)) continue;
    const key = `${rule.displayName}||${phase.description}`;
    const g = groups.get(key) ?? {
      name: rule.displayName,
      text: phase.description ?? "",
      table: phase.table ?? null,
      units: [],
    };
    if (!g.units.includes(unit.name)) g.units.push(unit.name);
    groups.set(key, g);
  }
  return [...groups.values()]
    .map(
      (g) =>
        `${g.name} ${g.text} ${g.table ? renderRulesTable(g.table) : ""} ${g.units.join(", ")}`,
    )
    .join("\n");
}

/**
 * Magic items (or, with virtues, Bretonnian Virtues) shown at a step of
 * your turn (subPhaseId) or a phase of your opponent's (null): each item's
 * name, type, effect and units; "" when there are none
 * @param {import("../types").Army} army
 * @param {import("../types").PhaseId} phaseId
 * @param {string | null} subPhaseId
 * @param {{ virtues?: boolean }} [opts]
 */
export function itemsAtText(
  army,
  phaseId,
  subPhaseId,
  { virtues = false } = {},
) {
  /** @type {Map<string, { item: any, units: string[] }>} */
  const grouped = new Map();
  for (const unit of army.units)
    for (const item of unit.magicItems || []) {
      if (!item || (item.type === "virtue") !== virtues) continue;
      if (!itemShownAt(item, phaseId, subPhaseId)) continue;
      const g = grouped.get(item.name) ?? { item, units: [] };
      if (!g.units.includes(unit.name)) g.units.push(unit.name);
      grouped.set(item.name, g);
    }
  return [...grouped.values()]
    .map(
      ({ item, units }) =>
        `${item.name} ${item.type} ${item.effect} ${units.join(", ")}`,
    )
    .join("\n");
}

/**
 * A unit's casualty controls, as the app draws them
 * @param {Parameters<typeof casualtyBand>} args
 */
export const casualtyControlsHtml = (...args) =>
  bandBody(casualtyBand(...args));
