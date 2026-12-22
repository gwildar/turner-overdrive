import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import { importArmy, convertArmyFile } from "../army.js";

/** @param {string} file */
async function units(file) {
  const json = JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
    json,
  ).units;
}

// Kit with a rule of its name brings the rule, whether or not the list
// names it: a Shugengan's Crown of Horns, a Bastiladon's Ark of Sotek
describe("kit named like a rule", () => {
  /** @type {Record<string, import("../types").Unit[]>} */
  const lists = {};
  beforeAll(async () => {
    for (const f of [
      "grand-cathay.bb.json",
      "lizardmen.owb.json",
      "sk-renegade.owb.json",
      "beastmen-a.bb.json",
    ])
      lists[f] = await units(f);
  });
  /**
   * The rule ids of each unit of the list whose id starts so
   * @param {string} file
   * @param {string} id
   */
  const rulesOf = (file, id) =>
    lists[file]
      .filter((u) => u.id.startsWith(id))
      .map((u) => u.specialRules.map((r) => r.id));

  it.each([
    ["grand-cathay.bb.json", "shugengan", "crown of horns"],
    // the kit its list chose in place of its Ark of Sotek, and its howdah
    ["lizardmen.owb.json", "bastiladon", "solar engine"],
    ["lizardmen.owb.json", "ancient-stegadon", "engine of the gods"],
    ["sk-renegade.owb.json", "warplock-jezzails", "pavise"],
  ])("%s: %s has %s", (file, id, rule) => {
    const all = rulesOf(file, id);
    expect(all.length).toBeGreaterThan(0);
    for (const rules of all) expect(rules).toContain(rule);
  });

  it("once, when the list names it too", () => {
    for (const rules of rulesOf("beastmen-a.bb.json", "bray-shaman"))
      expect(rules.filter((r) => r === "braystaff")).toHaveLength(1);
  });
});
