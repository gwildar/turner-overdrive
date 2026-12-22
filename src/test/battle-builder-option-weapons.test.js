/**
 * A Battle Builder option's weapons: the catalog's kit for an option
 * (`e`) can leave out the weapon its name gives ("Hand weapons, Long
 * spears": a hand weapon only), and it lists that weapon's rules as the
 * unit's. The weapon comes from the option's name, and its rules stay its
 * own: a long spear strikes first against charging enemies only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { bbToList } from "../parsers/from-battle-builder.js";
import { parseArmyList } from "../army.js";
import catalog from "../data/battle-builder-catalog.json";

const json = JSON.parse(
  fs.readFileSync("src/test/fixtures/grand-cathay.bb.json", "utf8"),
);
const levy = parseArmyList(bbToList(json, catalog)).units.find(
  (u) =>
    u.id.startsWith("peasant-levy") &&
    u.specialRules.some((r) => r.displayName === "Ambushers"),
);

const bloodthirster = parseArmyList(
  bbToList(
    JSON.parse(fs.readFileSync("src/test/fixtures/daemons.bb.json", "utf8")),
    catalog,
  ),
).units.find((u) => u.id.startsWith("bloodthirster"));

describe("a Battle Builder option's weapons", () => {
  it("a Bloodthirster with a Bloodflail has it", () => {
    expect(bloodthirster?.weapons.map((w) => w.name)).toContain("Bloodflail");
  });

  it("Peasant Levy with long spears have the Long Spear", () => {
    expect(levy?.weapons.map((w) => w.name)).toContain("Long Spear");
  });

  it("the long spear's rules are its own, not the unit's", () => {
    const rules = levy?.specialRules.map((r) => r.displayName) ?? [];
    expect(rules).not.toContain("Strike First");
    expect(rules).not.toContain("Fight in Extra Rank");
  });
});
