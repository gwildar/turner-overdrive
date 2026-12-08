import { describe, it, expect } from "vitest";
import { getShootingUnits, importArmy } from "../army.js";
import realmsJson from "./fixtures/wood-elf-realms.owb.json";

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
    expect(getShootingUnits(army)).toContain(waystalker);
  });

  it("keeps the hand weapon out of its shooting weapons", () => {
    expect(shootNames(waystalker)).not.toContain("Hand Weapon");
  });
});
