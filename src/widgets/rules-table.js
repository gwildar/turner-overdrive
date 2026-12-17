/**
 * Every rules table (a Giant's attacks, a misfire, a miscast…) in one
 * look: the roll, the result, its effect. The table itself is data
 * (RulesTable); this only draws it.
 */

/**
 * @param {import("../data/types").RulesTable} table
 * @param {{ tint?: string }} [opts] - tint: the roll column's text colour
 * @returns {string}
 */
export function renderRulesTable(table, { tint = "text-wh-accent" } = {}) {
  const hasEffect = table.rows.some((r) => r.effect != null);
  const head = [
    ...(table.dice ? [[table.dice, "w-10"]] : []),
    [table.resultLabel ?? "Result", ""],
    ...(hasEffect ? [[table.effectLabel ?? "Effect", ""]] : []),
  ];
  // a result stays on one line beside its effect; alone, it is the text
  const result = hasEffect ? " whitespace-nowrap" : "";
  return `
    <table class="w-full text-xs mt-2">
      <thead>
        <tr class="text-left text-wh-muted">
          ${head.map(([label, cls]) => `<th class="pb-1 pr-2 font-medium ${cls}">${label}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${table.rows
          .map(
            (row) => `
          <tr class="border-t border-wh-border/30">
            ${table.dice ? `<td class="py-1 pr-2 font-mono ${tint} align-top">${row.roll ?? ""}</td>` : ""}
            <td class="py-1 pr-2 font-semibold text-wh-text align-top${result}">${row.result}</td>
            ${hasEffect ? `<td class="py-1 text-wh-muted align-top">${row.effect ?? ""}</td>` : ""}
          </tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;
}
