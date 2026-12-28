/**
 * Types for src/core/: see src/types.d.ts for how they're used
 */

// ─── Combat and step panels ────────────────────────────────────────────────────

/** An item's +S that only applies sometimes ("+1 on the charge"). */
export interface ConditionalStrengthMod {
  /** "+1" */
  numeric: string;
  /** "on the charge" */
  condition: string;
  /** The item it comes from. */
  source: string;
}

/** A unit's row in the Break Test / Rally leadership list. */
export interface LeadershipRow {
  id: string;
  name: string;
  customName?: boolean;
  strength: number;
  /** Highest Ld in the unit, joined characters included. */
  ld: string;
  /** Before a banner changed it */
  ldWas?: string;
  /** A crewed monster's own Ld (used when its crew is gone). */
  ldAlt: string | null;
  ldNum: number;
  /** Has a musician: +1 Ld to rally (Steadying Rhythm) */
  hasMusician?: boolean;
  /** Joined characters' names. */
  chars: string[];
  /** Joined characters' ids (their roles and aids after the unit's name) */
  charIds?: string[];
}

/** An item or rule that changes its bearer for the game (core/rules/tracked.js) */
export interface Tracked {
  key: string;
  name: string;
  tracks: import("../data/types").Tracks;
  /** How often it has happened */
  count: number;
}

/** A unit's losses and what they're worth to the opponent. */
export interface Casualties {
  /** What changes it for the rest of the game, and how often it has */
  tracked?: Tracked[];
  /** Companions lost apart from the first model (Orion's Hounds), and their stepper's label */
  companions?: { max: number; lost: number; left: number; label: string };
  /** A unit with companions: its Unit Strength now */
  unitStrengthLeft?: number;
  /** Models for a unit, Wounds for a single model */
  kind: "models" | "wounds";
  /** Starting models or Wounds */
  max: number;
  lost: number;
  left: number;
  fleeing: boolean;
  destroyed: boolean;
  standardLost: boolean;
  hasStandard: boolean;
  /** At or below 25% of its starting Unit Strength (or Wounds) */
  quarter: boolean;
  /** VP the opponent scores from this unit if the game ended now */
  vp: number;
  /** Why: "destroyed", "fleeing", "quarter" or "" */
  reason: "destroyed" | "fleeing" | "quarter" | "";
  /** More losses before it's at 25% (null once it is, or can't be) */
  toQuarter: number | null;
  /** Points value */
  points: number;
  /**
   * A war machine's crew (split profile, rulebook p. 197): the machine's
   * Wounds go out of combat, the crew's in combat; either at zero and it's
   * destroyed
   */
  crew?: { max: number; lost: number; left: number };
}

/** A unit's formation and Rank Bonus (src/core/rules/formation.js). */
export interface Formation {
  /** The formation it's in ("close-order", "lance"…; core/rules/formations.js) */
  formation: string | null;
  /** Models a rank needs to count */
  perRank: number;
  /** Maximum Rank Bonus (troop type, +1 for Horde) */
  max: number;
  horde: boolean;
  /** Has Lance Formation */
  canLance: boolean;
  /** In a Lance (ranks of 1, 2, 3…) or in ranks */
  mode: "lance" | "ranks";
  /** A Lance blunted this game, now in Close Order */
  blunted: boolean;
  /** Models wide (in ranks) */
  width: number;
  /** Models at the start, joined characters in the ranks included */
  startModels: number;
  /** Models now */
  models: number;
  /** Casualties so far */
  lost: number;
  charactersInRanks: number;
  ranks: number;
  /** Places in each rank, front first: models, and a big base's places */
  rankSizes: number[];
  /** A big base in the middle of the ranks (a Cauldron of Blood), or null */
  block: { name: string; files: number; ranks: number } | null;
  /** Ranks with enough models to count */
  countingRanks: number;
  /** A Lance's complete ranks: the width it reforms at if blunted */
  completeRanks: number;
  /** +1 combat result for a Lance of Unit Strength 5+ */
  lanceBonus: number;
  disrupted: boolean;
  /** Rank Bonus now (0 when Disrupted) */
  bonus: number;
  /** Casualties before the bonus drops; null when there's none to lose */
  casualtiesBeforeDrop: number | null;
  /** The widest it can be and keep its best Rank Bonus */
  widestAtBest: number;
}

/** Something to spend: a single-use item, or a once-per-game rule */
export interface Spendable {
  /** Whose it is, or "army" */
  unitId: string;
  key: string;
  name: string;
  /** How many uses it has */
  total: number;
  /** The rounds it's been used in */
  used: number[];
  /** What it does, where the list of what's left says so */
  note?: string;
}
