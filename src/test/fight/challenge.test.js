/** A challenge: two models fight each other alone, or one refuses */
import { describe, it, expect } from "vitest";
import { fightRound } from "../../fight/rules/round.js";
import { hero, rolls, side, strike, times } from "./sides.js";

const none = { strikes: [] };
const duels = /** @type {const} */ (true);

describe("a challenge accepted", () => {
  it("the two strike only each other, and no one else strikes them", () => {
    const mine = side([
      none,
      hero({ duels, w: 3, strikes: [strike({ i: 5 })] }),
    ]);
    const foe = hero({ ...none, duels, w: 3 });
    const bout = fightRound([mine, side([none, foe])], rolls(4, 4));
    expect(bout.wounds).toEqual([1, 0]);
    // rank and file with only a duellist before them strike no one
    const alone = fightRound(
      [side([{}, hero({ ...none, duels })]), side([hero({ ...none, duels })])],
      rolls(...times(10, 4)),
    );
    expect(alone.wounds).toEqual([0, 0]);
  });

  it("overkill: +1 for each excess Wound, to +5", () => {
    const lord = (/** @type {string} */ attacks) =>
      hero({ duels, strikes: [strike({ attacks })] });
    const champion = hero({ ...none, kind: "champion", duels });
    const score = (/** @type {number} */ n) =>
      fightRound(
        [side([lord(`${n}`)]), side([none, champion])],
        rolls(...times(2 * n, 4)),
      );
    expect(score(3).score[0]).toBe(1 + 2);
    expect(score(9).score[0]).toBe(1 + 5);
    expect(score(9).wounds[0]).toBe(1);
  });

  it("slain first: neither it nor its mount strikes", () => {
    const quick = hero({ duels, strikes: [strike({ i: 6 })] });
    const rider = hero({
      duels,
      strikes: [strike({ i: 4 }), strike({ i: 3, name: "Warhorse" })],
    });
    const d = rolls(4, 4);
    fightRound([side([none, quick]), side([none, rider])], d);
    // its two dice, and the loser's Break test
    expect(d.used()).toBe(4);
  });

  it("Impact Hits come before challenges: they strike the unit", () => {
    const impact = { hits: "1", s: 4, ap: 0 };
    const chariot = hero({ ...none, duels, impact });
    const bout = fightRound(
      [side([chariot], { charged: 3 }), side([hero({ ...none, duels }), none])],
      rolls(4),
    );
    expect(bout.wounds[0]).toBe(1);
    expect(bout.outcome).not.toBe("destroyed");
    const lone = fightRound(
      [side([chariot], { charged: 3 }), side([hero({ ...none, duels })])],
      rolls(4),
    );
    expect(lone.outcome).toBe("destroyed");
  });

  it("slain by Impact Hits: no challenge, so its rival strikes the unit", () => {
    const impact = { hits: "3", s: 4, ap: 0 };
    const chariot = hero({ duels, impact, strikes: [strike()] });
    const enemy = side([
      hero({ ...none, kind: "champion", duels }),
      hero({ ...none, w: 9 }),
    ]);
    const bout = fightRound(
      [side([chariot], { charged: 3 }), enemy],
      rolls(4, 4, 4, 4, 4),
    );
    // the champion, no overkill, then a Wound on the character
    expect(bout.wounds[0]).toBe(2);
    expect(bout.score[0]).toBe(2);
  });

  it("Stomp Attacks are the duellist's own: at the enemy's", () => {
    const stomp = { hits: "1", s: 4, ap: 0 };
    const beast = hero({ ...none, duels, stomp });
    const foe = side([none, hero({ ...none, duels, w: 3 })]);
    const bout = fightRound([side([beast]), foe], rolls(4));
    expect(bout.wounds[0]).toBe(1);
  });
});

describe("a challenge refused", () => {
  it("whoever retires neither strikes, is struck nor lends Leadership", () => {
    const coward = hero({ retired: true, ld: 10, bonus: 1 });
    const winner = side([{ ...none, bonus: 2 }]);
    const d = rolls(4, 4);
    const bout = fightRound([winner, side([none, coward])], d);
    expect(bout.score).toEqual([2, 0]);
    expect(d.used()).toBe(2);
    expect(bout.outcome).toBe("breaks");
  });
});
