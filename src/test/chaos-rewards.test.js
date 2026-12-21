/**
 * Chaos Rewards (narrative play): each Champion or Chieftain of Ruin rolls
 * 3 times, plus once per reward bought, and the rewards taken apply to the
 * character for the game
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import {
  chaosRewardsOf,
  applyChaosRewards,
} from "../core/rules/chaos-rewards.js";
import { defined } from "./typed.js";
import list from "./fixtures/heralds-of-darkness.owb.json";

/** The list, its Champion of Ruin with `bought` rolls bought */
export const heralds = (bought = 0) => {
  const json = /** @type {any} */ (structuredClone(list));
  const raw = json.characters.find((/** @type {any} */ u) =>
    u.id.startsWith("champion-of-ruin"),
  );
  if (bought)
    raw.options.find(
      (/** @type {any} */ o) => o.name_en === "Chaos Rewards",
    ).stackableCount = bought;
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

  it("a rule gained twice gives -1 Ld instead: Hatred once, Ld7", () => {
    const u = rewarded([{ roll: 8 }, { roll: 8 }]);
    expect(
      ruleNames(u).filter((n) => n === "Hatred (all enemies)"),
    ).toHaveLength(1);
    expect(stat(u, "Ld")).toBe("7");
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

  it("Deadly Precision (D3 2) improves melee weapons' AP, not shooting ones", () => {
    const u = rewarded([{ roll: 4, d3: 2 }]);
    expect(u.weapons.map((w) => w.ap)).toEqual(["-2"]);
  });

  it("a stored unit that isn't in the army is ignored", () => {
    const { army } = heralds();
    expect(() =>
      applyChaosRewards(army, { "gone.x": [{ roll: 6 }] }),
    ).not.toThrow();
  });
});
