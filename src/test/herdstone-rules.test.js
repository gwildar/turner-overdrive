/**
 * The Herdstone: its placing and control, then its five special rules,
 * each in its own phase (tow.whfb.app, Herdstones)
 */
import { describe, it, expect } from "vitest";
import { UNIT_STATS } from "../data/units.js";
import { resolveSpecialRules } from "../parsers/resolve.js";

const herdstone = /** @type {any} */ (UNIT_STATS).herdstone[0];
const rules = resolveSpecialRules(herdstone.rules.join(", "));
/** @param {string} name */
const rule = (name) => rules.find((r) => r.displayName === name);

describe("the Herdstone's rules", () => {
  it.each([
    "Herdstones",
    "A Tingle in the Air",
    "Bestial Fury",
    "Dark Sorcery",
    "Fearsome Edifice",
    "Victory Points",
  ])("has %s, a rule the app knows", (name) => {
    expect(rule(name)?.id).toBeTruthy();
  });

  it("its Bestial Fury is the Herdstone's, not the Vampire Counts'", () => {
    expect(rule("Bestial Fury")?.description).toMatch(/re-roll To Wound/i);
  });

  it("Herdstones covers placing and control, at deployment", () => {
    const own = rule("Herdstones");
    expect(own?.phases).toEqual(["deployment"]);
    expect(own?.description).not.toMatch(/Magic Resistance|re-roll|Casting/);
  });

  it("a list that names only Herdstones still gets the five", () => {
    expect(rule("Herdstones")?.grantsRules).toEqual(herdstone.rules.slice(1));
  });

  it("Victory Points shows when scoring", () => {
    expect(rule("Victory Points")?.phases).toContain("scoring");
  });
});
