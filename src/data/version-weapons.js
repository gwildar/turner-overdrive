/**
 * Weapons as an army's rules version has them: the core tables, with the
 * version's own over them (the final's Serrated Maws). What findRule is to
 * rules
 */
import { COMBAT_WEAPONS, RANGED_WEAPONS } from "./weapons.js";
import { VERSION_WEAPONS } from "./supplements/index.js";

/**
 * @typedef {object} WeaponTables
 * @property {Record<string, import("./types").CombatWeapon>} combat
 * @property {Record<string, import("./types").RangedWeapon>} ranged
 */

/** @type {WeaponTables} */
const CORE = { combat: COMBAT_WEAPONS, ranged: RANGED_WEAPONS };

/**
 * @param {string | null | undefined} version - the army's or unit's
 *   rulesVersion; none for the legacy rules
 * @returns {WeaponTables}
 */
export const weaponTables = (version) =>
  (version && VERSION_WEAPONS.get(version)) || CORE;
