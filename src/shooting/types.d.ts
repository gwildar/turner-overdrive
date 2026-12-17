/**
 * Types for src/shooting/: see src/types.d.ts for how they're used
 */

import type { RangedWeapon } from "../data/types";
import type { ResolvedShootingWeapon } from "../types";

// ─── Combat and step panels ────────────────────────────────────────────────────

/** One weapon (or a weaponless "other" row) on the Shooting Units panel. */
export interface ShootingRow {
  unitName: string;
  customName?: boolean;
  strength: number;
  merged?: boolean;
  /** The firer's BS; a crew's BS for crew weapons; null for breath weapons. */
  bs: string | null;
  /** The firer's S, for weapons at "S" or "S+1". */
  unitS: string | null;
  /** The champion's BS when it differs. */
  championBS: string | null;
  hasArrowsOfIsha: boolean;
  /** null: the unit shoots, but with nothing the app knows ("other"). */
  weapon: ResolvedShootingWeapon | RangedWeapon | null;
  /** The crew member firing it, for a crew weapon. */
  crewName?: string | null;
}
