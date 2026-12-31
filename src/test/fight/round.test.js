/** One round of combat, with no special rules */
import { describe, it, expect } from "vitest";
import { fightRound } from "../../fight/rules/round.js";
import { breakTest } from "../../fight/rules/result.js";
import { hero, rolls, side, squad, strike, times } from "./sides.js";

const none = { strikes: [] };
/** Whoever has this many dice rolled for them: attacks that all miss */
const missesOf = (/** @type {any} */ a, /** @type {any} */ b) => {
  const d = rolls();
  fightRound([a, b], d);
  return d.used();
};

describe("who strikes, and when", () => {
  it("the slain lose their attacks to a higher Initiative", () => {
    // 5 hit (4+), 5 wound (4+), no saves: 5 dead before the other 5 strike
    const fast = side([{ strikes: [strike({ i: 4 })] }]);
    const d = rolls(...times(5, 4), ...times(5, 4));
    const bout = fightRound([fast, side([{}])], d);
    expect(bout.wounds).toEqual([5, 0]);
    // no attacks back; 2D6 for the Break test
    expect(d.used()).toBe(12);
  });

  it("equal Initiative strikes together, whatever is slain", () => {
    const d = rolls(...times(10, 4), ...times(5, 4), ...times(5, 4));
    const bout = fightRound([side([{}]), side([{}])], d);
    expect(bout.wounds).toEqual([5, 5]);
    expect(bout.winner).toBe(null);
  });

  it.each([
    [0, 0],
    [2, 5],
    [3, 5],
  ])('a charge of %i" adds that to Initiative', (charged, dealt) => {
    // Initiative 3 against 4: 2" is enough to strike first
    const slow = side([{}], { charged: /** @type {any} */ (charged) });
    const quick = side([{ strikes: [strike({ i: 4 })] }]);
    const bout = fightRound([slow, quick], rolls(...times(10, 4)));
    expect(bout.wounds[0]).toBe(dealt);
  });

  it("never past Initiative 10", () => {
    const a = side([{ strikes: [strike({ i: 9 })] }], { charged: 3 });
    const b = side([{ strikes: [strike({ i: 10 })] }]);
    const bout = fightRound([a, b], rolls(...times(10, 4), ...times(10, 4)));
    expect(bout.wounds).toEqual([5, 5]);
  });

  it("models in contact make every Attack, the rest of the rank one each", () => {
    const wide = side([
      { front: 5, contact: 3, strikes: [strike({ attacks: "2" })] },
    ]);
    expect(missesOf(wide, side([none]))).toBe(3 * 2 + 2);
  });

  it("a second weapon's attacks are for models in contact only", () => {
    const tail = strike({ contactOnly: true });
    const a = side([{ front: 5, contact: 3, strikes: [strike(), tail] }]);
    expect(missesOf(a, side([none]))).toBe(5 + 3);
  });

  it("losses close in: those out of contact go first", () => {
    const fast = side([{ strikes: [strike({ i: 4 })] }]);
    const wide = side([
      { front: 5, contact: 3, strikes: [strike({ attacks: "2" })] },
    ]);
    // 2 slain: the 3 left are all in contact, with 2 attacks each
    const d = rolls(4, 4, 1, 1, 1, 4, 4);
    fightRound([fast, wide], d);
    expect(d.used()).toBe(7 + 6 + 2);
  });

  it("wiped out first: no attacks, no Break test", () => {
    const fast = side([{ strikes: [strike({ i: 4 })] }]);
    const few = side([{ models: 3, front: 3, contact: 3 }]);
    const d = rolls(...times(10, 4));
    const bout = fightRound([fast, few], d);
    expect(bout).toMatchObject({ winner: 0, outcome: "destroyed" });
    // no more score than there were Wounds
    expect(bout.wounds).toEqual([3, 0]);
    expect(d.used()).toBe(10);
  });
});

describe("hits, wounds and saves", () => {
  const one = (/** @type {any} */ s = {}) =>
    side([{ models: 5, front: 1, contact: 1, strikes: [strike(s)] }]);
  const target = (/** @type {any} */ s) => side([{ ...none, ...s }]);
  /** @param {any} a @param {any} b @param {number[]} dice */
  const dealt = (a, b, ...dice) => fightRound([a, b], rolls(...dice)).wounds[0];

  it("armour, less AP; a natural 1 always fails", () => {
    expect(dealt(one(), target({ as: 4 }), 4, 4, 4)).toBe(0);
    expect(dealt(one({ ap: 1 }), target({ as: 4 }), 4, 4, 4)).toBe(1);
    expect(dealt(one({ ap: 1 }), target({ as: 4 }), 4, 4, 5)).toBe(0);
    expect(dealt(one(), target({ as: 1 }), 4, 4, 1)).toBe(1);
  });

  it("a save past 6+ isn't rolled", () => {
    const d = rolls(4, 4, 6);
    fightRound([one({ ap: 3 }), target({ as: 4, ward: { base: 6 } })], d);
    // the 6 was the Ward save's
    expect(d.used()).toBe(3);
  });

  it("a Ward save better against S5+", () => {
    const ward = { base: 6, vsStrong: 5 };
    expect(dealt(one({ s: 5 }), target({ ward }), 4, 4, 5)).toBe(0);
    expect(dealt(one({ s: 4 }), target({ ward }), 4, 4, 5)).toBe(1);
  });

  it("Regeneration gives the Wound back, and it still counts", () => {
    const regen = target({ regen: 5, models: 1, front: 1, contact: 1 });
    const bout = fightRound([one(), regen], rolls(4, 4, 5));
    expect(bout.wounds[0]).toBe(1);
    expect(bout.outcome).not.toBe("destroyed");
  });

  it("Wounds add up on one model", () => {
    const ogres = target({ w: 3, models: 2, front: 2, contact: 2 });
    expect(dealt(one({ attacks: "2" }), ogres, 4, 4, 4, 4)).toBe(2);
  });

  it("a weapon that hits automatically rolls no To Hit", () => {
    expect(dealt(one({ ws: null }), target({}), 4)).toBe(1);
  });
});

describe("Impact Hits and Stomp Attacks", () => {
  const impact = { hits: "2", s: 4, ap: 0 };

  it('Impact Hits come first, on a charge of 3" or more', () => {
    const chariot = (/** @type {any} */ charged) =>
      side([hero({ ...none, impact })], { charged });
    // 2 automatic hits, wounding on 3+
    expect(fightRound([chariot(3), side([none])], rolls(3, 3)).wounds[0]).toBe(
      2,
    );
    expect(fightRound([chariot(2), side([none])], rolls(3, 3)).wounds[0]).toBe(
      0,
    );
  });

  it("each model in contact makes them", () => {
    const boars = side([{ ...none, front: 5, contact: 3, impact }], {
      charged: 3,
    });
    expect(missesOf(boars, side([none]))).toBe(6);
  });

  it("Stomp Attacks come last: the slain make none", () => {
    const stomp = { hits: "2", s: 4, ap: 0 };
    const beast = side([hero({ ...none, stomp })]);
    const slow = side([{ strikes: [strike({ i: 1 })], front: 1, contact: 1 }]);
    expect(fightRound([beast, slow], rolls(4, 4)).wounds).toEqual([0, 1]);
  });
});

describe("the combat result", () => {
  /** Both sides miss: only the bonuses count
   * @param {any} a @param {any} b */
  const score = (a, b) => fightRound([a, b], rolls()).score;

  it("ranks, by the models lost, and a squad's own bonus", () => {
    const ranked = side([{ ...none, bonus: 2 }], { rankBonus: [2, 1, 1, 0] });
    expect(score(ranked, side([none]))).toEqual([4, 0]);
    const d = rolls(4, 1, 1, 1, 1, 4);
    const bout = fightRound([side([{}]), ranked], d);
    expect(bout.score).toEqual([1, 3]);
  });

  it("Close Order needs Unit Strength 10 at the end", () => {
    const ten = side([none], { closeOrder: true });
    expect(score(ten, side([none]))).toEqual([1, 0]);
    const bout = fightRound([side([{}]), ten], rolls(4, 1, 1, 1, 1, 4));
    expect(bout.score).toEqual([1, 0]);
  });

  it("Massed Infantry: +1 with the higher Unit Strength", () => {
    const horde = side([{ ...none, models: 11 }], { massed: true });
    expect(score(horde, side([none]))).toEqual([1, 0]);
    expect(score(horde, side([{ ...none, models: 11 }]))).toEqual([0, 0]);
  });

  it("a draw goes to the only musician", () => {
    const drum = side([none], { musician: true });
    expect(fightRound([side([none]), drum], rolls()).winner).toBe(1);
    expect(fightRound([drum, drum], rolls()).winner).toBe(null);
  });
});

describe("the Break test, Leadership 7, lost by 2", () => {
  const test = (/** @type {any} */ changes, /** @type {number[]} */ ...dice) =>
    breakTest(
      { ld: 7, by: 2, outnumbered: false, reroll: false, ...changes },
      rolls(...dice),
    );

  it.each([
    [[4, 4], "breaks"],
    [[3, 3], "falls back"],
    [[2, 3], "gives ground"],
    [[1, 1], "gives ground"],
  ])("a roll of %o %s", (dice, outcome) => {
    expect(test({}, ...dice)).toBe(outcome);
  });

  it("a natural double 1 gives ground however badly it lost", () => {
    expect(test({ by: 12 }, 1, 1)).toBe("gives ground");
  });

  it("falling back from more than twice the Unit Strength is breaking", () => {
    expect(test({ outnumbered: true }, 3, 3)).toBe("breaks");
  });

  it("the Battle Standard: a break is rolled again, once", () => {
    expect(test({ reroll: true }, 4, 4, 2, 3)).toBe("gives ground");
    expect(test({ reroll: true }, 4, 4, 5, 5)).toBe("breaks");
  });

  it("the highest Leadership in the unit counts, or the General's near", () => {
    const winner = side([{ ...none, bonus: 2 }]);
    const led = side([none, hero({ ...none, ld: 9 })]);
    const outcome = (/** @type {any} */ loser) =>
      fightRound([winner, loser], rolls(4, 4)).outcome;
    expect(outcome(side([none]))).toBe("breaks");
    expect(outcome(led)).toBe("falls back");
    expect(outcome(side([none], { generalLd: 10 }))).toBe("gives ground");
  });
});

describe("several squads", () => {
  it("attacks fall on the rank and file, then the champion, not a character", () => {
    const loner = squad({ ...none, models: 1, front: 1, contact: 1 });
    const champion = hero({ ...none, kind: "champion" });
    const lord = hero(none);
    const fast = side([{}]);
    const bout = fightRound(
      [fast, side([loner, champion, lord])],
      rolls(...times(10, 4)),
    );
    expect(bout.wounds[0]).toBe(2);
    expect(bout.outcome).not.toBe("destroyed");
  });

  it("with no one else left, a character is hit", () => {
    const bout = fightRound(
      [side([{}]), side([hero(none)])],
      rolls(...times(10, 4)),
    );
    expect(bout.outcome).toBe("destroyed");
  });
});
