import { describe, it, expect } from "vitest";
import { fromOwb } from "../parsers/from-owb.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { findAnyRule } from "../data/special-rules.js";
import { normaliseRuleName } from "../utils/rules.js";
import { UNIT_STATS, UNIT_ALIASES } from "../data/units.js";
import { SUPPLEMENT_UNITS } from "../data/supplements/index.js";
import catalog from "../data/battle-builder-catalog.json";
import fs from "node:fs";
import path from "node:path";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

const army = fromOwb(/** @type {any} */ (exiles));
/** @param {string} id - the unit's id, before the dot */
const ruleNames = (id) =>
  army.units
    .find((u) => u.id.split(".")[0] === id)
    ?.specialRules.map((r) => r.displayName) ?? [];

/** The unit ids, before the dot, of the Old World Builder lists in fixtures */
function owbIds() {
  const dir = path.join(
    path.dirname(new URL(import.meta.url).pathname),
    "fixtures",
  );
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".owb.json"))
    .flatMap((f) => {
      const list = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      return Object.values(list)
        .filter(Array.isArray)
        .flat()
        .map((u) => String(u?.id ?? "").split(".")[0]);
    });
}

// A rule an Army of Infamy lets units take (Bretonnian Exiles: The Exile's
// Vow) goes only to those the list gave it
describe("a composition's optional rule", () => {
  it("isn't given to a unit that didn't take it", () => {
    expect(ruleNames("knights-of-the-realm")).not.toContain("The Exile's Vow");
    expect(ruleNames("knights-of-the-realm")).toContain("The Knight's Vow");
  });

  it("stays with a unit that took it, in place of what it replaces", () => {
    expect(ruleNames("baron")).toContain("The Exile's Vow");
    expect(ruleNames("baron")).not.toContain("The Knight's Vow");
  });

  it("is a known rule", () => {
    const unknown = Object.entries(ARMY_COMPOSITIONS).flatMap(([id, c]) =>
      c.rules
        .filter(
          (r) =>
            r.optional &&
            !findAnyRule(normaliseRuleName(r.rule ?? "").toLowerCase()),
        )
        .map((r) => `${id}: ${r.rule}`),
    );
    expect(unknown).toEqual([]);
  });

  it("names units the app knows", () => {
    // Old World Builder's keys, and Battle Builder's (often plural)
    const known = new Set([
      ...Object.keys(UNIT_STATS),
      ...Object.keys(UNIT_ALIASES),
      ...Object.keys(SUPPLEMENT_UNITS),
      ...Object.keys(catalog.units).map((id) => id.split("/").pop() ?? ""),
      // and ids only Old World Builder's lists use (jade-lancers-core)
      ...owbIds(),
    ]);
    const unknown = Object.entries(ARMY_COMPOSITIONS).flatMap(([id, c]) =>
      c.rules.flatMap((r) =>
        (r.unitIds ?? [])
          .filter((u) => !known.has(u) && !known.has(`${u}s`))
          .map((u) => `${id}: ${r.rule} (${u})`),
      ),
    );
    expect(unknown).toEqual([]);
  });
});
