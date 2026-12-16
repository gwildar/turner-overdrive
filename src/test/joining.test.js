import { testUnit, partial } from "./typed.js";
import { describe, it, expect } from "vitest";
import { joinBlockers } from "../core/rules/characters.js";

/**
 * A minimal model: its troop type, rules and mount
 * @param {import("../types").TroopType} troopType
 * @param {string[]} [rules]
 * @param {import("./test-types").DeepPartial<import("../types").Mount> | null} [mount]
 */
const model = (troopType, rules = [], mount = null) =>
  testUnit({
    id: `${troopType}.1`,
    name: troopType,
    stats: [{ troopType: [troopType] }],
    specialRules: rules.map((r) => ({ id: r.toLowerCase(), displayName: r })),
    mount,
  });
/**
 * @param {string[]} [rules]
 * @param {import("./test-types").DeepPartial<import("../types").Mount> | null} [mount]
 */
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
    const onDragon = hero(
      [],
      partial(partial({ name: "Dragon", troopType: "Be", rules: [] })),
    );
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
        hero(
          [],
          partial(partial({ name: "Horse", troopType: "LC", rules: [] })),
        ),
        skirmishers,
      ),
    ).toEqual([]);
    expect(
      joinBlockers(
        hero(
          [],
          partial(
            partial({ name: "Barded Horse", troopType: "HC", rules: [] }),
          ),
        ),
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

describe("army rules on joining", () => {
  /**
   * @param {string} name
   * @param {import("../types").ResolvedMagicItem["joinRules"]} joinRules
   * @returns {import("../types").ResolvedMagicItem}
   */
  const item = (name, joinRules) =>
    partial({ name, type: "virtue", joinRules });

  it("a vow keeps a knight out of peasants, unless a Virtue of Empathy", () => {
    const knight = hero(["The Knight's Vow"]);
    const peasants = model("RI", ["Peasantry"]);
    expect(joinBlockers(knight, peasants)).toEqual(["The Knight's Vow"]);
    const empathy = testUnit({
      ...knight,
      magicItems: [item("Virtue of Empathy", { mayJoin: ["peasantry"] })],
    });
    expect(joinBlockers(empathy, peasants)).toEqual([]);
  });

  it("a Grail Vow replaces the Knight's Vow (lists name both)", () => {
    const paladin = hero(["The Knight's Vow", "The Grail Vow"]);
    expect(joinBlockers(paladin, model("HC", ["The Grail Vow"]))).toEqual([]);
    // Grail Knights only take Grail knights and Handmaidens
    expect(
      joinBlockers(hero(["The Knight's Vow"]), model("HC", ["The Grail Vow"])),
    ).toEqual(["The Grail Vow"]);
    expect(
      joinBlockers(
        hero(["Shield of the Lady"]),
        model("HC", ["The Grail Vow"]),
      ),
    ).toEqual([]);
  });

  it("Marks of Chaos: the same Mark, Undivided or none", () => {
    const nurgle = hero(["Mark of Chaos Undivided", "Mark of Nurgle"]);
    expect(
      joinBlockers(
        nurgle,
        model("HI", ["Mark of Chaos Undivided", "Mark of Nurgle"]),
      ),
    ).toEqual([]);
    expect(
      joinBlockers(nurgle, model("HI", ["Mark of Chaos Undivided"])),
    ).toEqual([]);
    expect(joinBlockers(nurgle, model("HI"))).toEqual([]);
    expect(joinBlockers(nurgle, model("HI", ["Mark of Khorne"]))).toEqual([
      "Mark of Nurgle",
    ]);
    expect(
      joinBlockers(
        hero(["Mark of Chaos Undivided"]),
        model("HI", ["Mark of Khorne"]),
      ),
    ).toEqual([]);
  });

  it("Elven Honours: Sons of Caledor take the General or Blood of Caledor", () => {
    const dragonPrinces = model("HC", ["Sons of Caledor"]);
    expect(joinBlockers(hero(), dragonPrinces)).toEqual(["Sons of Caledor"]);
    expect(
      joinBlockers(testUnit({ ...hero(), isGeneral: true }), dragonPrinces),
    ).toEqual([]);
    const caledor = testUnit({
      ...hero(),
      magicItems: [{ name: "Blood of Caledor", type: "enchanted-item" }],
    });
    expect(joinBlockers(caledor, dragonPrinces)).toEqual([]);
  });

  it("Flagellants take only Sigmar's priests, Unbreakable or not", () => {
    const flagellants = model("RI", ["Fanatical Zeal", "Unbreakable"]);
    expect(
      joinBlockers(
        testUnit({ ...hero(), id: "priest-of-sigmar.1" }),
        flagellants,
      ),
    ).toEqual([]);
    expect(joinBlockers(hero(), flagellants)).toEqual(["Fanatical Zeal"]);
    expect(joinBlockers(hero(["Zealot"]), model("RI"))).toEqual(["Zealot"]);
  });

  it("Ungrim joins Slayers without Loner", () => {
    const ungrim = testUnit({
      ...hero(["King of the Slayer Hold"]),
      id: "ungrim-ironfist.1",
    });
    expect(
      joinBlockers(ungrim, { ...model("RI", ["Loner"]), id: "slayers.1" }),
    ).toEqual([]);
  });
});

describe("units no character can join", () => {
  it("a Lumbering unit (a War Hydra) can't be joined at all; others can", async () => {
    const { canBeJoined } = await import("../core/rules/characters.js");
    expect(canBeJoined(model("MCr"))).toBe(false);
    expect(canBeJoined(model("HCh"))).toBe(false);
    expect(canBeJoined(model("RI", ["Loner"]))).toBe(true);
  });
});
