import { partial, testArmy } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { renderMovementStatsContext } from "../movement/views/movement.js";
import { saveCharacterAssignments } from "../state.js";

/**
 * A crewed unit from its profiles, in data order
 * @param {string} name
 * @param {Array<Record<string, any>>} profiles
 * @param {string[]} [rules]
 * @returns {import("../types").Unit}
 */
function crewed(name, profiles, rules = []) {
  return partial({
    id: `${name.toLowerCase().replace(/\W+/g, "-")}.test`,
    name,
    category: "rare",
    strength: 1,
    mount: null,
    stats: profiles.map((p) => ({ Ld: "-", M: "-", crewed: true, ...p })),
    specialRules: rules.map((displayName) => ({ displayName })),
  });
}

/** @param {import("../types").Unit} unit */
function movementText(unit) {
  return renderMovementStatsContext(testArmy({ units: [unit] }))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

describe("Movement of crewed units", () => {
  beforeEach(() => saveCharacterAssignments({}));

  it("a chariot moves at its beasts' M, and flies if it has Fly", () => {
    const skycutter = crewed(
      "Lothern Skycutter",
      [
        { Name: "Lothern Skycutter", troopType: ["HCh"] },
        { Name: "Sea Guard Crew (x3)", Ld: "8", troopType: ["HCh"] },
        { Name: "Swiftfeather Roc (x1)", M: "2", troopType: ["HCh"] },
      ],
      ["Fly (10)"],
    );
    const text = movementText(skycutter);
    expect(text).toContain("Lothern Skycutter");
    expect(text).toMatch(/Fly:? 10" · March 20"/);
    expect(text).toContain('2" · March 4"');
  });

  it("a chariot with no beasts moves at its own M", () => {
    const tank = crewed("Steam Tank", [
      { Name: "Steam Tank", M: "4", troopType: ["HCh"] },
      { Name: "Engineer Commander (x1)", Ld: "8", troopType: ["HCh"] },
    ]);
    expect(movementText(tank)).toContain('4" · March 8"');
  });

  it("a monster with crew moves at the monster's M", () => {
    const stegadon = crewed("Stegadon", [
      { Name: "Stegadon", M: "6", troopType: ["Be"] },
      { Name: "Skink Crew (x5)", Ld: "6", troopType: ["Be"] },
    ]);
    expect(movementText(stegadon)).toContain('6" · March 12"');
  });

  it("a Steam Tank, an Iron Daemon and Undead can't march", () => {
    for (const rule of [
      "Steam Power",
      "Lumbering Destruction",
      "Nehekharan Undead",
      "Necromantic Undead",
    ]) {
      const text = movementText(
        crewed("Engine", [{ Name: "Engine", M: "4", Ld: "8" }], [rule]),
      );
      expect(text).toContain('4" · No march');
      expect(text).not.toContain("Ld");
    }
  });

  it("Undead that fly march by flying, with no test", () => {
    const text = movementText(
      crewed(
        "Winged Warsphinx",
        [{ Name: "Winged Warsphinx", M: "6", Ld: "8", crewed: false }],
        ["Nehekharan Undead", "Fly (9)"],
      ),
    );
    expect(text).toContain('6" · No march');
    expect(text).toMatch(/Fly:? 9" · March 18", no Ld test/);
  });

  it("a war machine moves at its crew's M and can't march", () => {
    const cannon = crewed("Great Cannon", [
      { Name: "Great Cannon", troopType: ["WM"] },
      { Name: "Crew (x3)", M: "4", Ld: "7", troopType: ["WM"] },
    ]);
    const text = movementText(cannon);
    expect(text).toContain('4" · No march');
  });
});
