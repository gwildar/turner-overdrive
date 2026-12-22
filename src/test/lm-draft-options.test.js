/**
 * The Lizardmen draft v1.5.2.2's options and magic items: what its units
 * may buy, and the Disciplines of the Old Ones it adds or reprices.
 */
import { describe, it, expect } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";

const draft = getRuleset("lm-renegade", "v1.5.2.2");
/** @param {string} id */
const profile = (id) => resolveStats(id, undefined, draft)[0];
/** @param {string} name */
const item = (name) =>
  Object.values(draft.items).find(
    (i) => i.name.toLowerCase() === name.toLowerCase(),
  );

describe("Lizardmen draft v1.5.2.2: options", () => {
  it("a Skink Chief may take Scouts or Vanguard", () => {
    expect(profile("skink-chief")?.optionalRules).toEqual([
      "Scouts",
      "Vanguard",
    ]);
  });

  it("Saurus Warriors may take Shieldwall and Drilled", () => {
    expect(profile("saurus-warriors")?.optionalRules).toEqual([
      "Drilled",
      "Shieldwall",
    ]);
  });

  it("Temple Guard may take Drilled", () => {
    expect(profile("temple-guard")?.optionalRules).toEqual(["Drilled"]);
  });

  it("Skink Cohorts may take blowpipes", () => {
    expect(profile("skink-cohorts")?.optionalWeapons).toEqual(["Blowpipes"]);
  });
});

describe("Lizardmen draft v1.5.2.2: Disciplines of the Old Ones", () => {
  it.each([
    ["The Focused Rumination", 65],
    ["Higher State of Consciousness", 60],
    ["Focus of Mystery", 45],
    ["Becalming Cogitation", 30],
    ["Sorcerous Void", 25],
  ])("%s: %i points", (name, points) => {
    expect(item(name)?.points).toBe(points);
  });
});
