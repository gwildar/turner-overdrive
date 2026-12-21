import { describe, it, expect } from "vitest";
import { fromOwb } from "../parsers/from-owb.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { findRule } from "../data/special-rules.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

const army = fromOwb(/** @type {any} */ (exiles));
/** @param {string} id - the unit's id, before the dot */
const ruleNames = (id) =>
  army.units
    .find((u) => u.id.split(".")[0] === id)
    ?.specialRules.map((r) => r.displayName) ?? [];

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
        .filter((r) => r.optional && !findRule((r.rule ?? "").toLowerCase()))
        .map((r) => `${id}: ${r.rule}`),
    );
    expect(unknown).toEqual([]);
  });
});
