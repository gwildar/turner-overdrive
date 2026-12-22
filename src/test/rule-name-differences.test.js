// Rule names a list writes differently from the data: a curly apostrophe
// ("Sorcerer’s Curse"), and a Battle Builder choice of none ("No daemonic
// alignment"), which is no rule.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { importArmy, convertArmyFile } from "../army.js";
import { resolveSpecialRules } from "../parsers/resolve.js";
import { isNotARule } from "../parsers/list/rules.js";

/** @param {string} file @param {RegExp} unit */
async function rulesOf(file, unit) {
  const json = JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));
  const army = importArmy(await convertArmyFile(json));
  const u = army.units.find((x) => unit.test(x.id));
  return (u?.specialRules ?? []).map((r) => [r.displayName, r.id]);
}

describe("rule names", () => {
  it("a curly apostrophe finds the rule", () => {
    expect(resolveSpecialRules("Sorcerer’s Curse")[0]?.id).toBe(
      "sorcerers curse",
    );
  });

  it.each([
    ["chaos-dwarfs.bb.json", /^sorcerer-prophet/],
    ["chaos-dwarfs-garrison.bb.json", /^daemonsmith-sorcerer/],
  ])("%s: the Sorcerer's Curse once, as the data's rule", async (f, unit) => {
    const curses = (await rulesOf(f, unit)).filter(([n]) =>
      /curse/i.test(String(n)),
    );
    expect(curses).toEqual([["Sorcerer's Curse", "sorcerers curse"]]);
  });

  it("a choice of none is no rule", async () => {
    expect(isNotARule("No daemonic alignment")).toBe(true);
    const names = (await rulesOf("daemons.bb.json", /^daemon-prince/)).map(
      ([n]) => n,
    );
    expect(names).not.toContain("No daemonic alignment");
  });
});
