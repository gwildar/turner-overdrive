import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import { importArmy, convertArmyFile } from "../army.js";

/**
 * A fixture list, imported
 * @param {string} file
 */
async function load(file) {
  const json = JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
    json,
  );
}

/**
 * @param {import("../types").Unit} u
 * @param {string} stat
 */
const stat = (u, stat) => Number(/** @type {any} */ (u.stats[0])[stat]);
/** @param {import("../types").Unit} u */
const ruleIds = (u) => u.specialRules.map((r) => r.id);

// A Renegade Crowns character takes one Infamous Origin: its characteristic
// changes and its rules, and none of the other origins' (tow.whfb.app)
describe("Infamous Origins", () => {
  /** @type {import("../types").Unit[]} */
  let owb;
  /** @type {import("../types").Unit[]} */
  let bb;
  beforeAll(async () => {
    owb = (await load("renegade-crowns.owb.json")).units;
    bb = (await load("renegade-crowns.bb.json")).units;
  });
  /**
   * @param {import("../types").Unit[]} units
   * @param {string} id
   */
  const unit = (units, id) => {
    const u = units.find((x) => x.id === id);
    if (!u) throw new Error(`no ${id}`);
    return u;
  };

  it("The Renegade Knight (OWB): +1 WS and S, Noble Disdain and Veteran", () => {
    const u = unit(owb, "renegade-prince.tualxdrsx");
    expect([stat(u, "WS"), stat(u, "S")]).toEqual([7, 5]);
    expect(ruleIds(u)).toEqual(
      expect.arrayContaining(["noble disdain", "veteran"]),
    );
    expect(u.specialRules.filter((r) => !r.id)).toEqual([]);
    for (const other of ["tilean stoicism", "hold the line!", "feint & dodge"])
      expect(ruleIds(u)).not.toContain(other);
  });

  it("The Wandering Diestro (OWB): +2 WS and Feint & Dodge", () => {
    const u = unit(owb, "renegade-captain.mnfa");
    expect(stat(u, "WS")).toBe(7);
    expect(ruleIds(u)).toContain("feint & dodge");
    for (const other of ["tilean stoicism", "hold the line!", "noble disdain"])
      expect(ruleIds(u)).not.toContain(other);
  });

  it("The Noble Outlaw (Battle Builder): +1 BS and Ld, Hold the Line!", () => {
    const u = unit(bb, "renegade-prince.bb0");
    expect([stat(u, "BS"), stat(u, "Ld")]).toEqual([5, 9]);
    expect(ruleIds(u)).toContain("hold the line!");
    // its name is the item's, not an unknown rule
    expect(u.specialRules.filter((r) => !r.id)).toEqual([]);
    for (const other of [
      "tilean stoicism",
      "stubborn",
      "noble disdain",
      "feint & dodge",
    ])
      expect(ruleIds(u)).not.toContain(other);
  });
});
