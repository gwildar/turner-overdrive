import { subFold } from "../../widgets/panel.js";
import { getScenarioOptions } from "../../state.js";
import { MISCAST_TABLES } from "../../data/miscast.js";
import { renderRulesTable } from "../../widgets/rules-table.js";

/** The table in use: Disastrous with Channelling or ploys, as they require */
function activeTable() {
  return getScenarioOptions().winds === "none"
    ? MISCAST_TABLES.miscast
    : MISCAST_TABLES.disastrous;
}

/** The Miscast table, folded away (after a Magic panel's casters) */
export function renderMiscastTable() {
  const table = activeTable();
  // after a panel's units, set apart by the gap there: no line of its own
  return subFold(`${table.name} (${table.dice})`, renderRulesTable(table), {
    cls: "",
  });
}

/**
 * The Miscast table as a band, folded away (under a caster's spells)
 * @returns {import("../../widgets/types").Band}
 */
export function miscastBand() {
  const table = activeTable();
  return { kind: "fold", summary: `${table.name} (${table.dice})`, table };
}
