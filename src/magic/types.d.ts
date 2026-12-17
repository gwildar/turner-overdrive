/**
 * Types for src/magic/: see src/types.d.ts for how they're used
 */

import type { SpellType } from "../types";

// ─── Combat and step panels ────────────────────────────────────────────────────

/** A spell a model can cast (src/magic/rules/combat-spells.js). */
export interface CombatSpell {
  name: string;
  type: SpellType;
  cv: string;
  range: string | null;
  template: 3 | 5 | null;
  /** What it does, in short */
  effect: string | null;
  /** A bound spell: its Power Level and the item or rule it comes from */
  bound: {
    powerLevel: number | null;
    item: string;
    note: string | null;
  } | null;
}
