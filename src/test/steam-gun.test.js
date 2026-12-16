/**
 * The Steam Gun has a Dwarf version (a Gyrocopter's: S3, AP -1) and an
 * Empire version (a Steam Tank's: S2, no armour saves)
 */
import { describe, it, expect } from "vitest";
import { resolveShootingWeapons } from "../parsers/weapons.js";
import { resolveStats } from "../parsers/resolve.js";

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

  it("a Gyrocopter's profile carries the Dwarf one", () => {
    const [gyrocopter] = resolveStats("gyrocopter", "Gyrocopter");
    expect(gyrocopter?.equipment).toContain("steam gun {dwarfs}");
  });
});
