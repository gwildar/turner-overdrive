/**
 * What a unit carries into combat, worked out when the army is read: its
 * combat rules and its items, as its card shows them
 */
import { itemTypeEntry } from "../data/item-types.js";
import { isMachineWeaponRule, normaliseRuleName } from "../utils/rules.js";
import { isBigMount } from "./mounts.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { findRule } from "../data/special-rules.js";
import { withoutArmyTag, withoutBrackets } from "../utils/kit.js";

/**
 * The items its card has a button to use: single-use armour and talismans,
 * and those used in combat. Not a banner or weapon: each has its own line
 * @param {import("../types").Unit} unit
 */
function detectSingleUseItems(unit) {
  return (unit.magicItems || []).filter((item) => {
    const type = itemTypeEntry(item.type);
    if (!item.singleUse && !item.oncePerGame) return false;
    if (type?.singleUseOnCard) return true;
    return (
      !["banner", "standard", "weapon"].includes(item.type) &&
      !type?.withSpells &&
      !item.boundSpell &&
      item.phases?.includes("combat") &&
      (item.subPhases?.includes("choose-fight") ?? true)
    );
  });
}

/** @param {import("../types").Unit} unit */
function buildItemNames(unit) {
  const names = (unit.magicItems || []).map((item) => item.name);
  for (const rule of unit.specialRules || []) {
    const lower = rule.displayName?.toLowerCase();
    if (
      lower &&
      findRule(rule.id ?? rule.displayName ?? "", unit.rulesVersion)
        ?.combatVow &&
      !names.some((n) => n.toLowerCase() === lower)
    ) {
      names.push(rule.displayName);
    }
  }
  return names;
}

/**
 * An item's name with how many the unit took, when more than one: "Favour
 * of the Gods (x2)", two uses
 * @param {import("../types").Unit} u
 */
const withCount = (u) => (/** @type {string} */ name) => {
  const count = (u.magicItems || []).find((i) => i.name === name)?.count ?? 1;
  return count > 1 ? `${name} (x${count})` : name;
};

/** @param {import("../types").Unit} u */
function buildFilteredItems(u) {
  const suItems = detectSingleUseItems(u);
  const suNames = new Set(suItems.map((i) => i.name.toLowerCase()));
  /** @type {string[]} */
  const bannerNames = [];
  /** @type {Record<string, string>} */
  const bannerLabels = {};
  const itemNames = buildItemNames(u).filter((n) => {
    if (suNames.has(n.toLowerCase())) return false;
    const item = (u.magicItems || []).find((i) => i.name === n);
    if (!item) return true; // vow entries — always show
    if (item.type === "banner" || item.type === "standard") {
      bannerNames.push(n);
      if (item.label) bannerLabels[n] = item.label;
      return false;
    }
    if (
      item.mr &&
      !item.ward &&
      !item.regen &&
      !item.armourBase &&
      !item.armourMod
    )
      return false;
    if (
      item.type === "weapon" &&
      item.phases &&
      !item.phases.includes("combat")
    )
      return false;
    // arcane items and bound-spell items are listed with the spells (or,
    // like the Lore Familiar, only matter when choosing spells)
    if (itemTypeEntry(item.type)?.withSpells || item.boundSpell) return false;
    return true;
  });
  return {
    itemNames: itemNames.map(withCount(u)),
    bannerNames,
    bannerLabels,
    singleUseItems: suItems,
  };
}

/**
 * A unit's rule as the data has it: its own, or looked up by name when it
 * resolved without one ("Strike First (Orion)", "Chaos Armour (5+)")
 * @param {import("../types").ResolvedRule} rule
 * @param {string | null | undefined} version - the unit's rulesVersion
 */
const ruleData = (rule, version) =>
  rule.id
    ? rule
    : (findRule(normaliseRuleName(rule.displayName ?? ""), version) ?? rule);

/**
 * Whether a rule acts in combat: one of its steps is Choose & Fight
 * @param {{ phases?: (string | { subPhaseId: string })[] }} rule
 */
const actsInCombat = (rule) =>
  (rule.phases ?? []).some(
    (p) => (typeof p === "string" ? p : p.subPhaseId) === "choose-fight",
  );

/**
 * @param {import("../types").Unit} unit
 * @returns {string[]}
 */
function extractCombatRules(unit) {
  const hasMount = !!unit.mount;
  const isCavalryMount = hasMount && !isBigMount(unit.mount);
  // Regular cavalry units store their type in stats.troopType with no explicit mount object
  const hasCavalryTroopType = (unit.stats?.[0]?.troopType ?? []).some((t) =>
    Boolean(troopTypeEntry(t)?.separateRider),
  );
  const isRiderContext = isCavalryMount || hasCavalryTroopType;
  const hasDetachments = (unit.detachments?.length ?? 0) > 0;
  const results = [];
  for (const rule of unit.specialRules || []) {
    // a war machine's crew fight with their own weapons, not the cannon's
    if (isMachineWeaponRule(unit, rule.displayName || "")) continue;
    const lower = withoutArmyTag(
      withoutBrackets(rule.displayName || ""),
    ).toLowerCase();
    const data = ruleData(rule, unit.rulesVersion);
    // a rule changing its attacks is on the card however it's timed
    if (data.combatCard) {
      results.push(withoutArmyTag(rule.displayName));
      continue;
    }
    if (!actsInCombat(data)) continue;
    // the rider's or handler's alone, not its mount's or beasts'
    let label = "";
    if (data.riderOnly) {
      // Elven Reflexes is also the rider's on cavalry with no mount object
      const ridden = lower === "elven reflexes" ? isRiderContext : hasMount;
      if (ridden) label = " (rider)";
      else if (hasDetachments) label = " (handler)";
    }
    // a rule in the index comes to the card as one of the step's chips,
    // in the turns its data gives: here only those that can't, a rule
    // resolved without an id ("Strike First (Orion)") or one labelled
    if (rule.id && !label) continue;
    results.push(withoutArmyTag(rule.displayName) + label);
  }
  // Charge rules the mount brings (e.g. a Bretonnian Warhorse's Counter Charge
  // and First Charge). Strike First is labelled because it only affects the mount.
  const mountRules = unit.mount?.rules ?? [];
  for (const name of mountRules) {
    if (
      findRule(normaliseRuleName(name), unit.rulesVersion)?.mountChargeRule &&
      !results.some((r) => r.toLowerCase().includes(name.toLowerCase()))
    ) {
      results.push(name);
    }
  }
  if (mountRules.includes("Strike First")) {
    results.push("Strike First (mount)");
  }
  // every war machine: its crew flee and leave it if it Breaks
  if (unit.stats?.[0]?.troopType?.includes("WM"))
    results.push("We're Not Paid to Fight");
  return results;
}

/**
 * What a unit carries into combat, shown on its card: its combat rules
 * (labelled rider, handler or mount where they're only theirs), its items
 * (banners and single-use items apart, those shown elsewhere left out)
 * @param {import("../types").Unit} unit
 * @returns {import("../types").CombatKit}
 */
export function combatKitOf(unit) {
  return { combatRules: extractCombatRules(unit), ...buildFilteredItems(unit) };
}
