import { testArmy, testUnit } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { fleeRoll } from "../movement/rules/flee.js";
import { renderFleeContext } from "../movement/views/flee.js";
import { saveCharacterAssignments } from "../state.js";
import { loadArmy } from "./helpers.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";

const rule = (id) => ({ id, displayName: id });
const unit = (rules, over = {}) =>
  testUnit({
    id: "u.1",
    name: "Test",
    category: "core",
    strength: 10,
    specialRules: rules.map(rule),
    magicItems: [],
    ...over,
  });

describe("fleeRoll: how a Flee roll differs from 2D6", () => {
  it("plain 2D6: not listed", () => {
    expect(fleeRoll(unit([]))).toBeNull();
  });

  it("Swiftstride, Resolute, re-roll 1s", () => {
    expect(fleeRoll(unit(["swiftstride"]))).toEqual({
      swiftstride: true,
      resolute: false,
      rerollOnes: false,
    });
    expect(fleeRoll(unit(["resolute"]))?.resolute).toBe(true);
    expect(
      fleeRoll(unit(["swiftstride", "finest warhorses"]))?.rerollOnes,
    ).toBe(true);
    expect(
      fleeRoll(
        unit([], {
          magicItems: MAGIC_ITEMS.filter(
            (i) => i.name === "Da Banner of Da Nomadz",
          ),
        }),
      )?.rerollOnes,
    ).toBe(true);
  });

  it("Swiftstride only if everyone in the unit has it", () => {
    const onFoot = unit([], { id: "c.1", category: "characters" });
    expect(fleeRoll(unit(["swiftstride"]), [onFoot])).toBeNull();
  });
});

describe("Flee Rolls panel", () => {
  beforeEach(() => saveCharacterAssignments({}));

  it("lists the Bretonnian knights (Swiftstride, Finest Warhorses), not foot troops", () => {
    const html = renderFleeContext(loadArmy("bretonnia"));
    const text = html.replace(/<[^>]+>/g, " ");
    expect(text).toContain("Flee Rolls");
    expect(text).toMatch(/Grail Knight/);
    expect(text).toContain("Swiftstride: may roll an additional D6");
    expect(text).not.toMatch(/Peasant Bowm/);
  });

  it("nothing when every unit flees 2D6", () => {
    expect(renderFleeContext(testArmy({ units: [unit([])] }))).toBe("");
  });
});
