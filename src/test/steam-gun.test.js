/**
 * The Steam Gun has a Dwarf version (a Gyrocopter's: S3, AP -1) and an
 * Empire version (a Steam Tank's: S2, no armour saves)
 */
import { describe, it, expect } from "vitest";
import { resolveShootingWeapons } from "../parsers/weapons.js";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";
import dwarfsBb from "./fixtures/dwarfs.bb.json";

/** @param {string} kit */
const weaponOf = (kit) => resolveShootingWeapons([kit])[0];

describe("the Steam Gun", () => {
  it("a Dwarfs list's is the Dwarf one: S3, AP -1, Breath Weapon", () => {
    expect(weaponOf("Steam gun {dwarfs}")).toMatchObject({
      name: "Steam Gun (Dwarfs)",
      s: "3",
      ap: "-1",
      rules: ["Breath Weapon"],
    });
  });

  it("an Empire list's is the Empire one: S2", () => {
    expect(weaponOf("Steam gun {empire}")).toMatchObject({
      name: "Steam Gun (Empire)",
      s: "2",
    });
  });

  it("a Battle Builder Dwarfs list's Gyrocopter shoots the Dwarf one", () => {
    const army = parseArmyList(bbToList(dwarfsBb, catalog));
    const names = army.units
      .filter((u) => u.name.startsWith("Gyrocopter"))
      .flatMap((u) => u.shootingWeapons.map((w) => w.name));
    expect(names).toContain("Steam Gun (Dwarfs)");
    expect(names).not.toContain("Steam Gun (Empire)");
  });

  it("a Gyrocopter whose list names no ranged weapon has the Dwarf one", () => {
    const list = bbToList(dwarfsBb, catalog);
    const gyrocopter = list.units.find((u) =>
      /steam gun/i.test(u.equipment.join()),
    );
    if (!gyrocopter) throw new Error("no Steam Gun Gyrocopter in the fixture");
    gyrocopter.equipment = ["Hand weapon"];
    const unit = parseArmyList(list).units.find((u) => u.id === gyrocopter.id);
    expect(unit?.shootingWeapons.map((w) => w.name)).toEqual([
      "Steam Gun (Dwarfs)",
    ]);
  });
});
