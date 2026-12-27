/**
 * Reading a list's unit, its defences: armour save (its own or its mount's),
 * and Stomp and Impact Hits
 */

import { computePoisonedAttacks } from "../weapons.js";
import { computeStomp, impactHitsOf, mountKind, findMount } from "../mounts.js";
import {
  computeArmourSave,
  armourBaseOf,
  clampSave,
  improvesArmour,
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
 * The unit's Stomp Attacks, and its rules' names with its Stomp's and
 * Impact Hits' values. stats[0].Stomps and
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
  const impactHits = impactHitsOf({ stats, mount, specialRules, magicItems });
  withValue(specialRules, "Stomp Attacks", stomp);
  withValue(specialRules, "Impact Hits", impactHits);
  return { stomp };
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
  return majorityOf(base, groups, strength);
}

/**
 * Its armour save when it's models of profiles the list counts, each with
 * kit of its own (a Warherd's 11 Gors with additional hand weapons, 10
 * Ungors with shields): each profile's save from its own kit, the
 * majority's for the unit. Null when it isn't
 * @param {Parameters<typeof armourSaveOf>[0]} kit
 * @param {{ byModel?: Record<string, string[]> }} counts
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function profileArmourOf(kit, { byModel = {} }, ruleset) {
  const lines = kit.stats.filter((l) => l.count && byModel[l.Name]);
  if (lines.length < 2) return null;
  // its own kit, not the profile's kit every model would have
  const bare = kit.stats.map((l) => ({ ...l, equipment: [] }));
  const groups = lines.map((l) => ({
    models: /** @type {number} */ (l.count),
    save: armourSaveOf(
      {
        ...kit,
        stats: bare,
        equipment: [...kit.equipment, ...byModel[l.Name]],
      },
      ruleset,
    ),
  }));
  // the most models' (on a tie, the first profile's); the others beside it
  const [first] = [...groups].sort((a, b) => b.models - a.models);
  return {
    armourSave: first.save,
    otherSaves: groups.filter((g) => g !== first && g.save !== first.save),
  };
}

/**
 * The majority's save, and the others with how many models have each
 * @param {string | null} base - the save of the models not in a group
 * @param {{ models: number, save: string | null }[]} groups
 * @param {number} strength - the unit's models
 * @returns {{ armourSave: string | null, otherSaves: { models: number, save: string | null }[] }}
 */
function majorityOf(base, groups, strength) {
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
 * Armour that can't be improved (the Armour of Dust), and what the unit
 * paid for that would have improved it: a shield, barding, a magic shield
 * @param {string[]} paid - mundane armour it paid for
 * @param {import("../../types").ResolvedMagicItem[]} magicItems
 */
function wastedArmourOf(paid, magicItems) {
  const fixed = magicItems.find((item) => item.armourFixed);
  if (!fixed) return null;
  const kit = [
    ...paid,
    ...magicItems.filter(improvesArmour).map((i) => i.name),
  ];
  return kit.length ? { by: fixed.name, kit } : null;
}

/**
 * What a unit's list and kit alone decide: its armour save, its Poisoned
 * Attacks and its Stomp (the rest: derive.js)
 * @param {Parameters<typeof armourSaveOf>[0] & { list: { paidArmour?: string[] }, counts: { byModel?: Record<string, string[]>, kitCounts: { counted?: import("../../types").CountedOption[], strength: number } } }} kit
 *   - with its counts (countedModelsOf): the kit some of its models carry
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function defencesOf({ counts, list, ...kit }, ruleset) {
  const { equipment, armour, magicItems, mount, specialRules, stats } = kit;
  const paid = list.paidArmour ?? [];
  const wasted = wastedArmourOf(paid, magicItems);
  const { armourSave, otherSaves } =
    profileArmourOf(kit, counts, ruleset) ??
    majorityArmourOf(kit, counts.kitCounts, ruleset);
  return {
    armourSave,
    ...(otherSaves.length ? { otherSaves } : {}),
    ...(wasted ? { wastedArmour: wasted } : {}),
    // (its default armour cost nothing, so it isn't wasted points)
    armourSaveFromMount:
      !wasted &&
      paid.some((name) => !/barding/i.test(name)) &&
      armourSaveIsMounts(armourSave, mount, armour, equipment),
    poisonedAttacks: computePoisonedAttacks(specialRules, ruleset),
    ...trampleOf(stats, mount, specialRules, magicItems),
  };
}
