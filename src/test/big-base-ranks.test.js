import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  blockRanks,
  firstBonus,
  rankBonus,
  widestAtBestBonus,
} from "../core/rules/ranks.js";
import { formationOf } from "../core/rules/formation.js";
import { saveCasualties, saveSupplementVersion } from "../state.js";
import { loadArmy, startGame } from "./helpers.js";
import { findMount } from "../parsers/mounts.js";
import { getRuleset, resolveSpecialRules } from "../parsers/resolve.js";
import { joinBlockers } from "../core/rules/characters.js";
import { defined, testUnit, testGame } from "./typed.js";
import { currentGame } from "../state.js";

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
      unitStrength: 20,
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

  it("a list's Renegade ids (clanrats-renegade) are the same units", () => {
    const seer = model(
      "grey-seer.1",
      findMount("Screaming Bell {renegade}", draft),
    );
    const priest = model(
      "plague-priest.1",
      findMount("Plague Furnace {renegade}", draft),
    );
    expect(joinBlockers(seer, model("clanrats-renegade.1"))).toEqual([]);
    expect(joinBlockers(seer, model("stormvermin-renegade.1"))).toEqual([]);
    expect(joinBlockers(priest, model("plague-monks-renegade.1"))).toEqual([]);
  });

  it("only a unit of Unit Strength 10+", () => {
    const seer = model(
      "grey-seer.1",
      findMount("Screaming Bell {renegade}", draft),
    );
    const few = testUnit({ ...clanrats, unitStrength: 9 });
    expect(joinBlockers(seer, few)).toEqual(["Unit Strength under 10"]);
  });

  it("the v1.5 Bell still joins nothing", () => {
    const seer = model("grey-seer.1", findMount("Screaming Bell", v15));
    expect(joinBlockers(seer, clanrats)).not.toEqual([]);
  });
});

describe("blockRanks", () => {
  const RI = { perRank: 5, max: 2 };
  const F = { files: 3, ranks: 4 };

  it("with no block, the same as rankBonus", () => {
    expect(blockRanks(15, 5, RI, null)).toEqual({
      ...rankBonus(15, 5, RI),
      sizes: [5, 5, 5],
    });
  });

  it("15 models 5 wide: the block's ranks hold 2 each and don't count; +1 from the 5th", () => {
    expect(blockRanks(15, 5, RI, F)).toEqual({
      sizes: [5, 5, 5, 5, 5, 2],
      ranks: 6,
      counting: 1,
      bonus: 1,
    });
  });

  it("10 models 5 wide: no rank has 5 Witch Elves, no bonus", () => {
    const r = blockRanks(10, 5, RI, F);
    expect(r.sizes).toEqual([5, 5, 5, 5, 2]);
    expect(r.bonus).toBe(0);
  });

  it("the block's ranks are there even when the models run out", () => {
    const r = blockRanks(4, 5, RI, F);
    expect(r.sizes).toEqual([5, 5, 3, 3]);
    expect(r.bonus).toBe(0);
  });

  it("8 wide: 5 models beside the block in each of its ranks, full bonus", () => {
    const r = blockRanks(32, 8, RI, F);
    expect(r.sizes).toEqual([8, 8, 8, 8, 8, 4]);
    expect(r.bonus).toBe(2);
  });

  it("under 5 wide no rank counts", () => {
    expect(blockRanks(12, 3, RI, F).bonus).toBe(0);
  });

  it("+1 first comes at 10 models 8 wide: xx ▮▮▮ xxx", () => {
    expect(firstBonus(RI, F)).toEqual({ models: 10, width: 8 });
    expect(blockRanks(10, 8, RI, F).bonus).toBe(1);
    expect(blockRanks(9, 8, RI, F).bonus).toBe(0);
  });

  it("without a block, +1 first comes at two ranks of 5", () => {
    expect(firstBonus(RI, null)).toEqual({ models: 10, width: 5 });
  });

  it("the widest at best bonus: 30 models with the block, 15 wide (12 · ▮▮▮)", () => {
    expect(widestAtBestBonus(30, RI, F)).toBe(15);
  });
});

describe("formationOf with a big base", () => {
  beforeEach(() => {
    localStorage.clear();
    saveSupplementVersion("de-renegade", "v1.5.2.2");
  });
  afterEach(() => saveSupplementVersion("de-renegade", "v1.5"));

  const pieces = () => {
    const army = loadArmy("de-renegade-draft");
    /** @param {string} key */
    const unit = (key) =>
      defined(army.units.find((u) => u.id.startsWith(`${key}.`)));
    return { hag: unit("death-hag"), witchElves: unit("witch-elves") };
  };

  it("a joined Cauldron is a 3 × 4 block that fills its places", () => {
    const { hag, witchElves } = pieces();
    const f = defined(
      formationOf(witchElves, [hag], { atStart: true }, currentGame()),
    );
    expect(f.block).toEqual({ name: "Cauldron of Blood", files: 3, ranks: 4 });
    expect(f.bonus).toBe(
      blockRanks(witchElves.strength, f.width, f, f.block).bonus,
    );
    expect(f.rankSizes).toEqual(
      blockRanks(witchElves.strength, f.width, f, f.block).sizes,
    );
  });

  it("the block's places don't count: 24 Witch Elves 6 wide claim +2", () => {
    const { hag, witchElves } = pieces();
    const game = testGame({ formations: { [witchElves.id]: 6 } });
    // 3 beside the Cauldron in each of its 4 ranks, then 6, 6: two ranks
    expect(witchElves.strength).toBe(24);
    expect(formationOf(witchElves, [hag], { atStart: true }, game)?.bonus).toBe(
      2,
    );
  });

  it("is never narrower than the block", () => {
    const { hag, witchElves } = pieces();
    const game = testGame({ formations: { [witchElves.id]: 2 } });
    expect(formationOf(witchElves, [hag], { atStart: true }, game)?.width).toBe(
      3,
    );
  });

  it("casualties come off the rank and file; the block stays", () => {
    const { hag, witchElves } = pieces();
    startGame(loadArmy("de-renegade-draft"));
    saveCasualties(witchElves.id, 2);
    const f = defined(formationOf(witchElves, [hag], {}, currentGame()));
    expect(f.models).toBe(witchElves.strength - 2);
    expect(f.block?.files).toBe(3);
  });

  it("one rank can be as wide as the models and the block together", () => {
    const { hag, witchElves } = pieces();
    const game = testGame({
      formations: { [witchElves.id]: witchElves.strength + 3 },
    });
    expect(formationOf(witchElves, [hag], { atStart: true }, game)?.width).toBe(
      witchElves.strength + 3,
    );
  });

  it("no block without the Cauldron", () => {
    const { witchElves } = pieces();
    expect(
      formationOf(witchElves, [], { atStart: true }, currentGame())?.block,
    ).toBeNull();
  });
});
