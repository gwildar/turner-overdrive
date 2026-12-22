/**
 * Function Over Form (a Dwarf Expeditionary Force's Cannon, Organ Gun or
 * Flame Cannon): the war machine has -1 Toughness and its weapons lose
 * Move or Shoot. Its crew keep their Toughness.
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { resolveShootingWeapons } from "../parsers/weapons.js";
import fixture from "./fixtures/dwarfs-runes.owb.json";

/** The fixture's Cannon, with Function Over Form taken or not */
function cannon(/** @type {boolean} */ taken) {
  const list = /** @type {any} */ (structuredClone(fixture));
  list.armyComposition = "expeditionary-force";
  const raw = list.special.find((/** @type {any} */ u) =>
    u.id.startsWith("cannon"),
  );
  for (const o of raw?.options ?? /** @type {any[]} */ ([]))
    if (/function over form/i.test(o.name_en)) o.active = taken;
  return parseArmyList(list).units.find((u) => u.id.startsWith("cannon"));
}

const T = (/** @type {any} */ unit, /** @type {string} */ name) =>
  unit?.stats.find((/** @type {any} */ p) => p.Name === name)?.T;

describe("Function Over Form", () => {
  const taken = cannon(true);
  const not = cannon(false);

  it("the Cannon has the rule", () => {
    expect(
      taken?.specialRules.map((/** @type {any} */ r) => r.displayName),
    ).toContain("Function Over Form");
  });

  it("the Cannon has -1 Toughness; its crew don't", () => {
    expect(T(taken, "Cannon")).toBe(String(Number(T(not, "Cannon")) - 1));
    expect(T(taken, "Dwarf Crew")).toBe(T(not, "Dwarf Crew"));
  });

  it("its weapons lose Move or Shoot", () => {
    const before = not?.shootingWeapons.flatMap((w) => w.rules ?? []);
    expect(before).toContain("Move or Shoot");
    const after = taken?.shootingWeapons.flatMap((w) => w.rules ?? []);
    expect(after).not.toContain("Move or Shoot");
  });
});

describe("the rulebook's cannon and fire thrower", () => {
  it.each([
    ["Cannon", "Cannon", "Multiple Wounds (D3)"],
    ["Great cannon", "Great Cannon", "Multiple Wounds (D3+1)"],
    ["Flame cannon", "Fire Thrower", "Flaming Attacks"],
  ])("%s: the %s, with Move or Shoot and %s", (kit, name, rule) => {
    const [w] = resolveShootingWeapons([kit]);
    expect(w?.name).toBe(name);
    expect(w?.rules).toEqual(expect.arrayContaining(["Move or Shoot", rule]));
  });
});
