/**
 * Reading a list's unit, its defences: armour save (its own or its mount's),
 * and Stomp and Impact Hits
 */

import { computePoisonedAttacks } from "../weapons.js";
import {
  computeStomp,
  computeImpactHits,
  mountKind,
  findMount,
} from "../mounts.js";
import {
  computeArmourSave,
  computeWard,
  computeRegen,
  computeMR,
  armourBaseOf,
  clampSave,
} from "../defences.js";
import { withValue } from "./rules.js";

/**
 * Whether a ridden monster's natural save is the rider's save, making the
 * rider's mundane armour wasted points (an import warning). Only when the
 * rider's own armour would be no better, to avoid false positives (heavy
 * armour and a shield, 4+, on a 4+ mount)
 * @param {string | null} armourSave
 * @param {any} mount
 * @param {string[]} armour
 * @param {string[]} equipment
 */
function armourSaveIsMounts(armourSave, mount, armour, equipment) {
  // no save of its own (null or absent): the rider's save is their own
  if (mount?.as == null || !armourSave) return false;
  const mountSave = clampSave(mount.as);
  if (
    parseInt(armourSave) !== mountSave ||
    !(
      armour.length > 0 ||
      equipment.some((e) => e.toLowerCase().includes("armour"))
    )
  )
    return false;
  const riderBase = armourBaseOf(
    armour.map((s) => s.toLowerCase()),
    { gromril: false },
  );
  if (riderBase == null) return true;
  const hasShield = [...equipment, ...armour].some((e) =>
    e.toLowerCase().includes("shield"),
  );
  // equal counts: the mundane armour is wasted
  return riderBase - (hasShield ? 1 : 0) >= mountSave;
}

/**
 * The unit's armour save. A monster in its own profile (a Dragon Mage's Sun
 * Dragon) is ridden like a mount: its armour counts if it's better. When
 * the list names armour the app doesn't know (Thorgrim's Armour of
 * Skaldour), the save the unit's data gives; never when it names none
 * @param {object} kit
 * @param {string[]} kit.equipment
 * @param {string[]} kit.armour
 * @param {import("../../types").ResolvedMagicItem[]} kit.magicItems
 * @param {any} kit.mount
 * @param {import("../../types").ResolvedRule[]} kit.specialRules
 * @param {import("../../data/types").UnitProfile[]} kit.stats
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function armourSaveOf(
  { equipment, armour, magicItems, mount, specialRules, stats },
  ruleset,
) {
  const profileMonster = mount
    ? null
    : stats
        .slice(1)
        .map((l) => findMount(l.Name, ruleset))
        .find((m) => m && ["monster", "howdah"].includes(mountKind(m) ?? ""));
  const save = (/** @type {boolean} */ bare) =>
    computeArmourSave(
      { equipment, armour, magicItems, bare },
      mount ?? profileMonster ?? null,
      specialRules,
      stats,
    );
  // armour the app doesn't know: the unit's data's save, before a save
  // from a shield alone
  return (
    save(false) ??
    (armour.length > 0 && stats[0]?.as ? `${stats[0].as}+` : null) ??
    save(true)
  );
}

/**
 * The unit's Stomp Attacks and Impact Hits. stats[0].Stomps and
 * stats[0]["Impact-Hits"] are authoritative for supplement overrides (e.g.
 * war-hydra-renegade has D3+1 stomps vs legacy D3 in the OWB fixture
 * text). The rule's name says the same value (its sheet's title: "Stomp
 * Attacks (D3)", not the list's own text when the profile overrides it)
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {any} mount
 * @param {import("../../types").ResolvedRule[]} specialRules
 * @param {import("../../types").ResolvedMagicItem[]} magicItems
 */
function trampleOf(stats, mount, specialRules, magicItems) {
  const stomp = stats?.[0]?.Stomps ?? computeStomp(mount, specialRules);
  const impactHits =
    stats?.[0]?.["Impact-Hits"] ??
    computeImpactHits(mount, specialRules) ??
    magicItems.find((item) => item.impactHits)?.impactHits ??
    null;
  withValue(specialRules, "Stomp Attacks", stomp);
  withValue(specialRules, "Impact Hits", impactHits);
  return { stomp, impactHits };
}

/**
 * Its armour save when some models carry armour the rest don't (a Motley
 * Crew's 4 shields of 20): the majority's, and the other saves with how
 * many models have each
 * @param {Parameters<typeof armourSaveOf>[0]} kit
 * @param {{ counted?: import("../../types").CountedOption[], strength: number }} unit
 * @param {import("../resolve.js").Ruleset} ruleset
 * @returns {{ armourSave: string | null, otherSaves: { models: number, save: string | null }[] }}
 */
function majorityArmourOf(kit, { counted = [], strength }, ruleset) {
  const base = armourSaveOf(kit, ruleset);
  const groups = counted
    .map((c) => ({
      models: c.count,
      save: armourSaveOf({ ...kit, armour: [...kit.armour, c.name] }, ruleset),
    }))
    .filter((g) => g.save !== base && g.models > 0);
  const most = groups.find((g) => g.models > strength / 2);
  if (!most) return { armourSave: base, otherSaves: groups };
  return {
    armourSave: most.save,
    // none left without it: every model has its save
    otherSaves: [
      { models: strength - most.models, save: base },
      ...groups.filter((g) => g !== most),
    ].filter((g) => g.models > 0),
  };
}

/**
 * A unit's saves, its Poisoned Attacks and its Stomp and Impact Hits
 * @param {Parameters<typeof armourSaveOf>[0] & { counts: { kitCounts: { counted?: import("../../types").CountedOption[], strength: number } } }} kit
 *   - with its counts (countedModelsOf): the kit some of its models carry
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function defencesOf({ counts, ...kit }, ruleset) {
  const { equipment, armour, magicItems, mount, specialRules, stats } = kit;
  const { armourSave, otherSaves } = majorityArmourOf(
    kit,
    counts.kitCounts,
    ruleset,
  );
  return {
    armourSave,
    ...(otherSaves.length ? { otherSaves } : {}),
    armourSaveFromMount: armourSaveIsMounts(
      armourSave,
      mount,
      armour,
      equipment,
    ),
    ward: computeWard(magicItems, specialRules),
    regen: computeRegen(magicItems, specialRules),
    magicResistance: computeMR(magicItems, specialRules, mount),
    poisonedAttacks: computePoisonedAttacks(specialRules, ruleset),
    ...trampleOf(stats, mount, specialRules, magicItems),
  };
}
