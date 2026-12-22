/**
 * The Blood of Hashut: single use, instead of attacking normally; one roll
 * To Hit, then D6 Flaming, Magical hits that wound on the target's armour
 * value (tow.whfb.app, Weapons of War)
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { UNIT_STATS } from "../data/units.js";
import { defined } from "./typed.js";
import list from "./fixtures/chaos-dwarfs.owb.json";

/**
 * The list's Daemonsmith Sorcerer, with the Blood of Hashut or not
 * @param {boolean} blood
 */
function sorcerer(blood) {
  const json = /** @type {any} */ (structuredClone(list));
  json.characters[1].options[1].active = blood;
  return defined(
    parseArmyList(json).units.find((u) =>
      u.id.startsWith("daemonsmith-sorcerer"),
    ),
  );
}

/** @param {import("../types").Unit} u */
const blood = (u) => u.weapons.find((w) => w.name === "Blood of Hashut");

describe("the Blood of Hashut", () => {
  it("is a weapon its bearer carries", () => {
    expect(blood(sorcerer(true))).toMatchObject({
      bonusAttacks: 1,
      rules: expect.arrayContaining(["Flaming Attacks", "Magical Attacks"]),
    });
  });

  it("says it is single use, instead of attacking normally", () => {
    const notes = defined(blood(sorcerer(true))).notes?.join(" ") ?? "";
    expect(notes).toMatch(/single use/i);
    expect(notes).toMatch(/instead/i);
    expect(notes).toMatch(/armour value/i);
  });

  it("only when the bearer took it", () => {
    expect(blood(sorcerer(false))).toBeUndefined();
  });

  it("is an optional weapon, not an optional rule", () => {
    for (const [key, entry] of Object.entries(UNIT_STATS)) {
      const all = (Array.isArray(entry) ? entry : [entry]).flatMap(
        (/** @type {any} */ e) => [e.shared ?? {}, ...(e.stats ?? [e])],
      );
      for (const p of all)
        expect(p.optionalRules ?? [], key).not.toContain("Blood of Hashut");
    }
  });
});
