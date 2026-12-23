/**
 * Chaos Rewards (narrative play): each Champion or Chieftain of Ruin rolls
 * 3 times, plus once per reward bought, and the rewards taken apply to the
 * character for the game
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { chaosRewardsOf, applyChaosRewards } from "../parsers/chaos-rewards.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { collectWeaponRows } from "../combat/rules/weapon-rows.js";
import { findMagicItem } from "../data/magic-items.js";
import { chargeFlags } from "../movement/rules/charge.js";
import { currentGame } from "../state.js";
import { defined } from "./typed.js";
import list from "./fixtures/heralds-of-darkness.owb.json";

/** The list, its Champion of Ruin with `bought` rolls bought, on `mount` */
export const heralds = (bought = 0, mount = "") => {
  const json = /** @type {any} */ (structuredClone(list));
  const raw = json.characters.find((/** @type {any} */ u) =>
    u.id.startsWith("champion-of-ruin"),
  );
  if (bought)
    raw.options.find(
      (/** @type {any} */ o) => o.name_en === "Chaos Rewards",
    ).stackableCount = bought;
  if (mount) for (const m of raw.mounts) m.active = m.name_en.startsWith(mount);
  const army = parseArmyList(json);
  return { army, champion: defined(army.units.find((u) => u.id === raw.id)) };
};

describe("who rolls for Chaos Rewards, and how many times", () => {
  it("a Champion of Ruin rolls 3 times without bought rolls", () => {
    expect(chaosRewardsOf(heralds().champion)?.rolls).toBe(3);
  });

  it("and once more per reward bought", () => {
    expect(chaosRewardsOf(heralds(2).champion)?.rolls).toBe(5);
  });

  it("other units don't roll", () => {
    const { army } = heralds();
    const knights = defined(
      army.units.find((u) => u.id.startsWith("chaos-knights")),
    );
    expect(chaosRewardsOf(knights)).toBeNull();
  });
});

describe("rewards taken apply to the character for the game", () => {
  /** @param {{ roll: number, d3?: number }[]} taken */
  const rewarded = (taken) => {
    const { army, champion } = heralds(2);
    applyChaosRewards(army, { [champion.id]: taken });
    return champion;
  };
  const stat = (/** @type {any} */ u, /** @type {string} */ k) => u.stats[0][k];
  const ruleNames = (/** @type {any} */ u) =>
    u.specialRules.map((/** @type {any} */ r) => r.displayName);

  it("Dark Executioner and Champion of the Gods (D3 2): WS7, A5, Ld9", () => {
    const u = rewarded([{ roll: 6 }, { roll: 12, d3: 2 }]);
    expect([stat(u, "WS"), stat(u, "A"), stat(u, "Ld")]).toEqual([
      "7",
      "5",
      "9",
    ]);
  });

  it("Stupidity gained twice gives -1 Ld instead, to a minimum of 2", () => {
    const u = rewarded([{ roll: 2 }, { roll: 2 }]);
    expect(ruleNames(u).filter((n) => n === "Stupidity")).toHaveLength(1);
    expect(stat(u, "Ld")).toBe("7");
    expect(stat(rewarded(Array(9).fill({ roll: 2 })), "Ld")).toBe("2");
  });

  it("Impetuous gained twice: -1 Ld for its test alone, named on its label", () => {
    const label = (/** @type {any} */ u) =>
      chargeFlags(u, []).find((f) => f.source === "Impetuous")?.tag;
    expect(label(rewarded([{ roll: 3 }]))).toBe("Impetuous");
    const u = rewarded([{ roll: 3 }, { roll: 3 }]);
    expect(stat(u, "Ld")).toBe("8");
    expect(label(u)).toBe("Impetuous (-1 Ld)");
  });

  it("Regeneration gained again improves by 1 each time", () => {
    const regen = (/** @type {number} */ n) => {
      const u = rewarded(Array(n).fill({ roll: 11 }));
      expect(stat(u, "Ld")).toBe("8");
      return u.regen;
    };
    expect([1, 2, 3].map(regen)).toEqual(["5+", "4+", "3+"]);
  });

  it("Toughness goes no higher than 7", () => {
    const u = rewarded([9, 9, 9, 9].map((roll) => ({ roll })));
    expect(stat(u, "T")).toBe("7");
  });

  it("Attacks go no higher than 7", () => {
    const u = rewarded([
      { roll: 12, d3: 3 },
      { roll: 12, d3: 3 },
    ]);
    expect(stat(u, "A")).toBe("7");
  });

  it("a stored unit that isn't in the army is ignored", () => {
    const { army } = heralds();
    expect(() =>
      applyChaosRewards(army, { "gone.x": [{ roll: 6 }] }),
    ).not.toThrow();
  });
});

describe("the combat card shows the rewards taken", () => {
  /**
   * @param {{ roll: number, d3?: number }[]} taken
   * @param {(u: import("../types").Unit) => void} [change]
   */
  const cardWith = (taken, change = () => {}) => {
    const { army, champion } = heralds(2);
    change(champion);
    applyChaosRewards(army, { [champion.id]: taken });
    const card = defined(
      buildCombatEntries(army, currentGame()).find(
        (c) => c.unitId === champion.id,
      ),
    );
    const rider = defined(card.fighters.find((f) => f.role === "rider"));
    return { card, rider, champion };
  };

  it.each([
    [6, "ws", "7"],
    [7, "i", "6"],
    [10, "s", "5"],
    [12, "a", "5"],
  ])("roll %i: its %s is %s", (roll, stat, value) => {
    const { rider } = cardWith([{ roll, d3: 2 }]);
    expect(/** @type {any} */ (rider)[stat]).toBe(value);
  });

  it("rolls 5 and 9: W4 and T5", () => {
    const { card } = cardWith([{ roll: 5 }, { roll: 9 }]);
    expect([card.w, card.t]).toEqual(["4", "5"]);
  });

  it("roll 11: Regeneration (5+)", () => {
    expect(cardWith([]).card.regen).toBeNull();
    expect(cardWith([{ roll: 11 }]).card.regen).toBe("5+");
  });

  it("roll 4, Deadly Precision (D3 2): its Ensorcelled Weapon's AP -1 is -3", () => {
    const { card, rider } = cardWith([{ roll: 4, d3: 2 }]);
    expect(rider.weapons.map((w) => [w.name, w.ap])).toEqual([
      ["Ensorcelled Weapon", "-3"],
    ]);
    expect(collectWeaponRows(card).map((r) => r.ap)).toEqual(["-3"]);
  });

  it("roll 4 leaves its mount's weapons as they are", () => {
    /** @param {{ roll: number, d3?: number }[]} taken */
    const mounted = (taken) => {
      const { army, champion } = heralds(0, "Chaos Dragon");
      applyChaosRewards(army, { [champion.id]: taken });
      const card = defined(
        buildCombatEntries(army, currentGame()).find(
          (c) => c.unitId === champion.id,
        ),
      );
      const aps = (/** @type {string} */ role) =>
        card.fighters
          .filter((f) => f.role === role)
          .flatMap((f) => f.weapons.map((w) => w.ap));
      return { rider: aps("rider"), mount: aps("mount") };
    };
    const before = mounted([]);
    const after = mounted([{ roll: 4, d3: 2 }]);
    expect(before.mount.length).toBeGreaterThan(0);
    expect(after.mount).toEqual(before.mount);
    expect(after.rider).not.toEqual(before.rider);
  });

  it("roll 4 improves a magic weapon's AP too", () => {
    const sword = /** @type {any} */ (defined(findMagicItem("Ogre Blade")));
    const arm = (/** @type {any} */ u) => u.magicItems.push(sword);
    const ap = (/** @type {any[]} */ taken) =>
      parseInt(cardWith(taken, arm).rider.weapons[0].ap) || 0;
    expect(ap([{ roll: 4, d3: 2 }])).toBe((parseInt(sword.ap) || 0) - 2);
  });
});

describe("a Champion of Ruin's Ensorcelled Weapons", () => {
  it("on a Chaos Chariot: his and the crew's, not the Chaos Steeds'", () => {
    const { champion } = heralds(0, "Chaos Chariot");
    expect(
      champion.fighters?.map((f) => [f.role, f.weapons.map((w) => w.name)]),
    ).toEqual([
      ["rider", ["Ensorcelled Weapon"]],
      ["crew", ["Ensorcelled Weapon", "Halberd"]],
      ["crew", ["Hand Weapon"]],
    ]);
  });
});
