/**
 * The Vampire Counts Renegade draft (v1.5.3.1): the Vampire Lord and the
 * Vampire Thrall have Accursed Weapons. Renegade v1.5 and the legacy rules
 * don't give it to them.
 */
import { describe, it, expect } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";

const draft = getRuleset("vc-renegade", "v1.5.3.1");
const v15 = getRuleset("vc-renegade", "v1.5");

/** @param {string} id @param {any} ruleset */
const rulesOf = (id, ruleset) =>
  resolveStats(id, undefined, ruleset)[0]?.rules ?? [];

describe("Accursed Weapons: the Vampire Counts draft's vampires", () => {
  for (const id of ["vampire-lord-renegade", "vampire-thrall-renegade"]) {
    it(`${id}: the draft gives it`, () => {
      expect(rulesOf(id, draft)).toContain("Accursed Weapons");
    });

    it(`${id}: v1.5 doesn't`, () => {
      expect(rulesOf(id, v15)).not.toContain("Accursed Weapons");
    });
  }

  it("the draft's Thrall keeps its own rules", () => {
    expect(rulesOf("vampire-thrall-renegade", draft)).toEqual(
      expect.arrayContaining(["Banner of the Count", "Indomitable (1)"]),
    );
  });
});
