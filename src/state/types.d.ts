/**
 * Types for src/state/: see src/types.d.ts for how they're used
 */

// ─── Saved in the browser (state.js) ───────────────────────────────────────────

/** Who took the first turn; null before the roll-off. */
export type FirstTurn = "you" | "opponent" | null;

/** Victory points one turn scored for each side. */
export interface TurnScore {
  you: number;
  opponent: number;
}

/** Scores by round, then by whose turn it was. */
export type Scores = Record<string, { you: TurnScore; opponent: TurnScore }>;

/** Milliseconds spent per step, by round and whose turn it was. */
export type Timings = Record<
  string,
  { you: Record<string, number>; opponent: Record<string, number> }
>;

/** Scenario Setup choices. */
export interface ScenarioOptions {
  domination: boolean;
  baggageTrains: boolean;
  strategicLocations: { enabled: boolean; count: number };
  specialFeatures: boolean;
  /**
   * The Winds of Magic rules in use: Channelling dice, or Arcane Magic's
   * ploys. Either one uses the Disastrous Miscast table.
   */
  winds: "none" | "channelling" | "ploys";
}

/** An Arcane Magic ploy you drew: its 2D6 roll, and the phase you used it in. */
export interface DrawnPloy {
  roll: number;
  used?: { round: number; opponentTurn: boolean; phaseId: string };
}

/** Character id → the unit id it has joined (null: on its own). */
export type CharacterAssignments = Record<string, string | null>;

/**
 * Spells chosen per caster: unit id → { "loreKey:num:Spell Name": true }.
 */
export type SpellSelections = Record<string, Record<string, boolean>>;

/** Composition → chosen Renegade rules version, e.g. { "de-renegade": "v1.5.2.2" }. */
export type SupplementVersions = Record<string, string>;

/** The blast template tool's last settings. */
export interface TemplateToolSettings {
  files: number;
  ranks: number;
  /** "25x25": frontage × depth in mm. */
  base: string;
  size: 3 | 5;
  /** Older 75/125 mm templates. */
  legacy: boolean;
}

/** A problem found in an imported list (army-validation.js). */
export interface ArmyWarning {
  unitName: string;
  message: string;
}
