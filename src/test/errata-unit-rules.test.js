import { describe, it, expect } from "vitest";
import { UNIT_STATS } from "../data/units.js";

/**
 * Every rule a unit's data gives any of its profiles
 * @param {string} key - its unit key
 */
function rulesOf(key) {
  const entry = /** @type {any} */ (UNIT_STATS)[key];
  if (!entry) throw new Error(`no unit ${key}`);
  return (Array.isArray(entry) ? entry : [entry]).flatMap(
    (/** @type {any} */ e) => [
      ...(e.shared?.rules ?? []),
      ...(e.rules ?? []),
      ...(e.stats ?? []).flatMap((/** @type {any} */ s) => s.rules ?? []),
    ],
  );
}

// The rules the errata add to units' lists of special rules
// (tow.whfb.app, Errata & Amendments)
const ERRATA = /** @type {[string, string][]} */ ([
  ["barded-skeletal-steed", "Counter Charge"],
  ["bestigor-herd", "Furious Charge"],
  ["branchwraith", "Armour Bane (1)"],
  ["branchwraith", "Furious Charge"],
  ["chaos-knights", "Chaos Armour (6+)"],
  ["chaos-warriors", "Chaos Armour (6+)"],
  ["chaos-warriors", "Furious Charge"],
  ["chosen-chaos-warriors", "Furious Charge"],
  ["daemon-prince-warriors-of-chaos", "Stomp Attacks (D3+1)"],
  ["dryads", "Furious Charge"],
  ["empire-greatswords", "Furious Charge"],
  ["free-company-militia", "Furious Charge"],
  ["gor-herd", "Furious Charge"],
  ["gyrocopter", "Dispersed Formation"],
  ["orc-mob", "Furious Charge"],
  ["primal-warherd", "Furious Charge (Gors only)"],
  ["slayers", "Furious Charge"],
  ["warped-gors", "Furious Charge"],
]);

// Rules the units' pages list that the data had lost
// (tow.whfb.app, each unit's page)
describe("the units' pages' rules are in the data", () => {
  it.each([["brotherhood-of-grimnir", "Deathblow"]])("%s: %s", (key, rule) => {
    expect(rulesOf(key)).toContain(rule);
  });
});

describe("the errata's rules are in the units' data", () => {
  it.each(ERRATA)("%s: %s", (key, rule) => {
    expect(rulesOf(key)).toContain(rule);
  });
});
