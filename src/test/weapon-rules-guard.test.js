/**
 * Screens show weapon rules and notes as the data gives them: no code
 * splits or reads rule text to find a weapon's rules
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/** @param {string} dir @returns {string[]} */
const filesIn = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory())
      return p === path.join("src", "test") ? [] : filesIn(p);
    return /\.(js|ts)$/.test(e.name) ? [p] : [];
  });

/** The weapon code, where `rulesText` was a weapon's rules as one string */
const WEAPON_CODE =
  /^src\/(combat|shooting)\/|^src\/parsers\/profiles\.js$|^src\/types\.d\.ts$/;

describe("no code splits weapon rule text", () => {
  it.each(["weaponHasRule", "withImpliedRules", "splitRules"])(
    "%s is gone",
    (name) =>
      expect(
        filesIn("src").filter((f) => fs.readFileSync(f, "utf8").includes(name)),
      ).toEqual([]),
  );

  it("weapons have no rulesText", () =>
    expect(
      filesIn("src")
        .filter((f) => WEAPON_CODE.test(f.split(path.sep).join("/")))
        .filter((f) => fs.readFileSync(f, "utf8").includes("rulesText")),
    ).toEqual([]));

  it("no code reads a weapon's rules or range from text", () =>
    expect(
      filesIn("src").filter((f) =>
        /\/\^breath weapon\/i|item\.effect\s*\?*\.match/.test(
          fs.readFileSync(f, "utf8"),
        ),
      ),
    ).toEqual([]));
});
