/**
 * Types for src/parsers/: see src/types.d.ts for how they're used
 */

// ─── Old World Builder export (.owb.json) ──────────────────────────────────────

/** An option, piece of kit or mount in an Old World Builder list: on if active */
export interface OwbOption {
  name_en?: string;
  active?: boolean | null;
  points?: number;
  /** Its points are for each model */
  perModel?: boolean;
  /** Taken by some of the models, a count of them (stackableCount) */
  stackable?: boolean;
  /** Taken this many times (its points each time), whether or not active */
  stackableCount?: number;
  /** The fewest it can take: the count Old World Builder shows and charges
   * until it's changed, though the list doesn't record it (a cohort's 10) */
  minimum?: number;
  /** Options under this one (a Wizard's level under "Wizard") */
  options?: OwbOption[];
}

/** A magic item chosen in one of a unit's item slots */
export interface OwbItem {
  name_en?: string;
  /** "weapon", "armor", "talisman"… */
  type?: string;
  points?: number;
  amount?: number;
  perModel?: boolean;
  perModelPoints?: number | null;
}

/** A command group model (champion, standard, musician) and its items */
export interface OwbCommand {
  name_en?: string;
  active?: boolean;
  points?: number;
  magic?: { selected?: OwbItem[] };
  /** What the model can be given: a Grail Monk's Blessed Triptych */
  options?: OwbOption[];
  /** One of a set the unit picks one of: an upgrade, not a model (an Infamous Origin) */
  exclusive?: boolean;
}

/** Models that come with a unit (a Beast Pack's beasts) */
export interface OwbDetachment {
  id?: string;
  name_en?: string;
  strength?: number;
  points?: number;
  equipment?: OwbOption[];
  specialRules?: { name_en?: string };
}

/** A unit in an Old World Builder list */
export interface OwbUnit {
  id?: string;
  name_en?: string;
  /** The player's own name for the unit */
  name?: string;
  points?: number;
  strength?: number;
  equipment?: OwbOption[];
  /** null in some lists (Old World Builder) */
  armor?: OwbOption[] | null;
  options?: OwbOption[];
  mounts?: OwbOption[];
  command?: OwbCommand[];
  items?: { selected?: OwbItem[] }[];
  detachments?: OwbDetachment[];
  lores?: string[];
  activeLore?: string;
  specialRules?: { name_en?: string };
  /** A composition's own rules for the unit, by composition id */
  armyComposition?:
    | string
    | Record<
        string,
        | {
            specialRules?: { name_en?: string };
            /** The unit's category in that composition ("core", "special"…) */
            category?: string;
            notes?: { name_en?: string };
          }
        // not every unit is in every composition
        | undefined
      >;
}

/** An Old World Builder list, as the app reads it before parsing */
export interface OwbList {
  game?: string;
  name?: string;
  army?: string;
  armyComposition?: string;
  points?: number;
  characters?: OwbUnit[];
  core?: OwbUnit[];
  special?: OwbUnit[];
  rare?: OwbUnit[];
  mercenaries?: OwbUnit[];
  allies?: OwbUnit[];
  /** An older list's categories */
  lords?: OwbUnit[];
  heroes?: OwbUnit[];
}

/** A check's warning about an imported list, shown on the setup screen */
export interface ImportWarning {
  unitName: string;
  message: string;
}
