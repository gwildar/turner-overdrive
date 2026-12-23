import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { owbToList } from "../parsers/from-owb.js";
import { LORES } from "../data/spells.js";
import talsyn from "./fixtures/host-of-talsyn.owb.json";

const army = parseArmyList(/** @type {any} */ (talsyn));
/** @param {string} id - the unit's id, before the dot */
const unit = (id) => army.units.find((u) => u.id.split(".")[0] === id);

// Old World Builder names the Lore of the Wilds "lore-of-the-wilds"; the
// app's key is "the-wilds"
describe("an Old World Builder list's lores", () => {
  it("are the app's lores, so their spells are found", () => {
    expect(unit("spellweaver")?.lores).toContain("the-wilds");
    // a Shadowdancer is a Wood Elf Mage: In Tune With Nature gives it the
    // Lore of the Wilds, the lore this one chose
    const listed = owbToList(/** @type {any} */ (talsyn)).units;
    expect(
      listed.find((u) => u.id.startsWith("shadowdancer."))?.activeLore,
    ).toBe("the-wilds");
    expect(unit("shadowdancer")?.lores).toContain("the-wilds");
    expect(unit("shadowdancer")?.activeLore).toBe("the-wilds");
    for (const u of army.units)
      for (const l of u.lores) expect(LORES[l], `${u.name}: ${l}`).toBeTruthy();
  });
});
