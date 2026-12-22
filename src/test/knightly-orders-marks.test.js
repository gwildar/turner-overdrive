import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { importArmy, convertArmyFile } from "../army.js";
import { armyFromList } from "../parsers/army-from-list.js";
import { UNIT_STATS } from "../data/units.js";

/** @param {string} file */
async function load(file) {
  const json = JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8"));
  return importArmy(
    file.endsWith(".bb.json") ? await convertArmyFile(json) : json,
    json,
  ).units;
}

/**
 * An Empire unit whose list chose these rules
 * @param {string} id - its unit key
 * @param {string[]} rules
 */
const listed = (id, rules) =>
  armyFromList({
    format: "list",
    name: "test",
    army: "empire-of-man",
    composition: "",
    points: 100,
    units: [
      {
        id: `${id}.1`,
        name: id,
        category: "special",
        strength: 5,
        points: 100,
        equipment: [],
        armour: [],
        // what it chose: its rules are its data's
        options: rules,
        rules: [],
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

/**
 * Its rules, by id, or by name without brackets when the name has no id
 * ("Hatred (Undead models)" is "hatred")
 * @param {{ specialRules: { id: string | null, displayName: string }[] }} u
 */
const ids = (u) =>
  u.specialRules.map(
    (r) => r.id ?? r.displayName.replace(/\s*\(.*\)$/, "").toLowerCase(),
  );

/**
 * What the data gives a unit: its rules, and the rules its list may choose
 * @param {string} key
 */
function dataOf(key) {
  const entry = /** @type {any} */ (UNIT_STATS)[key];
  const es = Array.isArray(entry) ? entry : [entry];
  const of = (/** @type {string} */ f) =>
    es.flatMap((/** @type {any} */ e) => [
      ...(e.shared?.[f] ?? []),
      ...(e[f] ?? []),
    ]);
  return { rules: of("rules"), optional: of("optionalRules") };
}

// A Knightly Order's rules: Hatred and the like for all its knights, more
// for a Grand Master, a Chapter Master and Inner Circle Knights
// (tow.whfb.app, Knightly Orders of the Empire)
describe("the Knightly Orders", () => {
  it("each order grants its rules to all its knights", () => {
    const knights = listed("empire-knights", ["Order of the Knights of Morr"]);
    expect(ids(knights)).toContain("hatred");
    expect(ids(knights)).not.toContain("fear");
    expect(ids(listed("empire-knights", ["Order of the Blazing Sun"]))).toEqual(
      expect.arrayContaining(["evasive", "flaming attacks"]),
    );
    expect(
      ids(listed("empire-knights", ["Order of the White Wolf"])),
    ).toContain("furious charge");
  });

  it("and more to a Grand Master, a Chapter Master and Inner Circle Knights", () => {
    for (const [id, rules] of /** @type {[string, string[]][]} */ ([
      [
        "inner-circle-knights",
        ["Inner Circle", "Order of the Knights of Morr"],
      ],
      ["chapter-master", ["Order of the Knights of Morr"]],
    ]))
      expect(ids(listed(id, rules))).toEqual(
        expect.arrayContaining(["hatred", "fear", "magical attacks"]),
      );
    expect(
      ids(listed("grand-master", ["Order of the Knights Panther"])),
    ).toEqual(expect.arrayContaining(["hatred", "magic resistance"]));
  });

  it("a Battle Builder Grand Master of the Fiery Heart has its Hatred", async () => {
    const gm = (await load("empire-grand-army.bb.json")).find((u) =>
      u.id.startsWith("grand-master"),
    );
    expect(ids(/** @type {any} */ (gm))).toEqual(
      expect.arrayContaining(["order of the fiery heart", "hatred"]),
    );
  });

  it("a rule the list already names isn't granted twice", async () => {
    const inner = (await load("knightly-order-morr.owb.json")).find((u) =>
      u.id.startsWith("inner-circle-knights"),
    );
    const named = /** @type {any} */ (inner).specialRules.map(
      (/** @type {{ displayName: string }} */ r) => r.displayName.toLowerCase(),
    );
    expect(named.length).toBe(new Set(named).size);
  });

  it("the knights' data offers the orders", () => {
    for (const key of [
      "empire-knights",
      "inner-circle-knights",
      "demigryph-knights",
      "grand-master",
      "chapter-master",
    ])
      expect(dataOf(key).optional, key).toEqual(
        expect.arrayContaining([
          "Order of the Blazing Sun",
          "Order of the Fiery Heart",
          "Order of the Knights of Morr",
          "Order of the Knights Panther",
          "Order of the White Wolf",
        ]),
      );
  });
});

// Every model that may take a god's Mark has the Marks of Chaos rule
// (tow.whfb.app, Warriors of Chaos)
describe("Marks of Chaos", () => {
  it("is in the data of each unit that may take a god's Mark", () => {
    for (const key of [
      "chaos-warriors",
      "chaos-knights",
      "chaos-lord",
      "exalted-champion",
      "champion-of-ruin",
      "chosen-chaos-chariot",
    ])
      expect(dataOf(key).rules, key).toContain("Marks of Chaos");
  });
});
