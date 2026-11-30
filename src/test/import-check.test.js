import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { loadArmy } from "./helpers.js";

// A file that isn't an Old World Builder list fails up front, saying what's
// wrong, not deep inside the parser
describe("checking an imported list", () => {
  it.each([
    [{ army: "empire-of-man", core: "lots" }, /"core" isn't a list of units/],
    [
      { army: "empire-of-man", core: [{ points: 100 }] },
      /unit 1 in "core" has no name/,
    ],
    [
      { army: "empire-of-man", characters: [null] },
      /unit 1 in "characters" has no name/,
    ],
    [{ army: "empire-of-man", core: [] }, /no units/],
    [{ hello: "world" }, /Unrecognised army list format/],
  ])("%j", (json, message) => {
    expect(() => parseArmyList(json)).toThrow(message);
  });

  it("a real list passes", () => {
    expect(loadArmy("dark-elves").units.length).toBeGreaterThan(0);
  });
});
