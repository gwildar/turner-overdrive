import { describe, it, expect } from "vitest";
import { findMount, getRuleset } from "../parsers/resolve.js";

describe("big-base mounts", () => {
  it.each([
    ["Cauldron of Blood", "de-renegade", "v1.5"],
    ["Cauldron of Blood {renegade}", "de-renegade", "v1.5.2.2"],
    ["Screaming Bell", "sk-renegade", "v1.5"],
    ["Screaming Bell {renegade}", "sk-renegade", "v1.5.2.2"],
    ["Plague Furnace", "sk-renegade", "v1.5"],
    ["Plague Furnace {renegade}", "sk-renegade", "v1.5.2.2"],
  ])("%s (%s %s) fills 3 files × 4 ranks", (name, comp, version) => {
    expect(findMount(name, getRuleset(comp, version))?.footprint).toEqual({
      files: 3,
      ranks: 4,
    });
  });

  it("the draft Bell joins Clanrats and Stormvermin, the Furnace Plague Monks", () => {
    const draft = getRuleset("sk-renegade", "v1.5.2.2");
    expect(findMount("Screaming Bell {renegade}", draft)?.mayJoin).toEqual([
      "clanrats",
      "stormvermin",
    ]);
    expect(findMount("Plague Furnace {renegade}", draft)?.mayJoin).toEqual([
      "plague-monks",
    ]);
  });

  it("other mounts have no footprint", () => {
    expect(
      findMount("Dark Pegasus", getRuleset("de-renegade", "v1.5"))?.footprint,
    ).toBeNull();
  });
});
