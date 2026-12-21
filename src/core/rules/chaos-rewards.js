/**
 * Chaos Rewards (narrative play): who rolls on the table, how many times,
 * and the rewards taken applied to them for the game
 */
import { applyApMod } from "../../combat/rules/weapon-rows.js";
import { resolveSpecialRules, CORE_RULESET } from "../../parsers/resolve.js";

/**
 * The unit's Chaos Rewards rule and how many times it rolls: the rule's
 * rolls and those its list bought; null if it doesn't roll
 * @param {import("../../types").Unit} unit
 */
export function chaosRewardsOf(unit) {
  const rule = unit.specialRules.find((r) => r.rewards);
  if (!rule?.rewards) return null;
  return { rule, rolls: rule.rewards.rolls + (rule.count ?? 0) };
}

/** @typedef {{ roll: number, d3?: number }} TakenReward */

/**
 * The table row a roll gave, with its reward
 * @param {import("../../types").ResolvedRule} rule
 * @param {number} roll
 */
export function rewardRow(rule, roll) {
  const phase = rule.phases?.find((p) => typeof p === "object" && p.table);
  const rows = typeof phase === "object" ? (phase.table?.rows ?? []) : [];
  return rows.find((r) => r.roll === `${roll}`);
}

/**
 * The army with the Chaos Rewards taken this game applied to their
 * characters, in place: characteristics (with their caps), rules gained
 * (one it already has: -1 Ld), and a D3 to Attacks or to its melee
 * weapons' AP
 * @param {import("../../types").Army} army
 * @param {Record<string, TakenReward[]>} taken - by unit id
 */
export function applyChaosRewards(army, taken) {
  for (const unit of army.units) {
    const rewards = chaosRewardsOf(unit);
    if (!rewards || !taken[unit.id]?.length) continue;
    // a copy: the profile line may be the units data itself
    const profile = { ...unit.stats[0] };
    unit.stats = [profile, ...unit.stats.slice(1)];
    const line = /** @type {Record<string, any>} */ (profile);
    /** @param {string} k @param {number} by @param {number} [max] */
    const add = (k, by, max = 10) => {
      const n = parseInt(line[k], 10);
      if (!Number.isNaN(n)) line[k] = `${Math.max(0, Math.min(max, n + by))}`;
    };
    for (const t of taken[unit.id]) {
      const reward = rewardRow(rewards.rule, t.roll)?.reward;
      if (!reward) continue;
      const max = /** @type {Record<string, number>} */ (reward.max ?? {});
      for (const [k, by] of Object.entries(reward.statMods ?? {}))
        add(k, by ?? 0, max[k]);
      if (reward.d3 === "A") add("A", t.d3 ?? 0, max.A);
      if (reward.d3 === "AP")
        unit.weapons = unit.weapons.map((w) => ({
          ...w,
          ap: applyApMod(w.ap, -(t.d3 ?? 0)),
        }));
      for (const name of reward.rules ?? []) {
        const has = unit.specialRules.some(
          (r) => r.displayName?.toLowerCase() === name.toLowerCase(),
        );
        if (has) add("Ld", -1);
        else unit.specialRules.push(...resolveSpecialRules(name, CORE_RULESET));
      }
    }
  }
  return army;
}
