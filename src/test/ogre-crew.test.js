/**
 * The Renegade Stonehorn's optional Ogre Crew: there to fight and shoot only
 * when the list takes it, on Stonehorn Riders and on a character's Stonehorn
 */
import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { saveSupplementVersion } from "../state.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";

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
/** The mount's options are its own @param {string} mount @param {string[]} options */
const tyrant = (mount, ...options) => ({
  id: "tyrant-renegade",
  mounts: [{ name_en: mount, active: true, options: picked(...options) }],
});
/** An Ogre Kingdoms Battle Builder unit @param {Record<string, any>} unit */
const fromBattleBuilder = (unit) =>
  parseArmyList(
    bbToList(
      {
        factionId: "tow/ogre-kingdoms",
        forceTemplateId: "tow/ogre-kingdoms/ok-renegade",
        units: [unit],
      },
      catalog,
    ),
  ).units[0];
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
  it("a Tyrant's Stonehorn with it", () => {
    const u = read(v, tyrant("Stonehorn {renegade}", CREW));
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
  it("Old World Builder's Thundertusk Riders have it in their kit", () => {
    const u = read(v, {
      id: "thundertusk-riders-renegade",
      equipment: picked(
        "Hand weapon, Great tusks (Thundertusk), Harpoon launcher {renegade} (Ogre Crew), Chaintrap {renegade} (Ogre Beast Rider)",
      ),
    });
    expect(crewOf(u)).toHaveLength(1);
    expect((u.kit ?? []).filter((k) => /\(Ogre Crew\)/.test(k))).toHaveLength(
      1,
    );
  });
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

describe("a Tyrant's Thundertusk", () => {
  it("always has its Ogre Crew in the draft", () =>
    expect(
      crewOf(read("v1.5.2.2", tyrant("Thundertusk {renegade}"))),
    ).toHaveLength(1));
  it("has it as an option in the final", () =>
    expect(crewOf(read("v1.5.3.2.1", tyrant("Thundertusk")))).toEqual([]));
});

describe("Battle Builder's Ogre Crew option, in the final", () => {
  beforeEach(() => saveSupplementVersion("ok-renegade", "v1.5.3.2.1"));
  /** @param {string} groupId */
  const crew = (groupId) => ({ groupId, optionId: "ogre-crew" });
  it.each(["stonehorn", "thundertusk"])(
    "%s, as riders and a mount",
    (beast) => {
      const own = crew(`${beast}-riders-renegade-ogre-crew`);
      const mount = { groupId: "tyrant-mount", optionId: beast };
      const ridden = crew(`tyrant-${beast}-ogre-crew`);
      for (const [unit, options, option] of [
        [`${beast}-riders`, [], own],
        ["tyrant", [mount], ridden],
      ]) {
        const unitEntryId = `tow/ogre-kingdoms/${unit}`;
        const without = { unitEntryId, selectedOptions: options };
        const with_ = {
          unitEntryId,
          selectedOptions: [.../** @type {any[]} */ (options), option],
        };
        expect(crewOf(fromBattleBuilder(without)), `${unit}`).toEqual([]);
        const u = fromBattleBuilder(with_);
        expect(crewOf(u), `${unit}`).toHaveLength(1);
        expect(shoots(u)).toContain("Harpoon Launcher");
      }
    },
  );
});
