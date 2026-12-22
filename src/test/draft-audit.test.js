// Unit rules the Renegade drafts give that the data didn't have, from the
// rules audit before the switch to unit rules from data. Each draft's
// units, as the data gives them.
import { describe, it, expect } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";

/** @param {string} comp @param {string} version @param {string} unit */
function rulesOf(comp, version, unit) {
  const stats = resolveStats(unit, unit, getRuleset(comp, version));
  return stats.map((s) => ({ name: s.Name, rules: s.rules ?? [] }));
}
/** @param {string} comp @param {string} version @param {string} unit */
const allRules = (comp, version, unit) => [
  ...new Set(rulesOf(comp, version, unit).flatMap((p) => p.rules)),
];

describe("Skaven draft v1.5.2.2", () => {
  const sk = (/** @type {string} */ u) =>
    allRules("sk-renegade", "v1.5.2.2", u);
  it("Globadiers have Life is Cheap", () =>
    expect(sk("poisoned-wind-globadiers")).toContain("Life is Cheap"));
  it("Rat Ogres have no Safe from Harm", () =>
    expect(sk("rat-ogres")).not.toContain("Safe from Harm"));
  it("the Screaming Bell's Warpstone Weapons are its Rat Ogre's only", () => {
    const lines = rulesOf("sk-renegade", "v1.5.2.2", "screaming-bell");
    const with_ = lines.filter((p) => p.rules.includes("Warpstone Weapons"));
    expect(with_.map((p) => p.name)).toEqual(["Rat Ogre Crew (x1)"]);
  });
});

describe("Ogre Kingdoms draft v1.5.2.2", () => {
  const ok = (/** @type {string} */ u) =>
    allRules("ok-renegade", "v1.5.2.2", u);
  it.each(["hunter", "firebelly", "butcher", "slaughtermaster"])(
    "%s has Ogre Kingdoms Charge, not Ogre Charge",
    (u) => {
      expect(ok(u)).toContain("Ogre Kingdoms Charge");
      expect(ok(u)).not.toContain("Ogre Charge");
    },
  );
  it("the Hunter has Ogre Club and Vanguard", () =>
    expect(ok("hunter")).toEqual(
      expect.arrayContaining(["Ogre Club", "Vanguard"]),
    ));
  it("Gnoblar Trappers have Entourage", () =>
    expect(ok("gnoblar-trappers")).toContain("Entourage"));
  it("Stonehorn Riders have Stomp Attacks (D3)", () =>
    expect(ok("stonehorn-riders")).toContain("Stomp Attacks (D3)"));
  it("v1.5 keeps the legacy Hunter", () =>
    expect(allRules("ok-renegade", "v1.5", "hunter")).toContain("Ogre Charge"));
});

describe("Vampire Counts draft v1.5.3.1", () => {
  const vc = (/** @type {string} */ u) =>
    allRules("vc-renegade", "v1.5.3.1", u);
  it("a Tomb Banshee's Wailing Dirge is (-1)", () =>
    expect(vc("tomb-banshee")).toContain("Wailing Dirge (-1)"));
  it("a Wight Lord has no Wailing Dirge", () =>
    expect(vc("wight-lord").some((r) => r.startsWith("Wailing Dirge"))).toBe(
      false,
    ));
});

describe("Daemons of Chaos draft v1.5.2.1", () => {
  const doc = (/** @type {string} */ u) =>
    allRules("doc-renegade", "v1.5.2.1", u);
  it("Nurglings have Scouts", () =>
    expect(doc("nurglings")).toContain("Scouts"));
  it("a Keeper of Secrets has one Stomp Attacks, (D3+1)", () =>
    expect(
      doc("keeper-of-secrets").filter((r) => r.startsWith("Stomp")),
    ).toEqual(["Stomp Attacks (D3+1)"]));
});

describe("Dark Elves draft v1.5.2.2", () => {
  it("Sisters of Slaughter aren't Loners", () =>
    expect(
      allRules("de-renegade", "v1.5.2.2", "sisters-of-slaughter"),
    ).not.toContain("Loner"));
});

describe("Skaven draft v1.5.2.2 Weapon Teams", () => {
  it("are Skirmishers, not Open Order", () => {
    const rules = allRules("sk-renegade", "v1.5.2.2", "weapon-team");
    expect(rules).toContain("Skirmishers");
    expect(rules).not.toContain("Open Order");
  });
  it("are Open Order in v1.5", () =>
    expect(allRules("sk-renegade", "v1.5", "weapon-team")).toContain(
      "Open Order",
    ));
});
