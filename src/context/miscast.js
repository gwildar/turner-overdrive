import { subFold } from "./panel.js";
import { getScenarioOptions } from "../state.js";
import { MISCAST_TABLES } from "../data/miscast.js";
import { renderRulesTable } from "./rules-table.js";

/** The table in use: Disastrous Miscasts if enabled in Scenario Setup. */
function activeTable() {
  return getScenarioOptions().disastrousMiscasts
    ? MISCAST_TABLES.disastrous
    : MISCAST_TABLES.miscast;
}

// Collapsible version — used inline within a spells panel (your turn)
/**
 * The Miscast table, folded away
 * @param {{ compact?: boolean }} [opts] - compact: no rule above it, less
 *   space (under a caster's spells on a combat card)
 */
export function renderMiscastTable({ compact = false } = {}) {
  const table = activeTable();
  return subFold(`${table.name} (${table.dice})`, renderRulesTable(table), {
    cls: compact ? "mt-1" : "mt-3 pt-3 border-t border-wh-border/50",
  });
}

/**
 * The Miscast table as a band, folded away (under a caster's spells)
 * @returns {import("../types").Band}
 */
export function miscastBand() {
  const table = activeTable();
  return { kind: "fold", summary: `${table.name} (${table.dice})`, table };
}
