/**
 * Types for src/widgets/: see src/types.d.ts for how they're used
 */

import type { MagicItemType, RulesTable } from "../data/types";
import type { SpellType } from "../types";

// ─── Shared blocks: what a panel shows, drawn by src/widgets/ ──────────────────

/**
 * A rule or item a unit has at a step, drawn as a tappable chip
 * (src/core/rules/step-chips.js). units: who has it, as panels match it (model
 * names); labels: the same units as the sheet names them ("Mounted Yeomen x6")
 */
export interface Chip {
  key: string;
  name: string;
  kind: "rule" | "item" | "summary" | "equipment";
  text: string;
  table: RulesTable | null;
  units: string[];
  inline: boolean;
  note?: string;
  magic?: boolean;
  labels?: string[];
  itemType?: MagicItemType;
}

/** A panel's colour: a phase's, magic's, or the phase being shown ("phase", "rules") */
export type PanelColour =
  | "strategy"
  | "movement"
  | "shooting"
  | "combat"
  | "magic"
  | "virtues"
  | "rules"
  | "scoring"
  | "phase";

/** A text colour a block may take */
export type Tint =
  | "accent"
  | "movement"
  | "combat"
  | "shooting"
  | "magic"
  | "strategy"
  | "muted";

/** A labelled number on a unit's row ("LD 8", "CHARGE 19\""); was: before a change */
export interface Pill {
  label: string;
  value: string;
  was?: string;
  tint: Tint;
  title?: string;
  /** Tapped, it opens this chip (the combat result's sum) */
  info?: string;
  /** Its data-* hooks (camelCase keys) */
  data?: Record<string, string>;
}

/** A line of text on a row: an optional bold lead ("Hold Your Ground:") */
export interface Line {
  lead?: string;
  text: string;
  tint?: Tint;
  icon?: string;
  /** Tapped, it opens this chip (the General's Inspiring Presence) */
  info?: string;
}

/**
 * A button on a row; data: its data-* hooks (camelCase keys). look, when
 * pressed: "warn" amber (Fleeing), "danger" red (Slain, a failed test),
 * "good" green (a test passed), "on" magic (has the Blessing); "lost"
 * struck through, "pending" dashed, whatever pressed is
 */
export interface Control {
  label: string;
  data: Record<string, string>;
  pressed?: boolean;
  look?: "on" | "good" | "warn" | "danger" | "lost" | "pending";
  title?: string;
  note?: string;
  /** What a choice's button says ("Cast?"); its label is for screen readers */
  face?: string;
  /** A choice, its value one of these: a button that opens the list */
  options?: { value: string; label: string; selected?: boolean }[];
}

/**
 * A − left + counter (Wounds, Models, Crew); without minus and plus it is
 * shown, not edited ("Machine 3/4")
 */
export interface Counter {
  label: string;
  value: number;
  max?: number;
  minus?: Record<string, string>;
  plus?: Record<string, string>;
  /** Said of its buttons: "One more lost (crew)" */
  aria?: { minus: string; plus: string };
  /**
   * One pip per Wound: filled up to value, a button for each above it
   * (its hooks, and data-<valueKey> = that number); aria: "Regrow to {n} Wounds"
   */
  pips?: { hooks: Record<string, string>; valueKey: string; aria: string };
}

/** A weapon profile: its cells (I, A, WS, S, AP or BS, range…), name and rules */
export interface WeaponLine {
  /** Not a whole weapon profile: a model (its I, A and WS, its name) over
   * the weapons it shares, a weapon's name over its choice of profiles, or
   * one of those profiles (set in under it) */
  role?: "model" | "choice" | "profile";
  /** A black line under it: after the models, and after the weapons they share */
  divide?: boolean;
  label?: string;
  /** With `changed`, the text is what comes before it: "S", then 6 ▸ 7 */
  cells: {
    text: string;
    tint?: Tint;
    changed?: { was: string; now: string };
  }[];
  name: string;
  chips: Chip[];
  /** Under it: rules with no chip, a champion's BS, an item's change */
  notes?: Line[];
  /** It shoots with a blast template: the button that opens it */
  template?: { size: 3 | 5 | null };
}

/** One entry in a list on a row (a spell, an aura) */
export interface Entry {
  title: string;
  /** Before the title (a spell's 🪄) */
  icon?: string;
  /** A spell's type: its title in that type's colour */
  spellType?: SpellType;
  /** By the controls: a spell's range and casting value */
  cells?: { text: string; tint?: Tint }[];
  /** A spell cast with a blast template: the button that opens it */
  template?: { size: 3 | 5 | null };
  detail?: string;
  /** Under the detail: a Bound spell's item, its note */
  notes?: Line[];
  chips: Chip[];
  controls: Control[];
}

/** A band under a unit's head band, on its own black line */
export type Band =
  /** ground "banner": the magic banners' strip */
  | { kind: "lines"; lines: Line[]; ground?: "banner" }
  | { kind: "chips"; chips: Chip[] }
  | {
      kind: "controls";
      counters?: Counter[];
      controls: Control[];
      lines: Line[];
    }
  | { kind: "weapons"; weapons: WeaponLine[]; lines?: Line[] }
  /** A screen's own markup, drawn as it is (block-level is fine) */
  | { kind: "html"; html: string }
  | { kind: "effects"; effects: import("../state.js").ActiveEffect[] }
  | { kind: "entries"; entries: Entry[] }
  | { kind: "table"; table: RulesTable }
  /** A table folded away until tapped (a Wizard's Miscast table) */
  | { kind: "fold"; summary: string; table: RulesTable };

/** One unit on a panel: its head band, its other bands, its joined characters */
export interface RowView {
  unitId: string;
  name: string;
  count?: string;
  /** Role icons, as roleIcons() gives them */
  icons: string;
  pills: Pill[];
  lines: Line[];
  chips: Chip[];
  bands: Band[];
  /** Characters with the unit, after its bands (no indent) */
  joined: RowView[];
  /** Destroyed or slain */
  struck?: boolean;
}

/** What a panel shows; renderPanel draws it */
export interface PanelView {
  colour: PanelColour;
  title: string;
  /** HTML: a fixed note above the rows */
  intro?: string;
  rows: RowView[];
  /** HTML: a body that isn't a unit list (a rules table) */
  after?: string;
  /** Drawn as a fold: closed until tapped */
  fold?: { summary?: string; key?: string; open?: boolean };
  /** More rows, folded under a summary after the others (Losses' Unharmed) */
  more?: { summary: string; key: string; open: boolean; rows: RowView[] };
}
