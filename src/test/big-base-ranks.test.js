import { describe, it, expect } from "vitest";
import {
  findMount,
  getRuleset,
  resolveSpecialRules,
} from "../parsers/resolve.js";
import { joinBlockers } from "../utils/characters.js";
import { testUnit } from "./typed.js";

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

describe("Pushed Into Battle: who the Bell and Furnace join", () => {
  const draft = getRuleset("sk-renegade", "v1.5.2.2");
  const v15 = getRuleset("sk-renegade", "v1.5");
  /** @param {string} id @param {import("../types").Mount | null} [mount] */
  const model = (id, mount = null) =>
    testUnit({
      id,
      name: id,
      stats: [{ troopType: ["RI"] }],
      specialRules: resolveSpecialRules("Close Order", draft),
      mount,
    });
  const clanrats = model("clanrats.1");
  const stormvermin = model("stormvermin.1");
  const monks = model("plague-monks.1");

  it("the draft Bell joins Clanrats and Stormvermin, not Plague Monks", () => {
    const seer = model(
      "grey-seer.1",
      findMount("Screaming Bell {renegade}", draft),
    );
    expect(joinBlockers(seer, clanrats)).toEqual([]);
    expect(joinBlockers(seer, stormvermin)).toEqual([]);
    expect(joinBlockers(seer, monks)).not.toEqual([]);
  });

  it("the draft Furnace joins Plague Monks, not Clanrats", () => {
    const priest = model(
      "plague-priest.1",
      findMount("Plague Furnace {renegade}", draft),
    );
    expect(joinBlockers(priest, monks)).toEqual([]);
    expect(joinBlockers(priest, clanrats)).not.toEqual([]);
  });

  it("the v1.5 Bell still joins nothing", () => {
    const seer = model("grey-seer.1", findMount("Screaming Bell", v15));
    expect(joinBlockers(seer, clanrats)).not.toEqual([]);
  });
});
