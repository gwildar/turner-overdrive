/**
 * Unit Strength: what each model counts for by troop type, with a unit's companions (handlers, crew)
 */
import { troopTypeEntry, CHARACTER_MARKERS } from "../data/troop-types.js";
import { mountKindOf, mountedTW } from "./mounts.js";

/**
 * Unit Strength per model for a troop type and the model's profile.
 * @param {string} troopType
 * @param {{ W?: string } | null | undefined} profile
 * @returns {number}
 */
function usPerModelFor(troopType, profile) {
  const us = troopTypeEntry(troopType)?.unitStrength ?? 1;
  if (us !== "W") return us;
  return parseInt(profile?.W ?? "", 10) || 1;
}

/**
 * A unit's companion profiles: models beside the first, in the same unit
 * (Orion's Hounds)
 * @param {{ stats?: any[] }} unit
 * @returns {any[]}
 */
export function companionsOf(unit) {
  return (unit.stats ?? []).slice(1).filter((s) => s.companion);
}

/**
 * A companion model's Unit Strength, by its troop type
 * @param {any} s - its profile
 */
export function companionUS(s) {
  const type = (s.troopType ?? []).find(
    (/** @type {string} */ t) => !CHARACTER_MARKERS.has(t),
  );
  return type !== undefined ? usPerModelFor(type, s) : 1;
}

/**
 * Compute unit strength for a canonical unit.
 * For a character on a monster mount (mount.wBonus > 0), returns mount US + 1.
 * Otherwise derives US per model from the unit's primary troop type × model count.
 * @param {Pick<import("../types").Unit, "mount" | "stats" | "strength" | "detachments">} unit
 */
export function computeUnitStrength(unit) {
  const mount = unit.mount;

  // A mounted character takes the mount's troop type. A ridden monster or a
  // howdah behemoth has Unit Strength as its starting Wounds (rider and mount
  // combined); a chariot uses the Troop Type table.
  if (mount) {
    const kind = mount.kind ?? mountKindOf(mount.troopType, mount.rules);
    const baseW = parseInt(unit.stats?.[0]?.W) || 1;
    if (kind === "monster" || kind === "howdah")
      return mountedTW(0, baseW, { ...mount, kind }).w;
    if (kind === "chariot")
      return usPerModelFor(mount.troopType ?? "HCh", null);
  }

  const typeArr = unit.stats?.[0]?.troopType ?? [];
  const primaryType = typeArr.find((t) => !CHARACTER_MARKERS.has(t));
  const isCharacter = typeArr.some((t) => CHARACTER_MARKERS.has(t));

  // Character on a cavalry mount (wBonus = 0): use mount's troop type US
  if (mount?.troopType && isCharacter) {
    const mountUS = usPerModelFor(mount.troopType, null);
    return mountUS * (unit.strength || 1);
  }

  const usPerModel =
    primaryType !== undefined ? usPerModelFor(primaryType, unit.stats?.[0]) : 1;

  let baseUS = usPerModel * (unit.strength || 1);

  // Add detachment US contributions (e.g. Beast Pack animals)
  for (const d of unit.detachments || []) {
    const dTypeArr = d.stats?.[0]?.troopType ?? [];
    const dPrimary = dTypeArr.find((t) => !CHARACTER_MARKERS.has(t));
    const dUsPerModel =
      dPrimary !== undefined ? usPerModelFor(dPrimary, d.stats?.[0]) : 1;
    baseUS += dUsPerModel * (d.strength || 1);
  }

  // models fighting beside the first, in its unit (Orion's Hounds)
  for (const s of companionsOf(unit)) baseUS += companionUS(s) * (s.count ?? 1);

  return baseUS;
}
