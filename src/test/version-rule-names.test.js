import { describe, it, expect } from "vitest";
import {
  getRuleset,
  resolveSpecialRules,
  CORE_RULESET,
} from "../parsers/resolve.js";

/**
 * The id a rule's name resolves to
 * @param {string} name
 * @param {import("../parsers/resolve.js").Ruleset} ruleset
 */
const idOf = (name, ruleset) => resolveSpecialRules(name, ruleset)[0]?.id;

// A rules version's rule takes the place of the core rule of its name: in
// a Renegade army on v1.5, Murderous is v1.5's Murderous however the list
// or the data writes it
describe("a rules version's rule, by its name", () => {
  it("is the version's rule in that version's armies", () => {
    const lm = getRuleset("lm-renegade", "v1.5");
    expect(lm.version).toBe("v1.5");
    expect(idOf("Cold Blooded", lm)).toBe("cold blooded-v1.5");
    expect(idOf("Guardians", lm)).toBe("guardians-v1.5");
    expect(idOf("Murderous", getRuleset("de-renegade", "v1.5"))).toBe(
      "murderous-v1.5",
    );
    // as the list writes it, too
    expect(
      idOf("Murderous {renegade}", getRuleset("de-renegade", "v1.5")),
    ).toBe("murderous-v1.5");
  });

  it("is the core rule everywhere else", () => {
    expect(idOf("Cold Blooded", CORE_RULESET)).toBe("cold blooded");
    expect(idOf("Murderous", CORE_RULESET)).toBe("murderous");
  });
});
