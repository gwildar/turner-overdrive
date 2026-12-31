/** Troop types' own rules in a fight, and who still helps a side */
import { describe, it, expect } from "vitest";
import { CORE_RULES } from "../../data/special-rules.js";
import { MAGIC_ITEMS } from "../../data/magic-items.js";
import { effectsOf, namedRules } from "../../fight/rules/effects.js";
import {
  choicesFor,
  matchup,
  startingChoice,
} from "../../fight/rules/matchup.js";
import { ownGame } from "../../fight/rules/own-game.js";
import { fightRound } from "../../fight/rules/round.js";
import { hero, rolls, side, strike, times } from "./sides.js";
import { armyFrom, built, unitNamed } from "./sides-from-lists.js";

const [bretonnia, chaos, nuln, cathay, garrison, elves] = await Promise.all(
  [
    "bretonnia.owb.json",
    "warriors-of-chaos.bb.json",
    "city-state-of-nuln.owb.json",
    "grand-cathay.owb.json",
    "chaos-dwarfs-garrison.bb.json",
    "high-elf-realms.owb.json",
  ].map(armyFrom),
);
const none = { strikes: [] };
const duels = /** @type {const} */ (true);
/** Dice a side's attacks use, all missing */
const missesOf = (/** @type {any} */ squad) => {
  const d = rolls();
  fightRound([side([squad]), side([none])], d);
  return d.used();
};

describe("Press of Battle", () => {
  const marauders = unitNamed(chaos, "Chaos Marauder");
  /** @param {any} [choice] @param {any} [now] */
  const front = (choice, now) => {
    const { side: s } = built(chaos, marauders, choice, now);
    const { front: first, second, support } = s.squads[0];
    return { first, second, support };
  };

  it("the second rank fights too, one attack each", () => {
    expect(missesOf({ second: 5 })).toBe(10);
    expect(missesOf({ second: 5, strikes: [strike({ attacks: "2" })] })).toBe(
      5 * 2 + 5,
    );
    // a third rank supports, with the weapons for it
    const spears = [strike({ supports: true })];
    expect(missesOf({ second: 5, support: 5, strikes: spears })).toBe(15);
  });

  it("the first rank falls first, then the second", () => {
    const quick = side([{ strikes: [strike({ i: 5, attacks: "7" })] }]);
    const block = side([{ models: 15, second: 5, support: 5 }]);
    // 7 of 10 fall: 3 of the second rank strike back
    const d = rolls(...times(7, 4), ...times(7, 4));
    fightRound(
      [side([{ ...quick.squads[0], front: 1, contact: 1 }]), block],
      d,
    );
    expect(d.used()).toBe(14 + 3 + 2);
  });

  it("infantry two ranks deep, unless it charged", () => {
    // 24, five wide, its champion in the front rank
    expect(front({ width: 5 })).toEqual({ first: 4, second: 5, support: 5 });
    expect(front({ width: 5 }, { charged: 3 })).toEqual({
      first: 4,
      second: 0,
      support: 5,
    });
  });

  it("not in a Marching Column, which has no ranks or Close Order either", () => {
    const { side: column } = built(chaos, marauders, { width: 3 });
    expect(column.squads[0].second).toBe(0);
    expect(column.closeOrder).toBe(false);
    expect(Math.max(...column.rankBonus)).toBe(0);
  });

  it("not cavalry", () => {
    const knights = unitNamed(chaos, "Chaos Knight");
    expect(built(chaos, knights, { width: 4 }).side.squads[0].second).toBe(0);
  });
});

it("a deep unit starts wide enough to fight, not in a Marching Column", () => {
  const foot = bretonnia.units.find((u) => u.strength === 20);
  if (!foot) throw new Error("no foot knights");
  expect(built(bretonnia, foot).width).toBe(5);
});

describe("Parry", () => {
  const as = (/** @type {any} */ army, /** @type {string} */ name) => {
    const unit = unitNamed(army, name);
    /** @param {string} weapon */
    return (weapon) => built(army, unit, { weapon }).side.squads[0].as;
  };

  it("a hand weapon and shield improve armour by 1, to 3+ at best", () => {
    expect(as(garrison, "Black Orc")("Hand Weapon")).toBe(3);
    expect(as(cathay, "Jade Warrior")("Hand Weapon")).toBe(3);
  });

  it("not without a shield, nor in the saddle", () => {
    expect(as(nuln, "Militia Fighter")("Hand Weapon")).toBe(
      built(nuln, unitNamed(nuln, "Militia Fighter")).side.squads[0].as,
    );
    expect(as(bretonnia, "Grail Knight")("Hand Weapon")).toBe(3);
  });
});

describe("a duellist slain", () => {
  const champion = hero({ ...none, kind: "champion", duels });

  it("a mount's later attacks are lost, not overkill", () => {
    const lord = hero({
      duels,
      strikes: [strike({ i: 6 }), strike({ i: 2, attacks: "5" })],
      stomp: { hits: "3", s: 5, ap: 0 },
    });
    const bout = fightRound(
      [side([lord]), side([none, champion])],
      rolls(...times(40, 6)),
    );
    expect(bout.wounds[0]).toBe(1);
    expect(bout.score[0]).toBe(1);
  });
});

describe("who helps a side", () => {
  const knights = unitNamed(bretonnia, "Grail Knight");
  const paladin = unitNamed(bretonnia, "Paladin");

  it("a mounted character isn't Massed Infantry: its troop type is its mount's", () => {
    expect(paladin.mount).toBeTruthy();
    expect(built(bretonnia, paladin).side.massed).toBe(false);
  });

  it("a Battle Standard Bearer who retired gives no re-roll or banner", () => {
    const bearer = { charIds: [paladin.id], mode: "close-order", width: 5 };
    /** @param {any} [more] */
    const rerolls = (more) =>
      built(bretonnia, knights, { ...bearer, ...more }).side.squads.some(
        (s) => s.bsb && !s.retired,
      );
    expect(rerolls()).toBe(true);
    expect(rerolls({ retired: paladin.id })).toBe(false);
  });

  it("nor one slain before the Break test", () => {
    const outcome = (/** @type {any} */ bearer) =>
      fightRound(
        [
          side([{ strikes: [strike({ i: 9, attacks: "3" })] }]),
          side([{ ...none, ld: 2 }, hero({ ...none, ...bearer })]),
        ],
        // five hit and wound twice; the first Break test fails, the second
        // would hold
        rolls(...times(15, 4), ...times(15, 4), 6, 5, 1, 1),
      ).outcome;
    expect(outcome({ bsb: true })).toBe("gives ground");
    expect(outcome({ bsb: true, retired: true })).toBe("breaks");
  });

  it("the General and Battle Standard don't help Undisciplined units", () => {
    const near = { bsbNear: true, generalNear: true };
    const hounds = unitNamed(chaos, "Chaos Warhound");
    expect(built(chaos, hounds, near).side).toMatchObject({
      reroll: false,
      generalLd: null,
    });
    const marauders = unitNamed(chaos, "Chaos Marauder");
    expect(built(chaos, marauders, near).side.reroll).toBe(true);
  });

  it("+1 Weapon Skill counts when it's struck too", () => {
    const guard = elves.units.find((u) =>
      u.specialRules?.some((r) => r.id === "martial prowess"),
    );
    if (!guard) throw new Error("no Martial Prowess");
    const { side: s } = built(elves, guard);
    expect(s.squads[0].ws).toBe(s.squads[0].strikes[0].ws);
  });

  it("a character's Unit Strength counts for Close Order's bonus", () => {
    /** @param {any[]} more */
    const score = (...more) =>
      fightRound(
        [
          side([{ ...none, models: 9 }, ...more], { closeOrder: true }),
          side([none]),
        ],
        rolls(),
      ).score[0];
    expect(score()).toBe(0);
    expect(score(hero(none))).toBe(1);
  });

  it("a character alone can't refuse a challenge", () => {
    const champion = unitNamed(chaos, "Exalted Champion");
    const alone = startingChoice(chaos, champion, ownGame({}));
    expect(choicesFor(chaos, alone, 0).duellists).toHaveLength(1);
    expect(choicesFor(chaos, alone, 0).mayRetire).toEqual([]);
    const knights = unitNamed(chaos, "Chaos Knight");
    const unit = startingChoice(chaos, knights, ownGame({}));
    expect(choicesFor(chaos, unit, 0).mayRetire).toHaveLength(1);
  });
});

describe("what's left out is always listed", () => {
  const now = /** @type {any} */ ({ charged: 3, wasCharged: false, enemy: {} });
  const leftOut = (/** @type {string} */ name) =>
    effectsOf(namedRules([name], null), now, []).notCounted.length > 0;

  it("a rule the app doesn't know", () => {
    expect(leftOut("Rule From Nowhere")).toBe(true);
  });

  it.each(["Warp-spawned", "Fear of Elves", "Cursed by the Gods"])(
    "%s",
    (name) => expect(leftOut(name)).toBe(true),
  );

  it("the Marks do what the rule they grant does", () => {
    const fight = (/** @type {string} */ id) =>
      CORE_RULES.find((r) => r.id === id)?.fight;
    expect(fight("mark of khorne")).toEqual(fight("frenzy"));
    expect(fight("mark of tzeentch")).toEqual(fight("flaming attacks"));
  });

  it("no rule or item grants another in its text alone", () => {
    const GRANTS =
      /\b(?:gains?|grants|has|causes)\b[^.;:]*\b(?:Fear|Terror|Stubborn|Unbreakable|Frenzy|Hatred|Furious Charge|Immune to Psychology|Magical Attacks|Poisoned Attacks|Killing Blow|Ethereal)\b|passes any Fear/;
    // switched on earlier in the turn, or no more than who may join whom
    const elsewhere = (/** @type {any} */ x) =>
      (x.phases ?? []).some((/** @type {any} */ p) =>
        /command|strategy|conjuration|shoot|deployment|declare|start-of-turn/.test(
          p.subPhaseId ?? p,
        ),
      );
    const silent = [
      ...CORE_RULES.map((r) => ({
        ...r,
        name: r.displayName,
        text: r.description,
      })),
      ...MAGIC_ITEMS.map((i) => ({ ...i, text: i.effect })),
    ].filter(
      (/** @type {any} */ x) =>
        GRANTS.test(x.text ?? "") &&
        !x.fight &&
        !x.combatCard &&
        !x.grantsRules &&
        !x.gainsRules &&
        x.type !== "weapon" &&
        !elsewhere(x) &&
        !(x.phases ?? []).some((/** @type {any} */ p) =>
          /combat|choose-fight/.test(p.subPhaseId ?? p),
        ),
    );
    expect(silent.map((x) => x.name)).toEqual([]);
  });
});

it("an infantry charge into an equal block is no longer a sure thing", () => {
  const marauders = unitNamed(chaos, "Chaos Marauder");
  const choice = startingChoice(chaos, marauders, ownGame({}));
  const { odds } = matchup([chaos, chaos], [choice, choice], {
    charger: 0,
    inches: 1,
  });
  // the enemy's second rank strikes too
  expect(odds.wounds[1]).toBeGreaterThan(odds.wounds[0]);
});
