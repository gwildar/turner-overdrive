/**
 * Chaos Rewards (narrative play): who rolls on the table, how many times,
 * and the rewards taken applied to them for the game
 */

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
