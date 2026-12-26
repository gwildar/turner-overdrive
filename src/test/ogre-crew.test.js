/**
 * The Renegade Stonehorn's optional Ogre Crew: there to fight and shoot only
 * when the list takes it, on Stonehorn Riders and on a character's Stonehorn
 */
import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { saveSupplementVersion } from "../state.js";

const CREW = "Additional Ogre Crew (Hand weapon, Harpoon launcher)";
/** @param {string[]} names */
const picked = (...names) =>
  names.map((name_en) => ({ name_en, active: true }));

beforeEach(() => localStorage.clear());

/**
 * One unit of an Old World Builder list
 * @param {string} version
 * @param {Record<string, any>} unit
 */
function read(version, unit) {
  saveSupplementVersion("ok-renegade", version);
  const list = {
    name: "Test",
    army: "ogre-kingdoms",
    armyComposition: "ok-renegade",
    rare: [{ strength: 1, name_en: unit.id, ...unit }],
  };
  return parseArmyList(/** @type {any} */ (list)).units[0];
}
/** @param {string[]} options */
const riders = (...options) => ({
  id: "stonehorn-riders-renegade",
  equipment: picked(
    "Hand weapon, Horns of stone (Stonehorn), Chaintrap {renegade} (Ogre Beast Rider)",
  ),
  options: picked(...options),
});
/** @param {string} mount @param {string[]} options */
const tyrant = (mount, ...options) => ({
  id: "tyrant-renegade",
  mounts: picked(mount),
  options: picked(...options),
});
/** @param {import("../types").Unit} u */
const crewOf = (u) =>
  (u.fighters ?? []).filter((f) => /Ogre Crew/.test(f.name ?? ""));
/** @param {import("../types").Unit} u */
const shoots = (u) => u.shootingWeapons.map((w) => w.name);

describe.each(["v1.5.2.2", "v1.5.3.2.1"])("the Ogre Crew option, %s", (v) => {
  it("Stonehorn Riders with it: the crew fights and shoots", () => {
    const u = read(v, riders(CREW));
    expect(crewOf(u)).toMatchObject([
      { a: "3", weapons: [{ name: "Hand Weapon" }] },
    ]);
    expect(shoots(u)).toContain("Harpoon Launcher");
  });
  it("Stonehorn Riders without it: no crew", () => {
    const u = read(v, riders());
    expect(crewOf(u)).toEqual([]);
    expect(shoots(u)).not.toContain("Harpoon Launcher");
  });
  it("a Tyrant's Stonehorn with it, named as Battle Builder does", () => {
    const u = read(v, tyrant("Stonehorn {renegade}", "Ogre Crew"));
    expect(crewOf(u)).toMatchObject([
      { a: "3", weapons: [{ name: "Hand Weapon" }] },
    ]);
    expect(
      u.shootingWeapons.find((w) => w.name === "Harpoon Launcher"),
    ).toMatchObject({ crewName: "Ogre Crew", crewBS: "3" });
  });
  it("a Tyrant's Stonehorn without it: no crew", () => {
    const u = read(v, tyrant("Stonehorn {renegade}"));
    expect(crewOf(u)).toEqual([]);
    expect(shoots(u)).toEqual([]);
  });
  it("a Tyrant's Thundertusk always has it", () =>
    expect(crewOf(read(v, tyrant("Thundertusk {renegade}")))).toHaveLength(1));
  it.each([riders(CREW), tyrant("Stonehorn {renegade}", CREW)])(
    "$id: the option isn't shown as a rule or as kit",
    (unit) => {
      const u = read(v, unit);
      expect(
        u.specialRules.filter((r) => /Ogre Crew/.test(r.displayName)),
      ).toEqual([]);
      expect((u.kit ?? []).filter((k) => /Additional/.test(k))).toEqual([]);
    },
  );
});
