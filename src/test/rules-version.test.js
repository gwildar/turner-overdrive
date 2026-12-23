/**
 * A rule is looked up in the army's own rules version: a Renegade army
 * gets its version's text and effects, a legacy army the legacy ones
 */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { getRuleset, resolveSpecialRules } from "../parsers/resolve.js";
import { SUPPLEMENT_VERSIONS } from "../data/supplements/index.js";
import { CORE_RULES, findAnyRule, findRule } from "../data/special-rules.js";
import { plainChip } from "../core/rules/step-chips.js";
import { rulesOf, joinBlockers } from "../core/rules/characters.js";
import { detectChargeMods } from "../movement/rules/charge.js";
import { partial } from "./typed.js";
import deRenegade from "./fixtures/de-renegade.owb.json";
import menAtArms from "./fixtures/bretonnia-men-at-arms.owb.json";

const RULESETS = Object.entries(SUPPLEMENT_VERSIONS).flatMap(
  ([composition, versions]) =>
    versions.map((v) => getRuleset(composition, v.id)),
);

/** A unit of a rules version with these rules @param {string} version @param {string} rules */
const unitOf = (version, rules) => {
  const [composition, id] = version.split(" ");
  return /** @type {import("../types").Unit} */ (
    partial({
      id: `unit.${rules}`,
      name: rules,
      stats: [],
      magicItems: [],
      mount: null,
      rulesVersion: version,
      specialRules: resolveSpecialRules(rules, getRuleset(composition, id)),
    })
  );
};

describe("findRule", () => {
  it.each(RULESETS.map((r) => /** @type {const} */ ([r.rulesVersion, r])))(
    "finds %s's own rules by every name, as its units' rules are read",
    (version, { ruleIndex }) => {
      const core = new Set(CORE_RULES);
      const wrong = [...ruleIndex]
        .filter(([name, rule]) => {
          const found = findRule(name, version);
          // two legacy rules may share an alias: any legacy one will do
          return core.has(rule) ? !(found && core.has(found)) : found !== rule;
        })
        .map(([name]) => name);
      expect(wrong).toEqual([]);
    },
  );

  it("finds the legacy rule for a legacy army", () => {
    for (const rule of CORE_RULES)
      expect(CORE_RULES).toContain(findRule(rule.id, null));
  });
});

it("what's looked up whatever the version is the same in all of them", () => {
  const same = /** @type {const} */ ([
    "param",
    "wardInBrackets",
    "mountKind",
    "icon",
    "tint",
    "causesTerror",
  ]);
  const differ = RULESETS.flatMap(({ rulesVersion, ruleIndex }) =>
    [...ruleIndex].flatMap(([name]) =>
      same
        .filter(
          (f) => findRule(name, rulesVersion)?.[f] !== findAnyRule(name)?.[f],
        )
        .map((f) => `${rulesVersion} ${name}: ${f}`),
    ),
  );
  expect(differ).toEqual([]);
});

describe("a Renegade army", () => {
  it("and its units name their rules version; a legacy army has none", () => {
    localStorage.clear();
    const legacy = importArmy(/** @type {any} */ (menAtArms));
    expect(legacy.rulesVersion).toBeUndefined();
    expect(legacy.units.every((u) => !u.rulesVersion)).toBe(true);
    const renegade = importArmy(/** @type {any} */ (deRenegade));
    const version = `de-renegade ${renegade.supplementVersion}`;
    expect(renegade.rulesVersion).toBe(version);
    expect(renegade.units.every((u) => u.rulesVersion === version)).toBe(true);
  });

  it("opens its version's text for a rule a panel names", () => {
    const text = (/** @type {string | null} */ version) =>
      plainChip("Dark Runes", { version })?.text;
    expect(text("de-renegade v1.5.2.2")).toBe(
      findRule("dark runes", "de-renegade v1.5.2.2")?.description,
    );
    expect(text("de-renegade v1.5.2.2")).not.toBe(text(null));
    // v1.5 leaves it as in the legacy rules
    expect(text("de-renegade v1.5")).toBe(text(null));
  });

  it("has its version's rules when its rules' data is read", () => {
    const unit = unitOf("cd-renegade v1.5.2.2", "Blackshard Armour");
    expect(rulesOf(unit)[0]).toBe(unit.specialRules[0]);
  });

  it.each([
    ["de-renegade v1.5.2.2", "First to the Fray", 3],
    ["ok-renegade v1.5.2.2", "Ravenous Hunger", 0],
  ])("%s: %s still changes its charge", (version, rule, range) => {
    expect(detectChargeMods(unitOf(version, rule), null)).toMatchObject([
      { source: rule, range },
    ]);
  });

  it("of Skaven keeps Warpstone Weapons off its mounts", () => {
    const rule = findRule("Warpstone Weapons", "sk-renegade v1.5.2.2");
    expect(rule?.riderOnly).toBe(true);
  });

  it("of Daemons keeps its joining rules", () => {
    const daemon = (/** @type {string} */ rules) =>
      unitOf("doc-renegade v1.5.2.1", rules);
    const khorne = daemon("Daemonic, Daemon of Khorne");
    expect(joinBlockers(khorne, khorne)).toEqual([]);
    expect(
      joinBlockers(khorne, daemon("Daemonic, Daemon of Slaanesh")),
    ).toEqual(["Daemon of Khorne"]);
    expect(joinBlockers(daemon("Close Order"), daemon("Daemonic"))).toEqual([
      "Daemonic",
    ]);
  });
});
