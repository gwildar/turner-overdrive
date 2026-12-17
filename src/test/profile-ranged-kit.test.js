import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { canShoot } from "../utils/rules.js";
import realmsJson from "./fixtures/wood-elf-realms.owb.json";
import highElvesJson from "./fixtures/high-elf-realms.owb.json";
import dwarfsJson from "./fixtures/dwarfs.owb.json";

/** @param {{ shootingWeapons: { name: string }[] } | undefined} unit */
const shootNames = (unit) => (unit?.shootingWeapons ?? []).map((w) => w.name);

describe("a profile's own ranged weapon", () => {
  const army = importArmy(realmsJson);
  const waystalker = army.units.find((u) => u.name === "Waystalker");

  it("arms a Waystalker whose list names only a hand weapon", () => {
    expect(waystalker).toBeDefined();
    expect(shootNames(waystalker)).toContain("Asrai Longbow");
  });

  it("lists it on the Shooting phase", () => {
    expect(army.units.filter(canShoot)).toContain(waystalker);
  });

  it("keeps the hand weapon out of its shooting weapons", () => {
    expect(shootNames(waystalker)).not.toContain("Hand Weapon");
  });
});

describe("a monster's breath weapon in its own profile", () => {
  const army = importArmy(highElvesJson);
  const dragonMage = army.units.find((u) => u.name === "Dragon Mage");

  it("arms a Dragon Mage (a mage's profile and a dragon's) with Dragon Fire", () => {
    expect(dragonMage).toBeDefined();
    expect(shootNames(dragonMage)).toEqual(["Dragon Fire"]);
  });
});

describe("a breath weapon the list swaps out", () => {
  const army = importArmy(dwarfsJson);
  const gyrocopter = army.units.find((u) => u.name === "Gyrocopter");

  it("arms a Gyrocopter that took a Clattergun with the Clattergun alone", () => {
    expect(gyrocopter).toBeDefined();
    expect(shootNames(gyrocopter)).toEqual(["Clattergun"]);
  });
});
