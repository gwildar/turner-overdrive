import { describe, it, expect } from "vitest";
import { UNIT_STATS } from "../data/units.js";
import { findAnyRule } from "../data/special-rules.js";

/** @param {string} name */
const bare = (name) => name.replace(/\s*\(.*\)$/, "");

// The rules a unit may choose are named as the rules themselves, so a
// list's "Daemon of Khorne" is the option the data offers
describe("a unit's optional rules", () => {
  const entries = Object.entries(UNIT_STATS).flatMap(([key, unit]) =>
    (Array.isArray(unit) ? unit : [unit]).flatMap((/** @type {any} */ e) =>
      [...(e.shared?.optionalRules ?? []), ...(e.optionalRules ?? [])].map(
        (/** @type {string} */ name) =>
          /** @type {[string, string]} */ ([key, name]),
      ),
    ),
  );

  it.each([
    ["chaos-furies", "Daemon of Khorne"],
    ["chaos-furies", "Daemon of Nurgle"],
    ["chaos-furies", "Daemon of Slaanesh"],
    ["chaos-furies", "Daemon of Tzeentch"],
    ["gigantic-spawn-of-chaos", "Cursed by the Gods"],
  ])("%s offers %s", (key, name) => {
    expect(entries).toContainEqual([key, name]);
  });

  it("are each named as their rule, where they are a rule", () => {
    const aliased = entries.filter(([, name]) => {
      const rule = findAnyRule(bare(name));
      return (
        rule && rule.displayName.toLowerCase() !== bare(name).toLowerCase()
      );
    });
    expect(aliased).toEqual([]);
  });
});
