/** A side of a fight, built from an army list's unit */
import { describe, it, expect } from "vitest";
import { fightRound } from "../../fight/rules/round.js";
import { randomDice } from "../../fight/rules/dice.js";
import { readSave, readWard } from "../../fight/rules/saves.js";
import { armyFrom, built, listNames, unitNamed } from "./sides-from-lists.js";

/** @param {{ side: import("../../fight/types").Side }} b @param {number} [k] */
const strikes = ({ side }, k = 0) => side.squads[k].strikes;
/** @param {{ notCounted: { name: string }[] }} b */
const uncounted = (b) => b.notCounted.map((r) => r.name);

const [bretonnia, darkElves, chaos] = await Promise.all(
  [
    "bretonnia.owb.json",
    "dark-elves.owb.json",
    "warriors-of-chaos.bb.json",
  ].map(armyFrom),
);

describe("saves", () => {
  it.each([
    ["4+", 4],
    [null, 7],
    ["none (10: 6+)", 7],
    ["6+ (4: 5+)", 6],
  ])("armour %s", (text, as) => {
    expect(readSave(text)).toBe(as);
  });

  it.each([
    [null, null, true],
    ["5+", { base: 5 }, true],
    ["6+ (5+ vs S5+)", { base: 6, vsStrong: 5 }, true],
    ["5+ (non-magical)", { base: 5, only: "non-magical" }, true],
    ["5+ (vs non-magical)", { base: 5, only: "non-magical" }, true],
    ["6+ (Flaming Attacks)", { base: 6, only: "flaming" }, true],
    [
      "5+ (Magical or Flaming Attacks)",
      { base: 5, only: "magical or flaming" },
      true,
    ],
    // not in combat
    ["5+ (Magic Missiles & Vortexes)", null, true],
    ["4+ (on a Tuesday)", { base: 4 }, false],
  ])("Ward %s", (text, ward, known) => {
    expect(readWard(text)).toEqual({ ward, known });
  });
});

describe("Grail Knights", () => {
  const knights = unitNamed(bretonnia, "Grail Knight");
  const charge = { charged: /** @type {const} */ (3) };

  it("charge with lances, their horses beside them", () => {
    const b = built(bretonnia, knights, {}, charge);
    const [guardian, unit] = [1, 0].map((k) => b.side.squads[k]);
    expect(guardian).toMatchObject({ kind: "champion", models: 1 });
    expect(unit).toMatchObject({ kind: "unit", models: 7, w: 1, t: 4, as: 3 });
    expect(unit.strikes[0]).toMatchObject({
      name: "Lance",
      s: 6,
      // with the Totem of Wrath's +1
      ap: 3,
      attacks: "2",
      onSix: [{ ap: 1 }],
      magical: true,
    });
    expect(unit.strikes[1]).toMatchObject({ s: 3, attacks: "1" });
  });

  it("have no lance when they didn't charge", () => {
    expect(strikes(built(bretonnia, knights))[0].name).toBe("Hand Weapon");
  });

  it("fight with the outside of a Lance, all in contact", () => {
    // ranks of 1, 2, 3 and 2: one is inside
    const { side } = built(bretonnia, knights, {}, charge);
    expect(side.squads.map((s) => s.contact)).toEqual([6, 1]);
  });

  it("in ranks: as wide as chosen, and in contact as chosen", () => {
    const { side } = built(bretonnia, knights, {
      mode: "close-order",
      width: 4,
      contact: 3,
    });
    expect(side.squads.map((s) => [s.front, s.contact])).toEqual([
      [3, 2],
      [1, 1],
    ]);
  });
});

describe("a joined character", () => {
  const knights = unitNamed(bretonnia, "Grail Knight");
  const paladin = unitNamed(bretonnia, "Paladin");
  const together = (/** @type {any} */ c = {}) =>
    built(bretonnia, knights, {
      charIds: [paladin.id],
      mode: "close-order",
      width: 5,
      ...c,
    });

  it("fights beside the unit, in its front rank", () => {
    const { side } = together();
    const lord = side.squads.find((s) => s.kind === "character");
    expect(lord).toMatchObject({ id: paladin.id, models: 1, w: 2, front: 1 });
    expect(side.squads.reduce((n, s) => n + s.front, 0)).toBe(5);
  });

  it("brings the Battle Standard's +1 while he lives", () => {
    const lord = together().side.squads.find((s) => s.kind === "character");
    expect(lord?.bonus).toBe(1);
  });

  it("duels or retires as chosen", () => {
    const find = (/** @type {any} */ c) =>
      together(c).side.squads.find((s) => s.id === paladin.id);
    expect(find({ duellist: paladin.id })?.duels).toBe(true);
    expect(find({ retired: paladin.id })?.retired).toBe(true);
  });
});

describe("what the unit's kit does", () => {
  it("a weapon in two hands: no shield", () => {
    const marauders = unitNamed(chaos, "Chaos Marauder");
    const bare = structuredClone(marauders);
    bare.kit = ["Great Weapons", "Light Armour"];
    const as = (/** @type {typeof bare} */ unit, weapon = "Great Weapon") =>
      built({ ...chaos, units: [unit] }, unit, { weapon }).side.squads[0].as;
    // the card's 5+ is light armour and a shield
    expect(as(marauders)).toBe(6);
    // the same save with no shield in it
    expect(as(bare)).toBe(5);
  });

  it("Strike Last strikes at 1", () => {
    const marauders = unitNamed(chaos, "Chaos Marauder");
    const b = built(chaos, marauders, { weapon: "Great Weapon" });
    expect(strikes(b)[0]).toMatchObject({ i: 1, s: 5, ap: 2 });
  });

  it("crews strike once for each of the crew", async () => {
    const army = await armyFrom("tomb-kings.owb.json").catch(() => null);
    const chariots = army?.units.find((u) => /Chariot/.test(u.name));
    if (!army || !chariots) return;
    const crew = strikes(built(army, chariots)).filter((s) => s.times === 2);
    expect(crew.length).toBeGreaterThan(0);
  });

  it("a dragon's Thunderstomp isn't better against monsters", () => {
    const lord = unitNamed(darkElves, "Dark Elf Dreadlord");
    const knights = unitNamed(darkElves, "Cold One Knight");
    const stompAp = (/** @type {any} */ enemy) =>
      built(darkElves, lord, {}, { enemy }).side.squads[0].stomp?.ap;
    expect(stompAp(knights)).toBe(2);
    expect(stompAp(lord)).toBe(0);
  });
});

describe("crews and monsters", () => {
  it("a War Hydra strikes with its claws and its maws", async () => {
    const army = await armyFrom("dark-elves-monster-mash.bb.json");
    expect(
      strikes(built(army, unitNamed(army, "War Hydra"))).map((s) => [
        s.name,
        s.attacks,
        s.times,
      ]),
    ).toEqual([
      ["Wicked Claws", "2", undefined],
      ["Serrated Maws", "5", undefined],
      ["Whip", "1", 2],
    ]);
  });

  it("a war machine's Attacks are its whole crew's", async () => {
    const army = await armyFrom("grand-cathay.owb.json");
    const [crew] = strikes(built(army, unitNamed(army, "Grand Cannon")));
    expect(crew).toMatchObject({ attacks: "3" });
    expect(crew.times).toBeUndefined();
  });
});

describe("special rules", () => {
  it("Hatred: of the enemy's army, or not", () => {
    const shades = unitNamed(darkElves, "Shade");
    const against = (/** @type {string} */ slug) =>
      strikes(
        built(darkElves, shades, {}, { enemy: { ...shades, army: slug } }),
      )[0].rerollHits;
    expect(against("high-elf-realms")).toBe("failed");
    expect(against("skaven")).toBeUndefined();
    expect(uncounted(built(darkElves, shades))).not.toContain(
      "Hatred (High Elves)",
    );
  });

  it("Elven Reflexes is the rider's, not the Cold One's", () => {
    const knights = unitNamed(darkElves, "Cold One Knight");
    const [rider, mount] = strikes(built(darkElves, knights));
    expect([rider.i, mount.i]).toEqual([6, 2]);
  });

  it("a rule on one profile acts on it alone", () => {
    const knights = unitNamed(darkElves, "Cold One Knight");
    const [rider, mount] = strikes(built(darkElves, knights));
    expect(rider.onSix).toBeUndefined();
    expect(mount.onSix).toEqual([{ ap: 1 }]);
  });

  it("what isn't counted is listed, items too", () => {
    const duke = unitNamed(bretonnia, "Duke");
    const listed = built(bretonnia, duke).notCounted;
    for (const r of listed) expect(r.name).toBeTruthy();
    const names = listed.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

/** Every number a side holds @param {any} o @returns {number[]} */
const numbers = (o) =>
  typeof o === "number"
    ? [o]
    : o && typeof o === "object"
      ? Object.values(o).flatMap(numbers)
      : [];

describe("every list's units", () => {
  it.each(listNames())("%s: fight themselves", async (file) => {
    const army = await armyFrom(file);
    const d = randomDice();
    for (const unit of army.units) {
      const { side } = built(army, unit, {}, { charged: 3 });
      const foe = built(army, unit, {}, { wasCharged: true }).side;
      expect(numbers(side).every(Number.isFinite), unit.name).toBe(true);
      for (let n = 0; n < 5; n++) fightRound([side, foe], d);
    }
  });
});
