import { describe, it, expect } from "vitest";
import { TROOP_TYPES, CHARACTER_MARKERS } from "../data/troop-types.js";

/** @param {(t: import("../data/troop-types.js").TroopTypeEntry) => boolean} f */
const typesWhere = (f) =>
  Object.entries(TROOP_TYPES)
    .filter(([, t]) => f(t))
    .map(([k]) => k)
    .sort();

// what the six maps the table replaces said, copied out as they were
describe("the troop-type table (rulebook p.105)", () => {
  it("Unit Strength per model", () => {
    expect(
      Object.fromEntries(
        Object.entries(TROOP_TYPES).map(([k, t]) => [k, t.unitStrength]),
      ),
    ).toEqual({
      RI: 1,
      HI: 1,
      MI: 3,
      Sw: 3,
      LC: 2,
      HC: 2,
      MCa: 3,
      WB: 1,
      LCh: 3,
      HCh: 5,
      MCr: "W",
      Be: "W",
      WM: "W",
    });
  });

  it("ranks: models per rank and the maximum Rank Bonus", () => {
    expect(
      Object.fromEntries(
        Object.entries(TROOP_TYPES)
          .filter(([, t]) => t.rankBonus)
          .map(([k, t]) => [k, t.rankBonus]),
      ),
    ).toEqual({
      RI: { perRank: 5, max: 2 },
      HI: { perRank: 4, max: 2 },
      MI: { perRank: 3, max: 2 },
      LC: { perRank: 5, max: 1 },
      HC: { perRank: 4, max: 1 },
      MCa: { perRank: 3, max: 1 },
      WB: { perRank: 5, max: 1 },
      LCh: { perRank: 3, max: 1 },
    });
  });

  it("names: the rulebook's", () => {
    expect(TROOP_TYPES.RI.name).toBe("Regular Infantry");
    expect(TROOP_TYPES.LCh.name).toBe("Light Chariots");
    expect(TROOP_TYPES.MCa.name).toBe("Monstrous Cavalry");
  });

  it("groups", () => {
    expect(typesWhere((t) => t.group === "cavalry")).toEqual(
      ["HC", "LC", "MCa", "WB"].sort(),
    );
    expect(typesWhere((t) => t.group === "chariot")).toEqual(["HCh", "LCh"]);
    expect(typesWhere((t) => t.group === "monster")).toEqual(["Be", "MCr"]);
    expect(typesWhere((t) => Boolean(t.separateRider))).toEqual(
      ["HC", "LC", "MCa"].sort(),
    );
  });

  it("joining rules and impact or stomp hits (Troop Types in Detail)", () => {
    expect(
      Object.fromEntries(
        Object.entries(TROOP_TYPES)
          .filter(([, t]) => t.joiningRule)
          .map(([k, t]) => [k, t.joiningRule]),
      ),
    ).toEqual({
      Be: "lumbering",
      MCr: "lumbering",
      HCh: "lumbering",
      MI: "clumsy",
      MCa: "clumsy",
      LCh: "churning wheels",
    });
    expect(TROOP_TYPES.Be.hits).toEqual({
      rule: "Thunderstomp",
      stompAp: "-2",
      note: "not vs monsters",
    });
    expect(TROOP_TYPES.HCh.hits).toEqual({
      rule: "Scythed Wheels",
      impactAp: "-2",
    });
    expect(typesWhere((t) => Boolean(t.hits))).toEqual(["Be", "HCh"]);
  });

  it("character markers", () => {
    expect([...CHARACTER_MARKERS]).toEqual(["Ch", "NCh"]);
  });
});
