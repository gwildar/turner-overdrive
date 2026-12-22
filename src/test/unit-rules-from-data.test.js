// A unit's special rules come from the rules data, with what its list
// chose: the list says which options it took, not which rules it has.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { importArmy, convertArmyFile } from "../army.js";
import { armyFromList } from "../parsers/army-from-list.js";

/**
 * A one-unit list
 * @param {string} army
 * @param {string} id - its unit key
 * @param {{ rules?: string[], options?: string[], grantedRules?: string[] }} listed
 */
const listed = (army, id, { rules = [], options = [], grantedRules }) =>
  armyFromList({
    format: "list",
    name: "test",
    army,
    composition: "",
    points: 100,
    units: [
      {
        id: `${id}.1`,
        name: id,
        category: "core",
        strength: 10,
        points: 100,
        equipment: [],
        armour: [],
        options,
        ...(grantedRules ? { grantedRules } : {}),
        rules,
        items: [],
        mount: null,
        command: [],
        lores: [],
        activeLore: null,
        wizardLevel: null,
        detachments: [],
      },
    ],
  }).units[0];

/** @param {import("../types").Unit} u */
const names = (u) => u.specialRules.map((r) => r.displayName);

/** @param {string} file */
async function load(file) {
  const json = JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
    json,
  ).units;
}

describe("a unit's rules come from the data", () => {
  it("whatever its list names (an Orc Mob's Furious Charge)", () => {
    const mob = listed("orcs-and-goblins", "orc-mob", {
      rules: ["Close Order", "Made-up Rule"],
    });
    expect(names(mob)).toContain("Furious Charge");
    expect(names(mob)).not.toContain("Made-up Rule");
  });

  it("with the options its list chose (Ambushers)", () => {
    const mob = listed("orcs-and-goblins", "orc-mob", {
      options: ["Ambushers"],
    });
    expect(names(mob)).toContain("Ambushers");
  });

  it("an option replaces the rules its data says (Marauders: Open Order for Close Order)", () => {
    const marauders = listed("warriors-of-chaos", "chaos-marauders", {
      options: ["Open Order"],
    });
    expect(names(marauders)).toContain("Open Order");
    expect(names(marauders)).not.toContain("Close Order");
    expect(names(listed("warriors-of-chaos", "chaos-marauders", {}))).toContain(
      "Close Order",
    );
  });

  it("a listed rule the data says it may choose is chosen (a Knightly Order)", () => {
    const knights = listed("empire-of-man", "empire-knights", {
      rules: ["Close Order", "Order of the Knights of Morr"],
    });
    expect(names(knights)).toContain("Order of the Knights of Morr");
  });

  it("a chosen rule with a value wins over the same without (Fly (9))", () => {
    const prince = listed(
      "daemons-of-chaos",
      "daemon-prince-daemons-of-chaos",
      {
        options: ["Fly"],
        grantedRules: ["Fly (9)"],
      },
    );
    expect(names(prince).filter((n) => n.startsWith("Fly"))).toEqual([
      "Fly (9)",
    ]);
  });

  it("not its detachments' models' (a Beast Pack's Forest Cats)", () => {
    const pack = listed("wood-elf-realms", "wood-elf-beast-pack", {});
    expect(names(pack)).toContain("Run with the Pack");
    expect(names(pack)).not.toContain("Razor Tusks");
    expect(names(pack).some((n) => n.startsWith("Armour Bane"))).toBe(false);
  });

  it("a rule a Battle Builder option grants isn't an item of its name", async () => {
    const gm = (await load("empire-grand-army.bb.json")).find((u) =>
      u.id.startsWith("grand-master"),
    );
    expect(gm?.magicItems.map((i) => i.name)).not.toContain(
      "Order of the Fiery Heart",
    );
    expect(
      gm?.specialRules.filter((r) => r.id === "order of the fiery heart"),
    ).toHaveLength(1);
  });
});
