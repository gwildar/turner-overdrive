// The Crusader's Vow (Errantry Crusades) replaces the Knight's Vow and
// gives Veteran, as the Exile's Vow does for its own.
import { describe, it, expect } from "vitest";
import { defined } from "./typed.js";
import { importArmy } from "../army.js";
import { findAnyRule } from "../data/special-rules.js";
import fixture from "./fixtures/bretonnia-charge.owb.json";

describe("The Crusader's Vow", () => {
  const army = importArmy(fixture);
  const knights = defined(
    army.units.find((u) => u.id.startsWith("knights-errant")),
  );
  const ids = knights.specialRules.map((r) => r.id);

  it("replaces the Knight's Vow", () => {
    expect(ids).toContain("the crusader's vow");
    expect(ids).not.toContain("the knights vow");
  });

  it("gives Veteran", () => {
    expect(ids).toContain("veteran");
  });
});

describe("Warpstone Weapons", () => {
  it("is never its mount's", () => {
    expect(findAnyRule("warpstone weapons")?.riderOnly).toBe(true);
  });
});
