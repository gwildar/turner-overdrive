/**
 * A shooting unit's weapon rules, split from their parsed rules: those every weapon has go
 * with the unit's name, those only some have stay on those weapons
 */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { shootingRows, splitWeaponRules } from "../shooting/rules/shooting.js";
import { parseWeaponRules } from "../parsers/weapon-rules.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

const rows = shootingRows(importArmy(exiles)).weaponRows;
/** @param {RegExp} name */
const rowsOf = (name) => rows.filter((r) => name.test(r.unitName));

describe("splitWeaponRules", () => {
  it("two longbow rows share Volley Fire and Armour Bane", () => {
    const bow = rowsOf(/peasant bowm/i)[0];
    const { shared } = splitWeaponRules([bow, bow], []);
    expect(shared).toEqual(new Set(["Armour Bane (1)", "Volley Fire"]));
  });

  it("reads the weapons' parsed rules", () => {
    const row = { weapon: { parsedRules: parseWeaponRules(["Volley Fire"]) } };
    expect(splitWeaponRules([row, row], []).shared).toEqual(
      new Set(["Volley Fire"]),
    );
  });

  it("the same rule with another parameter is on each weapon", () => {
    /** @param {string} rule */
    const row = (rule) => ({
      weapon: { parsedRules: parseWeaponRules([rule]) },
    });
    const { shared, specific } = splitWeaponRules(
      [row("Armour Bane (1)"), row("Armour Bane (2)")],
      [],
    );
    expect(shared.size).toBe(0);
    expect(specific).toEqual(new Set(["armour bane"]));
  });

  it("a rule written with a note stays on its weapon", () => {
    const row = {
      weapon: {
        parsedRules: parseWeaponRules([
          "Multiple Wounds (D3). No armour saves.",
        ]),
      },
    };
    const { shared, specific } = splitWeaponRules([row], []);
    expect(shared.size).toBe(0);
    expect(specific.size).toBe(0);
  });

  it("a rule the unit has as a chip is shared", () =>
    expect(
      splitWeaponRules(
        [{ weapon: { parsedRules: parseWeaponRules(["Volley Fire"]) } }],
        ["Volley Fire"],
      ).shared,
    ).toEqual(new Set(["Volley Fire"])));

  it("the Bombard's grapeshot rule stays on the grapeshot", () => {
    const { shared, specific } = splitWeaponRules(rowsOf(/bombard/i), []);
    expect(specific).toContain("needs more nails");
    expect(shared).not.toContain("needs more nails");
  });
});
