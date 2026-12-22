/**
 * Reading a list's unit, its shooting weapons: the list's kit and its
 * profile's
 */

import { hasWeaponRule } from "../../utils/rules.js";
import { getWeapon } from "../../data/weapons.js";
import {
  resolveShootingWeapons,
  resolveMagicShootingWeapons,
} from "../weapons.js";
import { withoutBrackets } from "../../utils/kit.js";
import { isWarMachine } from "../../utils/unit-profile.js";
import { resolveStats } from "../resolve.js";

/**
 * The unit's shooting weapons: its kit's, rules' (breath weapons), magic
 * missile weapons', and its mount's crew's (a Scourgerunner's harpoon,
 * shot with the crew's BS)
 * @param {{ equipment: string[], rulesText: string, isWarMachine: boolean, unitName: string, magicItems: any[], mount: any, ruleset: import("../resolve.js").Ruleset }} kit
 */
function shootingWeaponsOf({
  equipment,
  rulesText,
  isWarMachine,
  unitName,
  magicItems,
  mount,
  ruleset,
}) {
  // A war machine's list entry may name only the machine ("Bolt Thrower"),
  // so its name stands in for equipment — but only then: other units'
  // names aren't weapons ("Pistoliers" don't carry a lone Pistol)
  // Rules can grant shooting attacks (breath weapons), but their bracketed
  // qualifiers name units: "Poisoned Attacks (Doomfire Warlocks and Master
  // only)" doesn't arm anyone with Doomfire
  // A rule arms the unit only when the rule is the weapon ("Fiery
  // Breath"): a rule that merely mentions one ("Mercenary Handgun Drill")
  // doesn't
  const rulesForWeapons = withoutBrackets(rulesText)
    .split(",")
    .map((r) => r.trim())
    .filter((r) => r && getWeapon(ruleset.rangedWeapons, r.toLowerCase()));
  const kitShooting = resolveShootingWeapons(
    [...equipment, ...rulesForWeapons],
    ruleset,
  );
  const weapons =
    kitShooting.length > 0 || !isWarMachine
      ? kitShooting
      : resolveShootingWeapons([unitName], ruleset);
  // Magic bows and other magic missile weapons (e.g. Hunter's Scorn)
  for (const w of resolveMagicShootingWeapons(magicItems, ruleset))
    if (!weapons.some((sw) => sw.name === w.name)) weapons.push(w);
  for (const crew of mount?.crew ?? [])
    for (const sw of resolveShootingWeapons(crew.equipment || [], ruleset)) {
      if (weapons.some((w) => w.name === sw.name)) continue;
      sw.crewBS = crew.bs && crew.bs !== "-" ? crew.bs : null;
      sw.crewName = crew.name;
      weapons.push(sw);
    }
  // a mount's rule that is a shooting attack (a Mortis Engine's Wailing
  // Dirge); not its breath weapon, which comes from mount.breath
  const mountRules = (mount?.rules ?? [])
    .map((/** @type {string} */ r) => withoutBrackets(r))
    .filter(
      (/** @type {string} */ r) =>
        r.toLowerCase() !== mount.breath?.toLowerCase() &&
        getWeapon(ruleset.rangedWeapons, r.toLowerCase()),
    );
  for (const sw of resolveShootingWeapons(mountRules, ruleset)) {
    if (weapons.some((w) => w.name === sw.name)) continue;
    if (hasWeaponRule(sw, "breath weapon")) continue;
    sw.crewName = mount.name;
    weapons.push(sw);
  }
  return weapons;
}

/**
 * A list that names no ranged weapon: the ranged weapons of the unit's own
 * profile, for shooting only (the Waystalker's built-in Asrai longbow). A
 * unit of more than one profile: only their breath weapons (a Dragon
 * Mage's dragon's Dragon Fire); its other ranged weapons are the list's to
 * choose
 * @param {string[]} listedKit
 * @param {import("../../data/types").UnitProfile[]} stats
 * @param {import("../resolve.js").Ruleset} ruleset
 * @returns {string[]}
 */
function profileShootingKit(listedKit, stats, ruleset) {
  if (resolveShootingWeapons(listedKit, ruleset).length > 0) return [];
  const shoots = (/** @type {string} */ e) =>
    resolveShootingWeapons([e], ruleset);
  const kit = stats.flatMap((p) => p.equipment ?? []);
  const own =
    stats.length === 1
      ? kit.filter((e) => shoots(e).length > 0)
      : kit.filter((e) =>
          shoots(e).some((w) => hasWeaponRule(w, "breath weapon")),
        );
  return [...new Set(own.map((e) => e.toLowerCase()))];
}

/**
 * Its shooting weapons: the list's kit (each model's too), and those its
 * profile gives it
 * @param {import("../../types").ListUnit} u
 * @param {object} read - what's been read of it so far
 * @param {string[]} read.equipment
 * @param {Record<string, string[]>} read.byModel - kit the list gives one model
 * @param {import("../../data/types").UnitProfile[]} read.stats
 * @param {string} read.rulesText
 * @param {any[]} read.magicItems
 * @param {import("../../types").Mount | null} read.mount
 * @param {import("../resolve.js").Ruleset} ruleset
 */
export function unitShootingOf(u, read, ruleset) {
  const listedKit = [...read.equipment, ...Object.values(read.byModel).flat()];
  const own = withProfileCounts(
    shootingWeaponsOf({
      equipment: [
        ...listedKit,
        ...profileShootingKit(listedKit, read.stats, ruleset),
      ],
      rulesText: read.rulesText,
      isWarMachine: isWarMachine({ stats: read.stats }),
      unitName: u.name || "",
      magicItems: read.magicItems,
      mount: read.mount,
      ruleset,
    }),
    read,
    ruleset,
  );
  return [...own, ...detachmentShootingOf(u.detachments ?? [], ruleset)];
}

/**
 * Its detachments' shooting weapons (a Weapon Team's Ratling Gun): on the
 * host's card, named for the detachment and shot with its BS
 * @param {import("../../types").ListDetachment[]} detachments
 * @param {import("../resolve.js").Ruleset} ruleset
 * @returns {import("../../types").ResolvedShootingWeapon[]}
 */
function detachmentShootingOf(detachments, ruleset) {
  return detachments.flatMap((det) => {
    const bs = resolveStats(det.id, det.name, ruleset)[0]?.BS;
    return resolveShootingWeapons(det.equipment, ruleset).map((w) => ({
      ...w,
      crewName: det.name,
      crewBS: bs && bs !== "-" ? bs : null,
      ...(det.strength > 1 ? { models: det.strength } : {}),
    }));
  });
}

/**
 * A weapon only one profile's models carry, when the list counts them:
 * how many (a cohort's 11 Archers' Warbows)
 * @param {import("../../types").ResolvedShootingWeapon[]} weapons
 * @param {{ equipment: string[], byModel: Record<string, string[]>, stats: import("../../data/types").UnitProfile[] }} read
 * @param {import("../resolve.js").Ruleset} ruleset
 */
function withProfileCounts(weapons, { equipment, byModel, stats }, ruleset) {
  const shared = new Set(
    resolveShootingWeapons(equipment, ruleset).map((w) => w.name),
  );
  return weapons.map((w) => {
    if (shared.has(w.name)) return w;
    const carriers = Object.entries(byModel).filter(([, parts]) =>
      resolveShootingWeapons(parts, ruleset).some((x) => x.name === w.name),
    );
    const count = carriers.reduce(
      (sum, [profile]) =>
        sum + (stats.find((l) => l.Name === profile)?.count ?? NaN),
      0,
    );
    return count > 0 ? { ...w, models: count } : w;
  });
}
