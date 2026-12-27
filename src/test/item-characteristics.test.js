/**
 * Magic items that change a characteristic for the whole game: the change
 * is in the profile, not only in the item's words
 */
import { describe, it, expect } from "vitest";
import { withItemStatMods } from "../parsers/list/items.js";
import { CORE_MAGIC_ITEMS } from "../data/magic-items.js";
import { getRuleset, resolveMagicItems } from "../parsers/resolve.js";

/** @param {Record<string, unknown>} [over] */
const line = (over = {}) =>
  /** @type {any} */ ({
    Name: "Model",
    M: "4",
    WS: "4",
    BS: "4",
    S: "4",
    T: "4",
    W: "2",
    I: "4",
    A: "3",
    Ld: "8",
    ...over,
  });
const champion = line({ Name: "Champion", A: "4" });
const steed = line({ Name: "Steed", M: "8", T: "-", W: "-", Ld: "-" });

/**
 * @param {string} name
 * @param {{ version?: string, extra?: object }} [of]
 */
const itemOf = (name, { version, extra = {} } = {}) => {
  const [composition, v] = version?.split(" ") ?? [];
  const ruleset = composition ? getRuleset(composition, v) : undefined;
  const [item] = resolveMagicItems([name], ruleset);
  expect(item?.name).toBeTruthy();
  return /** @type {any} */ ({ ...item, ...extra });
};

/** What changed between two profile lines @param {any} from @param {any} to */
const changes = (from, to) =>
  Object.fromEntries(
    Object.keys(from)
      .filter((k) => from[k] !== to[k])
      .map((k) => [k, Number(to[k]) - Number(from[k])]),
  );

describe("magic items' changes to characteristics", () => {
  it.each([
    ["Curse of the Revenant", { W: 1 }],
    ["Mantle of Stone", { T: 1, I: -1 }],
    ["The Accursed Armour", { T: 1, WS: -1, I: -1 }],
    ["Martog's Best Basha", { WS: 1, I: 1 }],
    ["Dead 'Ard Armour", { T: 1 }],
    ["Da Thinkin' Orc's 'At", { I: 1 }],
    ["Chaos Runesword", { WS: 1, I: 1 }],
    ["Daemonic Platemail", { T: 1, I: 1 }],
    ["Extra Arm", { A: 1 }],
    ["Might of Khorne", { S: 1 }],
    ["Many Arms", { A: 1 }],
    ["Blood of Caledor", { WS: 1 }],
    ["Uncanny Senses", { I: 1 }],
    ["Rune of Iron", { W: 1 }],
    ["Rune of Fortitude", { T: 1 }],
    ["Mawseeker", { T: 1 }],
    ["Longstrider", { M: 1 }],
    ["Circlet of Atrazar", { W: 1, T: 1 }],
  ])("%s: the bearer's line only", (name, by) => {
    const stats = [line(), champion, steed];
    const out = withItemStatMods(stats, [itemOf(name)]);
    expect(changes(stats[0], out[0])).toEqual(by);
    expect(out.slice(1)).toEqual(stats.slice(1));
  });

  it.each([
    ["Icon of the Sacred Eye", { WS: 1 }],
    ["The Big Red Raggedy Flag", { WS: 1 }],
    ["Banner of Resilience", { T: 1 }],
  ])("%s: every model of the unit, not its mounts", (name, by) => {
    const stats = [line(), champion, steed];
    const out = withItemStatMods(stats, [itemOf(name)]);
    expect(changes(stats[0], out[0])).toEqual(by);
    expect(changes(stats[1], out[1])).toEqual(by);
    expect(out[2]).toEqual(steed);
  });

  it("the Resolute Dead banner slows the unit, its mounts too", () => {
    const stats = [line(), champion, steed];
    const out = withItemStatMods(stats, [
      itemOf("The Banner of the Resolute Dead"),
    ]);
    expect(out.map((l) => l.M)).toEqual(["3", "3", "7"]);
  });

  it("counts each Rune of Fortitude", () => {
    const [out] = withItemStatMods(
      [line()],
      [itemOf("Rune of Fortitude", { extra: { count: 2 } })],
    );
    expect(out.T).toBe("6");
  });

  it("never goes below 1", () => {
    const [out] = withItemStatMods(
      [line({ I: "1" })],
      [itemOf("Mantle of Stone")],
    );
    expect(out.I).toBe("1");
  });

  it("a champion's item changes the champion, not the rank and file", () => {
    const stats = [line(), champion, steed];
    const out = withItemStatMods(stats, [
      itemOf("Dead 'Ard Armour", { extra: { championOnly: true } }),
    ]);
    expect(out[0]).toEqual(stats[0]);
    expect(out[1].T).toBe("5");
    expect(out[2]).toEqual(steed);
  });

  it("Circlet of Atrazar: no Toughness on a monster", () => {
    const dragon = /** @type {any} */ ({
      name: "Sun Dragon",
      kind: "monster",
      wBonus: 5,
      tBonus: 2,
    });
    const [out] = withItemStatMods(
      [line()],
      [itemOf("Circlet of Atrazar")],
      dragon,
    );
    expect(changes(line(), out)).toEqual({ W: 1 });
  });

  it.each([
    ["Mawseeker", "ok-renegade v1.5.2.2", { T: 1 }],
    ["Longstrider", "ok-renegade v1.5.2.2", { M: 1 }],
    ["Longstrider", "ok-renegade v1.5.3.2.1", { M: 2 }],
    ["Mantle of Stone", "cd-renegade v1.5.2.2", { T: 1, I: -1 }],
    ["Many Arms", "doc-renegade v1.5.2.1", { A: 1 }],
    ["Standard of Chaotic Glory", "doc-renegade v1.5.2.1", { Ld: 1 }],
  ])("%s in %s", (name, version, by) => {
    const [out] = withItemStatMods([line()], [itemOf(name, { version })]);
    expect(changes(line(), out)).toEqual(by);
  });
});

it("every item is found by its own name", () => {
  const lost = CORE_MAGIC_ITEMS.map((i) => i.name).filter(
    (name) => resolveMagicItems([name]).length === 0,
  );
  expect(lost).toEqual([]);
});
