import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { defined } from "./typed.js";
import { parseArmyList } from "../army.js";

const army = parseArmyList(
  JSON.parse(
    fs.readFileSync("src/test/fixtures/dwarfs-runes.owb.json", "utf8"),
  ),
);
/** @param {RegExp} name */
const unit = (name) => defined(army.units.find((u) => name.test(u.name)));
/** @param {import("../types").Unit} u @param {string} role */
const weapons = (u, role) =>
  (u.fighters ?? [])
    .filter((f) => f.role === role)
    .flatMap((f) => f.weapons.map((w) => `${w.name} ${w.ap}`));

describe("Gromril Weapons: a hand weapon has AP -1", () => {
  it("a Longbeard's hand weapon is AP -1; their champion's runic one is its own", () => {
    const longbeards = unit(/^Longbeard/);
    expect(weapons(longbeards, "rider")).toEqual(["Gromril Hand Weapon -1"]);
    expect(weapons(longbeards, "champion")).toEqual(["Runic Hand Weapon —"]);
  });

  it("the Anvil of Doom's crew fight with gromril hand weapons", () => {
    expect(weapons(unit(/Anvil of Doom/), "crew")).toEqual([
      "Gromril Hand Weapon -1",
    ]);
  });

  it("not a unit without the rule, nor a great weapon", () => {
    expect(weapons(unit(/^Thunderer/), "rider")).toEqual([
      "Hand Weapon —",
      "Great Weapon -2",
    ]);
  });
});
