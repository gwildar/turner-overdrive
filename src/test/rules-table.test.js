import { describe, it, expect } from "vitest";
import { renderRulesTable } from "../context/rules-table.js";
import { SPECIAL_RULES } from "../data/special-rules.js";
import { MISFIRE_TABLES } from "../data/weapons.js";
import { MISCAST_TABLES } from "../data/miscast.js";

/** A table's headings and rows, as text */
function read(/** @type {string} */ html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  const cells = (/** @type {Element} */ tr) =>
    [...tr.children].map((c) => c.textContent?.trim());
  return {
    head: cells(/** @type {Element} */ (div.querySelector("thead tr"))),
    rows: [...div.querySelectorAll("tbody tr")].map(cells),
  };
}

/** @param {any} t */
const isRulesTable = (t) =>
  t &&
  !Array.isArray(t) &&
  Array.isArray(t.rows) &&
  t.rows.length > 0 &&
  t.rows.every((/** @type {any} */ r) => typeof r.result === "string");

describe("renderRulesTable", () => {
  it("a dice table: roll, result, effect", () => {
    expect(
      read(
        renderRulesTable({
          dice: "D6",
          rows: [{ roll: "1", result: "Smother", effect: "x" }],
        }),
      ),
    ).toEqual({
      head: ["D6", "Result", "Effect"],
      rows: [["1", "Smother", "x"]],
    });
  });

  it("no dice: no roll column; its own headings", () => {
    expect(
      read(
        renderRulesTable({
          resultLabel: "Dance",
          rows: [{ result: "Whirling Death", effect: "y" }],
        }),
      ).head,
    ).toEqual(["Dance", "Effect"]);
  });

  it("no effects: no effect column", () => {
    expect(
      read(
        renderRulesTable({ dice: "D6", rows: [{ roll: "1", result: "a" }] }),
      ),
    ).toEqual({ head: ["D6", "Result"], rows: [["1", "a"]] });
  });
});

describe("every rules table has the one shape", () => {
  it("special rules' tables", () => {
    const tables = SPECIAL_RULES.flatMap((r) =>
      (r.phases ?? []).flatMap((p) =>
        typeof p === "object" && p.table ? [[r.displayName, p.table]] : [],
      ),
    );
    expect(tables.length).toBeGreaterThan(10);
    expect(tables.filter(([, t]) => !isRulesTable(t)).map(([n]) => n)).toEqual(
      [],
    );
  });

  it("misfire and miscast tables", () => {
    for (const t of [
      ...Object.values(MISFIRE_TABLES),
      ...Object.values(MISCAST_TABLES),
    ]) {
      expect(isRulesTable(t), t.name).toBe(true);
      expect(t.dice).toBeTruthy();
    }
  });
});
