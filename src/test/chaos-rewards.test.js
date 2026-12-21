/**
 * Chaos Rewards (narrative play): each Champion or Chieftain of Ruin rolls
 * 3 times, plus once per reward bought, and the rewards taken apply to the
 * character for the game
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { chaosRewardsOf } from "../core/rules/chaos-rewards.js";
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
