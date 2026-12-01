import { describe, it, expect } from "vitest";
import { joinBlockers } from "../utils/characters.js";

/** A minimal model: its troop type, rules and mount */
const model = (troopType, rules = [], mount = null) => ({
  id: `${troopType}.1`,
  name: troopType,
  stats: [{ troopType: [troopType] }],
  specialRules: rules.map((r) => ({ id: r.toLowerCase(), displayName: r })),
  mount,
});
const hero = (rules = [], mount = null) => model("RI", rules, mount);

describe("which units a character may join (rulebook, Characters & Units)", () => {
  it("most characters join most units", () => {
    expect(joinBlockers(hero(), model("RI", ["Close Order"]))).toEqual([]);
  });

  it("Loner: only with Loner, both ways", () => {
    expect(joinBlockers(hero(["Loner"]), model("RI", ["Close Order"]))).toEqual(
      ["Loner"],
    );
    expect(joinBlockers(hero(), model("RI", ["Loner"]))).toEqual(["Loner"]);
    expect(joinBlockers(hero(["Loner"]), model("RI", ["Loner"]))).toEqual([]);
  });

  it("Fly from a mount: a flying character only joins flyers", () => {
    const onPegasus = hero([], {
      name: "Pegasus",
      troopType: "MCa",
      rules: ["Fly (10)"],
    });
    expect(joinBlockers(onPegasus, model("MCa", ["Fly (10)"]))).toEqual([]);
    expect(joinBlockers(onPegasus, model("HC"))).toContain("Fly");
  });

  it("Lumbering troop types never join or are joined", () => {
    const onDragon = hero([], { name: "Dragon", troopType: "Be", rules: [] });
    expect(joinBlockers(onDragon, model("RI"))).toEqual(["Lumbering"]);
    expect(joinBlockers(hero(), model("MCr"))).toEqual(["Lumbering"]);
  });

  it("Clumsy: a Clumsy unit only takes a Clumsy character, but not the other way (FAQ)", () => {
    expect(joinBlockers(hero(), model("MI"))).toEqual(["Clumsy"]);
    expect(joinBlockers(model("MI"), model("MI"))).toEqual([]);
    expect(joinBlockers(model("MI"), model("RI"))).toEqual([]);
  });

  it("Skirmishers: only a character of the same troop type", () => {
    const skirmishers = model("LC", ["Skirmishers"]);
    expect(
      joinBlockers(
        hero([], { name: "Horse", troopType: "LC", rules: [] }),
        skirmishers,
      ),
    ).toEqual([]);
    expect(
      joinBlockers(
        hero([], { name: "Barded Horse", troopType: "HC", rules: [] }),
        skirmishers,
      ),
    ).toEqual(["Skirmishers of another troop type"]);
    // a unit that may also take Open Order isn't only Skirmishers
    expect(
      joinBlockers(hero(), model("LC", ["Skirmishers", "Open Order"])),
    ).toEqual([]);
  });

  it("Peasantry: a peasant character only joins peasants", () => {
    expect(joinBlockers(hero(["Peasantry"]), model("RI"))).toEqual([
      "Peasantry",
    ]);
    expect(
      joinBlockers(hero(["Peasantry"]), model("RI", ["Peasantry"])),
    ).toEqual([]);
    expect(joinBlockers(hero(), model("RI", ["Peasantry"]))).toEqual([]);
  });
});
