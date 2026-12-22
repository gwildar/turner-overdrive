/**
 * The Skaven Renegade draft (v1.5.2.2): Packmasters and Master Moulders lead
 * Skaven Dregs, Rat Ogres and Giant Rats, each with its own rules (a
 * profile's rules replace the unit's), and the Plague Monks are a Regimental
 * Unit. Renegade v1.5 changes none of these: they're the draft's only.
 */
import { describe, it, expect, afterEach } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";
import { saveSupplementVersion } from "../state.js";
import { parseArmyList } from "../army.js";
import ratsList from "./fixtures/sk-renegade.owb.json";

const draft = getRuleset("sk-renegade", "v1.5.2.2");
const v15 = getRuleset("sk-renegade", "v1.5");

/** @param {string} id @param {string} name @param {any} [ruleset] */
const profile = (id, name, ruleset = draft) =>
  resolveStats(id, undefined, ruleset).find((s) => s.Name === name);
/** @param {any} p */
const rulesOf = (p) => p?.rules ?? [];

const LEADER = [
  "Close Order",
  "Horde",
  "Leader of the Pack",
  "Motley Crew",
  "Scurry Away",
];

describe("the Skaven draft's Packmasters and Master Moulders", () => {
  for (const unit of ["rat-ogres-renegade", "giant-rats-renegade"]) {
    it(`${unit}: a Packmaster leads the pack, no Verminous Valour`, () => {
      const rules = rulesOf(profile(unit, "Packmaster"));
      expect(rules).toEqual(expect.arrayContaining([...LEADER, "Warband"]));
      expect(rules).not.toContain("Verminous Valour");
    });

    it(`${unit}: a Master Moulder, with Verminous Valour`, () => {
      const p = profile(unit, "Master Moulder");
      expect(p).toMatchObject({ WS: "5", S: "4", T: "4", W: "2", Ld: "7" });
      expect(rulesOf(p)).toEqual(
        expect.arrayContaining([...LEADER, "Warband", "Verminous Valour"]),
      );
    });
  }

  it("the Dregs' leaders: Levies and Expendable, not Warband", () => {
    for (const name of ["Packmaster", "Master Moulder"]) {
      const rules = rulesOf(profile("skaven-dregs-renegade", name));
      expect(rules).toEqual(
        expect.arrayContaining([...LEADER, "Levies", "Expendable"]),
      );
      expect(rules).not.toContain("Warband");
    }
    expect(
      rulesOf(profile("skaven-dregs-renegade", "Master Moulder")),
    ).toContain("Verminous Valour");
  });

  it("the rank and file keep the unit's rules", () => {
    const rules = rulesOf(profile("giant-rats-renegade", "Giant Rat"));
    expect(rules).toContain("Fight in Extra Rank");
    expect(rules).not.toContain("Leader of the Pack");
  });

  it("v1.5: no Master Moulder in the unit", () => {
    expect(profile("giant-rats", "Master Moulder", v15)).toBeUndefined();
  });
});

describe("the Skaven draft's Plague Monks", () => {
  it("are a Regimental Unit", () => {
    expect(
      resolveStats("plague-monks-renegade", undefined, draft)[0].rules,
    ).toContain("Regimental Unit");
  });

  it("v1.5: they aren't", () => {
    expect(
      resolveStats("plague-monks-renegade", undefined, v15)[0].rules,
    ).not.toContain("Regimental Unit");
  });
});

describe("the draft's Master Moulder is one of the unit's Packmasters, upgraded", () => {
  afterEach(() => localStorage.clear());

  it("Giant Rats with 2 Packmasters, one a Master Moulder: 1 Packmaster left", () => {
    saveSupplementVersion("sk-renegade", "v1.5.2.2");
    const rats = parseArmyList(structuredClone(ratsList)).units.find((u) =>
      u.id.startsWith("giant-rats"),
    );
    const count = (/** @type {string} */ name) =>
      rats?.stats.find((s) => s.Name === name)?.count;
    expect(count("Packmaster")).toBe(1);
    expect(rats?.stats.map((s) => s.Name)).toContain("Master Moulder");
  });

  it("Skaven Dregs with a Packmaster upgraded: the Master Moulder alone", () => {
    saveSupplementVersion("sk-renegade", "v1.5.2.2");
    const dregs = parseArmyList(structuredClone(ratsList)).units.find((u) =>
      u.id.startsWith("skaven-dregs"),
    );
    const names = dregs?.stats.map((s) => s.Name);
    expect(names).toContain("Master Moulder");
    expect(names).not.toContain("Packmaster");
  });
});
