/**
 * Every weapon an army resolves carries its rules parsed, however it was
 * built: resolved weapons, shooting weapons, a model's kit, detachments,
 * and the combat card's rows
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { importArmy, convertArmyFile } from "../army.js";
import { parseWeaponRules } from "../parsers/weapon-rules.js";
import { withRuleFlags } from "../parsers/profiles.js";
import { shootingRows } from "../shooting/rules/shooting.js";

const FIXTURES = path.resolve("src/test/fixtures");
const files = fs
  .readdirSync(FIXTURES)
  .filter((f) => f.endsWith(".owb.json") || f.endsWith(".bb.json"));

/** @param {string} file */
async function load(file) {
  const json = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
  );
}

/** @param {any} unit */
const weaponsOf = (unit) => [
  ...(unit.weapons ?? []),
  ...(unit.shootingWeapons ?? []),
  ...Object.values(unit.modelKit ?? {}).flat(),
  ...(unit.detachments ?? []).flatMap(
    (/** @type {any} */ d) => d.weapons ?? [],
  ),
];

describe("every resolved weapon carries parsedRules", () => {
  it.each(files)("%s", async (file) => {
    const army = await load(file);
    for (const unit of army.units)
      for (const w of weaponsOf(unit).filter((w) => w && typeof w === "object"))
        expect(w.parsedRules, `${unit.name}: ${w.name}`).toEqual(
          parseWeaponRules(w.rules ?? []),
        );
  });

  it.each(files)("%s: every shooting row's weapon", async (file) => {
    const army = await load(file);
    for (const { weapon } of shootingRows(army).weaponRows)
      expect(weapon.parsedRules, weapon.name).toEqual(
        parseWeaponRules(weapon.rules ?? []),
      );
  });

  it("a combat card's row", () =>
    expect(
      withRuleFlags({ name: "x", rules: ["Cumbersome"] }).parsedRules.map(
        (r) => r.id,
      ),
    ).toEqual(["cumbersome"]));
});
