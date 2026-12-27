/** Spells in effect change a card's numbers (src/combat/rules/spell-mods.js) */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import { defined, partial, testUnit } from "./typed.js";
import { startGame } from "./helpers.js";
import { importArmy } from "../army.js";
import {
  currentGame,
  saveActiveEffects,
  saveCharacterAssignments,
} from "../state.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import {
  collectWeaponRows,
  collectCharWeaponRows,
} from "../combat/rules/weapon-rows.js";
import { raise } from "../core/rules/changes.js";
import {
  betterSave,
  spellMods,
  defencesWithSpells,
} from "../combat/rules/spell-mods.js";
import { spellFacts } from "../data/spell-effects.js";

const load = (/** @type {string} */ fixture) =>
  startGame(
    importArmy(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${fixture}.json`, "utf8")),
    ),
  );

const effect = (/** @type {string} */ name, unitId = "", extra = {}) =>
  partial({
    source: "spell",
    id: `${name}:${JSON.stringify(extra)}`,
    name,
    ownerId: unitId,
    unitId,
    until: "turn",
    round: 1,
    opponentTurn: false,
    ...extra,
  });

beforeEach(() => localStorage.clear());

describe("the sums", () => {
  it.each([
    ["4", 1, 10, "5"],
    ["10", 1, 10, "10"],
    ["7", 1, 7, "7"],
    ["8", 1, 7, "8"],
    ["2+1", 1, 10, "3+1"],
    ["D6+1", 1, 10, "D6+1+1"],
    ["2D3", 1, 10, "2D3+1"],
    ["?", 1, 10, "?"],
    ["-", 1, 10, "-"],
    ["4", 0, 10, "4"],
    ["D6", 0, 10, "D6"],
    [null, 1, 10, null],
  ])("%s raised by %i (highest %i) is %s", (value, by, max, want) => {
    expect(raise(value, by, max)).toBe(want);
  });

  it.each([
    [null, "5+", "5+"],
    ["6+", "5+", "5+"],
    ["4+", "5+", "4+"],
    ["6+ (5+ vs S5+)", "6+", "6+ (5+ vs S5+)"],
    ["6+ (5+ vs S5+)", "5+", "5+"],
    ["5+", undefined, "5+"],
    [null, undefined, null],
  ])("a save of %s, gaining %s, is %s", (own, gained, want) => {
    expect(betterSave(own, gained)).toBe(want);
  });
});

describe("Chaos Warriors and their Cult Magister", () => {
  /** @type {import("../types").Army} */
  let army;
  let magister = "";
  let warriors = "";
  beforeEach(() => {
    army = load("hordes-of-chaos.owb");
    const id = (/** @type {string} */ name) =>
      defined(army.units.find((u) => u.name === name)).id;
    magister = id("Cult Magister");
    warriors = id("Chaos Warrior");
    saveCharacterAssignments({ [magister]: warriors });
  });
  const card = () =>
    defined(
      buildCombatEntries(army, currentGame()).find(
        (r) => r.unitId === warriors,
      ),
    );
  const line = (/** @type {any} */ r) =>
    `${r.label ?? ""} I${r.i} A${r.displayA} S${r.displayS} AP${r.ap}`.trim();
  const unitLines = () => collectWeaponRows(card()).map(line);
  const charLines = () =>
    collectCharWeaponRows(card().assignedCharProfiles[0]).map(line);

  const plain = ["Champion I4 A2 S6 AP-2", "Chaos Warrior I4 A1 S6 AP-2"];
  const vessel = ["Champion I4 A3 S7 AP-3", "Chaos Warrior I4 A2 S7 AP-3"];

  it("no spell: the card as it is, with nothing before it", () => {
    expect(unitLines()).toEqual(plain);
    expect(charLines()).toEqual(["I4 A2+1 S4 AP—", "I4 A2 S4 AP-1"]);
    expect(card().before).toBeUndefined();
  });

  it("Daemonic Vessel on its caster: S, A and AP for them and the unit", () => {
    saveActiveEffects([
      effect("Daemonic Vessel", magister, { wholeUnit: true }),
    ]);
    expect(unitLines()).toEqual(vessel);
    expect(charLines()).toEqual(["I4 A3+1 S5 AP-1", "I4 A3 S5 AP-2"]);
    expect(collectWeaponRows(defined(card().before)).map(line)).toEqual(plain);
  });

  it("the same spell twice does nothing more", () => {
    saveActiveEffects([
      effect("Daemonic Vessel", magister, { wholeUnit: true }),
      effect("Daemonic Vessel", warriors),
    ]);
    expect(unitLines()).toEqual(vessel);
  });

  it("two spells add up, and the cards sort by the new Initiative", () => {
    const first = card();
    saveActiveEffects([
      effect("Daemonic Vessel", magister, { wholeUnit: true }),
      effect("Daemonic Vigour", warriors),
    ]);
    expect(unitLines()[1]).toBe("Chaos Warrior I5 A2 S7 AP-3");
    expect(card()).toMatchObject({ t: "5", was: { t: "4" } });
    expect(card().iNum).toBe(first.iNum + 1);
    const order = buildCombatEntries(army, currentGame()).map((r) => r.iNum);
    expect(order).toEqual([...order].sort((a, b) => b - a));
  });

  it("an ability with a spell's name changes nothing", () => {
    saveActiveEffects([
      effect("Fury of Khaine", warriors, { source: "ability" }),
    ]);
    expect(unitLines()).toEqual(plain);
    expect(card().before).toBeUndefined();
  });

  it("a spell on the character alone leaves the unit as it is", () => {
    saveActiveEffects([effect("The Lady's Wrath", magister)]);
    expect(unitLines()).toEqual(plain);
    expect(charLines()).toEqual(["I4 A2+1 S5 AP-1", "I4 A2 S5 AP-2"]);
  });

  it("a Ward it gains, on Your Units too", () => {
    saveActiveEffects([effect("Oaken Shield", magister, { wholeUnit: true })]);
    const row = defined(
      buildDefensiveStatsEntries(army, currentGame()).find(
        (r) => r.id === warriors,
      ),
    );
    for (const u of [card(), row])
      expect(u).toMatchObject({ ward: "5+", was: { ward: "6+" } });
    for (const c of [card().assignedCharProfiles[0], row.chars[0]])
      expect(c).toMatchObject({ ward: "5+", was: { ward: null } });
  });
});

describe("other models", () => {
  it("cavalry: riders and horses both; Impact Hits and Stomps don't", () => {
    const army = load("heralds-of-darkness.owb");
    for (const u of army.units)
      expect(u.id, "each has its own effect").toBeTruthy();
    const before = buildCombatEntries(army, currentGame());
    saveActiveEffects(army.units.map((u) => effect("Daemonic Vessel", u.id)));
    const after = buildCombatEntries(army, currentGame());
    const knights = (/** @type {typeof after} */ cards) =>
      defined(cards.find((c) => /Chaos Knight/.test(c.unitName)));
    const stats = (/** @type {typeof after} */ cards) =>
      knights(cards).fighters.map((f) => [f.role, Number(f.s), Number(f.a)]);
    expect(stats(before).map(([role]) => role)).toContain("mount");
    expect(stats(after)).toEqual(
      stats(before).map(([role, s, a]) => [role, Number(s) + 1, Number(a) + 1]),
    );
    const hits = (/** @type {typeof after} */ cards) =>
      Object.fromEntries(
        cards.map((c) => [
          c.unitId,
          [c.impactHits, c.impactS, c.stomp, c.stompS],
        ]),
      );
    expect(hits(after)).toEqual(hits(before));
    expect(Object.values(hits(after)).some(([n]) => n)).toBe(true);
  });

  it("a weapon with a Strength of its own keeps it", () => {
    const card = partial({
      apMod: 0,
      fighters: [
        partial({
          role: "rider",
          name: null,
          i: "3",
          ws: "3",
          s: raise("3", 1, 10),
          a: "1",
          weapons: [
            { name: "Fixed", s: "5", ap: "—" },
            { name: "Hand Weapon", s: "S", ap: "—" },
          ],
        }),
      ],
      riderTags: { markers: [], rules: [] },
      detachments: [],
    });
    expect(collectWeaponRows(card).map((r) => r.displayS)).toEqual(["5", "4"]);
  });

  it("Fleshy Abundance: T for those on foot, not on a big mount", () => {
    const spell = [effect("Fleshy Abundance (Nurgle)", "a")];
    const foot = testUnit({ id: "a" });
    const ridden = testUnit({ id: "a", mount: { kind: "monster" } });
    const mods = (/** @type {import("../types").Unit} */ u) =>
      spellMods(spell, u, { host: u, joined: [] });
    expect(mods(foot)).toEqual([
      spellFacts("Fleshy Abundance (Nurgle)").change,
    ]);
    expect(mods(ridden)).toEqual([]);
    const own = { ld: "7", t: "4", ward: null, regen: "6+" };
    expect(defencesWithSpells(own, mods(foot))).toEqual({
      ...own,
      t: "5",
      was: { t: "4" },
    });
  });
});
