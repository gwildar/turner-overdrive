/**
 * Orion and his Hounds: the rules both army builders give them, each on the
 * profile it belongs to
 */
import { describe, it, expect } from "vitest";
import { UNIT_STATS } from "../data/units.js";
import { findAnyRule } from "../data/special-rules.js";
import { resolveUnitEntry } from "../parsers/resolve.js";

// the profiles as the app reads them
const [king, hound] = resolveUnitEntry(/** @type {any} */ (UNIT_STATS).orion);
/** @param {any} profile */
const rulesOf = (profile) => profile.rules ?? [];

const BOTH = [
  "Frenzy",
  "Immune to Psychology",
  "Move Through Cover",
  "Open Order",
  "Terror",
  "Unbreakable",
];

describe("Orion's rules", () => {
  it.each(BOTH)("both profiles: %s", (rule) => {
    expect(rulesOf(king)).toContain(rule);
    expect(rulesOf(hound)).toContain(rule);
  });

  it.each(["Magic Resistance (-2)", "Stomp Attacks (D3+2)", "Strike First"])(
    "Orion only: %s",
    (rule) => {
      expect(rulesOf(king)).toContain(rule);
      expect(rulesOf(hound)).not.toContain(rule);
    },
  );

  it.each(["Magical Attacks", "Spectral Hounds"])(
    "the Hounds only: %s",
    (rule) => {
      expect(rulesOf(hound)).toContain(rule);
      expect(rulesOf(king)).not.toContain(rule);
    },
  );

  it("the Hounds' own entry has theirs", () => {
    const own = /** @type {any} */ (UNIT_STATS)["hounds-of-orion"][0].rules;
    expect(own).toEqual(
      expect.arrayContaining(["Magical Attacks", "Spectral Hounds"]),
    );
  });

  it("every rule is one the app knows", () => {
    for (const name of [...rulesOf(king), ...rulesOf(hound)])
      expect(findAnyRule(name.replace(/\s*\(.*\)$/, "")), name).toBeTruthy();
  });
});
