/**
 * A magic banner that changes a characteristic: everyone in the unit that
 * carries it has the change, a Battle Standard Bearer's the unit he's with
 * too, while the banner is there (core/rules/banners.js)
 */
import { describe, it, expect, beforeEach } from "vitest";
import { partial, testArmy, defined } from "./typed.js";
import {
  currentGame,
  saveCasualties,
  saveCharacterAssignments,
  saveUnitStatus,
} from "../state.js";
import { addCombatProfile } from "../parsers/derive.js";
import { getRuleset, resolveMagicItems } from "../parsers/resolve.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import {
  collectCharWeaponRows,
  collectWeaponRows,
} from "../combat/rules/weapon-rows.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import {
  buildCombatLeadershipData,
  buildLeadershipAids,
} from "../combat/rules/leadership-data.js";
import { combatView } from "../combat/views/combat-card.js";
import { defensiveView } from "../combat/views/your-units.js";
import {
  movementStatsView,
  reserveMoveView,
} from "../movement/views/movement.js";
import { chargeView } from "../movement/views/charge.js";

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

/** @param {string} id @param {any} [over] @param {any} [line] @returns {any} */
const unit = (id, over = {}, line = {}) => {
  /** @type {any} */
  const u = partial({
    id,
    name: id,
    category: "core",
    strength: 20,
    unitStrength: 20,
    stats: [
      partial({
        Name: id,
        M: "4",
        WS: "3",
        BS: "3",
        S: "3",
        T: "3",
        W: "1",
        I: "3",
        A: "1",
        Ld: "7",
        troopType: ["RI"],
        ...line,
      }),
    ],
    specialRules: [],
    magicItems: [],
    weapons: [],
    shootingWeapons: [],
    ...over,
  });
  addCombatProfile(u);
  return u;
};

const character = (/** @type {string} */ id, over = {}) =>
  unit(
    id,
    { category: "characters", strength: 1, unitStrength: 1, ...over },
    { WS: "5", T: "4", W: "2", A: "3", Ld: "8" },
  );

/** @param {string} name @param {[string, string]} [version] */
const banner = (name, version) =>
  resolveMagicItems([name], version ? getRuleset(...version) : undefined);
const ICON = "Icon of the Sacred Eye";
const SLOW = "The Banner of the Resolute Dead";
const glory = () =>
  banner("Standard of Chaotic Glory", ["doc-renegade", "v1.5.2.1"]);

/** A unit, a hero, and a Battle Standard Bearer with the banner @param {any[]} magicItems */
const withBearer = (magicItems, host = {}) =>
  testArmy({
    units: [
      unit("guard", host),
      character("bsb", { isBSB: true, magicItems }),
      character("hero", { isGeneral: true }),
    ],
  });
const together = () =>
  saveCharacterAssignments({ bsb: "guard", hero: "guard" });

/** @param {any} army */
const guardCard = (army) =>
  defined(
    buildCombatEntries(army, currentGame()).find((c) => c.unitId === "guard"),
  );
/** Each Weapon Skill on the card, [was, now] @param {any} army */
const skills = (army) => {
  const card = guardCard(army);
  return [
    ...collectWeaponRows(card),
    ...card.assignedCharProfiles.flatMap(collectCharWeaponRows),
  ].map((r) => [r.was?.ws, r.ws]);
};

describe("a Battle Standard Bearer's banner", () => {
  it("changes everyone in the unit he joins, with what it was", () => {
    const army = withBearer(banner(ICON));
    expect(skills(army)).toEqual([[undefined, "3"]]);
    together();
    expect(skills(army)).toEqual([
      ["3", "4"],
      ["5", "6"],
      ["5", "6"],
    ]);
  });

  it("goes with his standard, with him, and when he leaves", () => {
    const army = withBearer(banner(ICON));
    together();
    saveUnitStatus("bsb", "standardLost", true);
    expect(skills(army)[0]).toEqual([undefined, "3"]);
    saveUnitStatus("bsb", "standardLost", false);
    saveCasualties("bsb", 2);
    expect(skills(army)[0]).toEqual([undefined, "3"]);
    saveCasualties("bsb", 0);
    expect(skills(army)[0]).toEqual(["3", "4"]);
    saveCharacterAssignments({ hero: "guard" });
    expect(skills(army)[0]).toEqual([undefined, "3"]);
  });

  it("changes him when he's alone", () => {
    const army = withBearer(banner(ICON));
    const card = defined(
      buildCombatEntries(army, currentGame()).find((c) => c.unitId === "bsb"),
    );
    expect(collectWeaponRows(card)[0]).toMatchObject({
      ws: "6",
      was: { ws: "5" },
    });
  });

  it("Toughness: on the combat card and Your Units", () => {
    const army = withBearer(banner("Banner of Resilience"));
    together();
    const card = guardCard(army);
    expect(card).toMatchObject({ t: "4", was: { t: "3" } });
    expect(card.assignedCharProfiles.map((c) => [c.was?.t, c.t])).toEqual([
      ["4", "5"],
      ["4", "5"],
    ]);
    const [row] = buildDefensiveStatsEntries(army, currentGame());
    expect(row).toMatchObject({ t: "4", was: { t: "3" } });
    expect(row.chars.map((c) => c.t)).toEqual(["5", "5"]);
  });
});

describe("a unit's own banner", () => {
  it("changes the characters who join it too, until it's lost", () => {
    const army = testArmy({
      units: [
        unit("guard", { hasStandard: true, magicItems: banner(ICON) }),
        character("hero"),
      ],
    });
    saveCharacterAssignments({ hero: "guard" });
    expect(skills(army)).toEqual([
      ["3", "4"],
      ["5", "6"],
    ]);
    saveUnitStatus("guard", "standardLost", true);
    expect(skills(army)).toEqual([
      [undefined, "3"],
      [undefined, "5"],
    ]);
  });

  it("not their mounts", () => {
    const knights = unit("guard", {
      magicItems: banner(ICON),
    });
    knights.fighters.push({
      ...knights.fighters[0],
      role: "mount",
      name: "Steed",
    });
    const card = guardCard(testArmy({ units: [knights] }));
    expect(card.fighters.map((f) => f.ws)).toEqual(["4", "3"]);
  });
});

/** @param {any} view @param {string} label */
const pillOf = (view, label, id = "guard") => {
  const row = view.rows.find((/** @type {any} */ r) => r.unitId === id);
  const p = row.pills.find((/** @type {any} */ x) => x.label === label);
  return [p?.was, p?.value];
};

describe("the Resolute Dead banner's Movement", () => {
  it("slows the unit he joins: move, march, charge and reserve move", () => {
    const army = withBearer(banner(SLOW), {
      specialRules: [partial({ displayName: "Reserve Move" })],
    });
    expect(pillOf(movementStatsView(army), "Move")).toEqual([
      undefined,
      '4" · March 8"',
    ]);
    together();
    expect(pillOf(movementStatsView(army), "Move")).toEqual([
      '4"',
      '3" · March 6"',
    ]);
    expect(pillOf(chargeView(army), "Charge")).toEqual(['10"', '9"']);
    expect(pillOf(reserveMoveView(army), "Move")).toEqual(['4"', '3"']);
  });

  it("names the banner beside them", () => {
    const army = withBearer(banner(SLOW));
    together();
    for (const view of [movementStatsView(army), chargeView(army)])
      expect(
        view?.rows.find((r) => r.unitId === "guard")?.lines,
      ).toContainEqual(
        expect.objectContaining({ lead: SLOW, text: "-1 Movement" }),
      );
  });

  it("slows a rider's mount, not his fly", () => {
    const army = withBearer(banner(SLOW));
    army.units[1].mount = partial({
      name: "Pegasus",
      m: 8,
      rules: ["Fly (10)"],
    });
    expect(pillOf(movementStatsView(army), "Move", "bsb")).toEqual([
      '8"',
      '7" · March 14"',
    ]);
    expect(pillOf(chargeView(army), "Charge", "bsb")).toEqual([
      'Fly 16" / 14"',
      'Fly 16" / 13"',
    ]);
  });
});

describe("the Standard of Chaotic Glory's Leadership", () => {
  it("is on the cards, the tests, the march and the General's", () => {
    const army = withBearer(glory());
    together();
    expect(pillOf(combatView(army), "Ld")).toEqual(["7", "8"]);
    expect(pillOf(defensiveView(army), "Ld")).toEqual(["7", "8"]);
    // the best in the unit, a character's 8
    expect(pillOf(movementStatsView(army), "Ld")).toEqual(["8", "9"]);
    const lead = buildCombatLeadershipData(army, currentGame());
    expect(lead.rows[0]).toMatchObject({ ld: "9", ldWas: "8" });
    expect(lead.generalLd).toBe("9");
    expect(
      buildLeadershipAids(army, undefined, currentGame()).general?.ld,
    ).toBe(9);
  });

  it("changes nothing for a unit he isn't in", () => {
    const army = withBearer(glory());
    expect(pillOf(combatView(army), "Ld")).toEqual([undefined, "7"]);
    const lead = buildCombatLeadershipData(army, currentGame());
    expect(lead.generalLd).toBe("8");
    expect(lead.rows.find((r) => r.id === "guard")).toMatchObject({ ld: "7" });
  });

  it("a Warband adds its ranks to it", () => {
    const army = withBearer(glory(), {
      specialRules: [partial({ displayName: "Warband" })],
    });
    together();
    const card = guardCard(army);
    expect(Number(card.ldWithRanks)).toBe(8 + (card.formation?.bonus ?? 0));
    expect(card.formation?.bonus).toBeGreaterThan(0);
    expect(pillOf(combatView(army), "Ld")).toEqual(["7", card.ldWithRanks]);
  });
});
