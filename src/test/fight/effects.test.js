/** What special rules do in the round: on a strike, a squad or a side */
import { describe, it, expect } from "vitest";
import { fightRound } from "../../fight/rules/round.js";
import { hero, rolls, side, strike, times } from "./sides.js";

const none = { strikes: [] };
/** One model that strikes once, with this on its strike
 * @param {any} s */
const one = (s = {}) =>
  side([{ models: 9, front: 1, contact: 1, strikes: [strike(s)] }]);
/** @param {any} [s] @param {any} [changes] */
const target = (s = {}, changes = {}) => side([{ ...none, ...s }], changes);
/** @param {any} a @param {any} b @param {number[]} dice */
const dealt = (a, b, ...dice) => fightRound([a, b], rolls(...dice)).wounds[0];

describe("on a strike", () => {
  it("re-rolls To Hit: all failures, or ones; once", () => {
    const hate = one({ rerollHits: "failed" });
    expect(dealt(hate, target(), 3, 4, 4)).toBe(1);
    expect(dealt(hate, target(), 3, 3, 4, 4)).toBe(0);
    const ones = one({ rerollHits: "ones" });
    expect(dealt(ones, target(), 1, 4, 4)).toBe(1);
    expect(dealt(ones, target(), 3, 4, 4)).toBe(0);
  });

  it("re-rolls To Wound of 1", () => {
    const choppa = one({ rerollWounds: "ones" });
    expect(dealt(choppa, target(), 4, 1, 4)).toBe(1);
    expect(dealt(choppa, target(), 4, 3, 4)).toBe(0);
  });

  it("Poisoned Attacks: a natural 6 To Hit is +2 To Wound", () => {
    const poison = one({ poisoned: true });
    expect(dealt(poison, target(), 6, 2)).toBe(1);
    expect(dealt(poison, target(), 5, 2)).toBe(0);
    // a natural 1 still fails; what can't be wounded still isn't
    expect(dealt(one({ poisoned: true, s: 10 }), target(), 6, 1)).toBe(0);
    expect(dealt(poison, target({ t: 9 }), 6, 6)).toBe(0);
  });

  it("Armour Bane: a natural 6 To Wound betters its AP", () => {
    const bane = one({ onSix: [{ ap: 2 }] });
    expect(dealt(bane, target({ as: 4 }), 4, 6, 5)).toBe(1);
    expect(dealt(bane, target({ as: 4 }), 4, 5, 5)).toBe(0);
  });

  it("Cleaving Blow: no armour or Regeneration, for the troop types named", () => {
    const cleave = one({ onSix: [{ noArmour: ["RI"] }] });
    const armoured = { as: 2, regen: 2, models: 1, front: 1, contact: 1 };
    expect(fightRound([cleave, target(armoured)], rolls(4, 6)).outcome).toBe(
      "destroyed",
    );
    const beast = target({ ...armoured, troopTypes: ["MCr"] });
    expect(dealt(cleave, beast, 4, 6, 6)).toBe(0);
  });

  it("Killing Blow takes every Wound left, on a 5+ if its rule says so", () => {
    const kb = { noArmour: ["RI"], slays: /** @type {const} */ (true) };
    const lord = target({ w: 3, models: 1, front: 1, contact: 1 });
    expect(dealt(one({ onSix: [kb] }), lord, 4, 6)).toBe(3);
    expect(dealt(one({ onSix: [kb] }), lord, 4, 5)).toBe(1);
    expect(dealt(one({ onSix: [{ ...kb, from: 5 }] }), lord, 4, 5)).toBe(3);
  });

  it("Multiple Wounds: rolled for each, never spilling over", () => {
    const d3 = one({ multiply: "D3" });
    const ogres = target({ w: 4 });
    expect(dealt(d3, ogres, 4, 4, 5)).toBe(3);
    expect(dealt(one({ multiply: "2" }), target(), 4, 4)).toBe(1);
  });

  it("Slayer: 4+ always wounds", () => {
    expect(dealt(one({ woundsOn: 4 }), target({ t: 9 }), 4, 4)).toBe(1);
    expect(dealt(one({ woundsOn: 4 }), target({ t: 9 }), 4, 3)).toBe(0);
  });

  it.each([
    ["non-magical", {}, 0],
    ["non-magical", { magical: true }, 1],
    ["flaming", {}, 1],
    ["flaming", { flaming: true }, 0],
    ["magical or flaming", {}, 1],
    ["magical or flaming", { magical: true }, 0],
  ])("a Ward save against %s attacks: %o", (only, s, wounds) => {
    const ward = { base: 5, only };
    expect(dealt(one(s), target({ ward }), 4, 4, 5)).toBe(wounds);
  });
});

describe("on a squad", () => {
  it("Flammable: no Regeneration from Flaming Attacks", () => {
    const body = { regen: 2, flammable: true, models: 1, front: 1, contact: 1 };
    const bout = (/** @type {any} */ s) =>
      fightRound([one(s), target(body)], rolls(4, 4, 6)).outcome;
    expect(bout({ flaming: true })).toBe("destroyed");
    expect(bout({})).not.toBe("destroyed");
  });

  it("the rank behind supports with one attack each", () => {
    const spears = [strike({ attacks: "2", supports: true }), strike()];
    const a = side([{ front: 5, contact: 5, support: 4, strikes: spears }]);
    const d = rolls();
    fightRound([a, target()], d);
    expect(d.used()).toBe(5 * 2 + 4 + 5);
  });

  it("losses past the front rank thin those who support", () => {
    const spears = [strike({ supports: true })];
    const a = side([{ front: 2, contact: 2, support: 5, strikes: spears }]);
    const fast = side([{ strikes: [strike({ i: 4 })] }]);
    // 3 slain: the front 2 and one behind; 4 are left to support
    const d = rolls(4, 4, 4, 1, 1, 4, 4, 4);
    fightRound([a, fast], d);
    expect(d.used()).toBe(8 + 4 + 2);
  });
});

describe("on a side", () => {
  const lost = (/** @type {any} */ changes, /** @type {number[]} */ ...dice) =>
    fightRound([target({ bonus: 3 }), target({}, changes)], rolls(...dice));

  it("First Charge: the enemy has no Rank Bonus", () => {
    const ranked = target({}, { rankBonus: [2, 2] });
    const lances = target({}, { charged: 1, disrupts: true });
    expect(fightRound([lances, ranked], rolls()).score).toEqual([0, 0]);
    expect(
      fightRound([target({}, { disrupts: true }), ranked], rolls()).score,
    ).toEqual([0, 2]);
  });

  it("Unbreakable gives ground, Stubborn falls back, with no dice", () => {
    expect(lost({ holds: "unbreakable" }, 6, 6).outcome).toBe("gives ground");
    expect(lost({ holds: "stubborn" }, 6, 6).outcome).toBe("falls back");
  });

  it("Shieldwall gives ground in place of falling back", () => {
    expect(lost({ shieldwall: true }, 3, 4).outcome).toBe("gives ground");
    expect(lost({ shieldwall: true }, 4, 4).outcome).toBe("breaks");
  });

  it("Unstable: a Wound for each point it lost by, less Indomitable", () => {
    const few = { ...none, models: 3 };
    const end = (/** @type {any} */ changes) =>
      fightRound(
        [
          target({ bonus: 3 }),
          side([few], { holds: "unbreakable", ...changes }),
        ],
        rolls(),
      );
    expect(end({ unstable: true })).toMatchObject({
      outcome: "destroyed",
      wounds: [0, 0],
    });
    expect(end({ unstable: true, steadies: 1 }).outcome).toBe("gives ground");
  });

  it("Daemonic Instability: Wounds by which it fails; double 6 takes all", () => {
    const daemons = { instability: true, holds: "unbreakable" };
    const end = (/** @type {any} */ changes, /** @type {number[]} */ ...dice) =>
      fightRound(
        [
          target({ bonus: 3 }),
          side([{ ...none, models: 3 }], { ...daemons, ...changes }),
        ],
        rolls(...dice),
      ).outcome;
    // Leadership 7: 7 + 3 fails by 3; 4 + 3 passes
    expect(end({}, 3, 4)).toBe("destroyed");
    expect(end({}, 2, 2)).toBe("gives ground");
    expect(end({ steadies: 1 }, 3, 4)).toBe("gives ground");
    expect(end({ steadies: 9 }, 6, 6)).toBe("destroyed");
  });

  it("Warband adds the Rank Bonus to the unit's Leadership", () => {
    const warband = { warband: true, rankBonus: [2] };
    // lost by 1: a roll of 8 on Leadership 9
    expect(lost(warband, 4, 4).outcome).toBe("gives ground");
    expect(lost({ rankBonus: [2] }, 4, 4).outcome).toBe("breaks");
  });

  it("Terror: -1 Leadership to the loser's Break test", () => {
    const winner = target({ bonus: 1 }, { terrifies: true });
    const bout = fightRound(
      [winner, target({}, { fearless: true })],
      rolls(3, 4),
    );
    expect(bout.outcome).toBe("breaks");
  });

  it.each(["fear", "terror"])("not to losers who cause %s", (cause) => {
    const winner = target({ bonus: 1 }, { terrifies: true });
    const loser = target({}, { fearless: true, [cause]: true });
    expect(fightRound([winner, loser], rolls(3, 4)).outcome).toBe("falls back");
  });
});

describe("Fear", () => {
  const ghouls = (/** @type {any} */ c = {}) =>
    target({ models: 20 }, { fear: true, ...c });
  /** Rolls of 4 hit at 4+, not at 5+; the first two dice are the Fear test
   * @param {any} mine @param {any} theirs @param {number[]} test */
  const hitsWith = (mine, theirs, ...test) =>
    dealt(
      side([{ front: 5, strikes: [strike()] }], mine),
      theirs,
      ...test,
      ...times(10, 4),
    );

  it("a failed Leadership test is -1 To Hit", () => {
    expect(hitsWith({}, ghouls(), 4, 4)).toBe(0);
    expect(hitsWith({}, ghouls(), 3, 4)).toBe(5);
  });

  it("no test against a lower Unit Strength, or for those who don't fear", () => {
    expect(hitsWith({}, target({ models: 5 }, { fear: true }))).toBe(5);
    expect(hitsWith({ fearless: true }, ghouls())).toBe(5);
    expect(hitsWith({ fear: true }, ghouls())).toBe(5);
    expect(hitsWith({ fear: true }, ghouls({ terror: true }), 4, 4)).toBe(0);
  });

  it("Veteran re-rolls the test", () => {
    expect(hitsWith({ rerollFear: true }, ghouls(), 4, 4, 3, 4)).toBe(5);
  });

  it("a natural 6 still hits", () => {
    const poor = side([{ front: 1, contact: 1, strikes: [strike({ ws: 1 })] }]);
    const best = ghouls();
    best.squads[0].ws = 10;
    expect(dealt(poor, best, 6, 6, 6, 4)).toBe(1);
  });
});

describe("rules on a lone model", () => {
  it("a duellist's overkill counts Multiple Wounds past its last", () => {
    const lord = hero({ duels: true, strikes: [strike({ multiply: "3" })] });
    const foe = hero({ ...none, duels: true });
    const bout = fightRound([side([lord]), side([{}, foe])], rolls(4, 4));
    expect(bout.wounds[0]).toBe(1);
    expect(bout.score[0]).toBe(1 + 2);
  });
});
