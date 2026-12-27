/**
 * Types for src/combat/: see src/types.d.ts for how they're used
 */

import type {
  Casualties,
  ConditionalStrengthMod,
  Formation,
  LeadershipRow,
} from "../core/types";
import type { CombatWeapon, LookOutSir } from "../data/types";
import type { CombatSpell } from "../magic/types";
import type {
  CombatBody,
  Fighter,
  ResolvedMagicItem,
  ResolvedWeapon,
  Unit,
  WeaponTags,
} from "../types";

// ─── Combat and step panels ────────────────────────────────────────────────────

/** A detachment on a combat card (the beasts of a Beast Pack). */
export interface DetachmentProfile {
  name: string;
  strength: number;
  i: string;
  ws: string;
  s: string;
  a: string;
  weapons: ResolvedWeapon[];
}

/** Defences a spell or a tracked item has changed, as they were (null: no such save) */
export interface DefencesWere {
  as?: string | null;
  t?: string;
  ld?: string;
  ward?: string | null;
  regen?: string | null;
}

/** A character who has joined a unit, as a section of its combat card. */
export interface JoinedCharacterProfile {
  /** Its unit's (Unit.rulesVersion) */
  rulesVersion: string | null | undefined;
  name: string;
  points: number;
  i: string;
  ws: string;
  s: string;
  /** With any extra attacks, e.g. "4+D3". */
  a: string;
  t: string;
  w: string;
  /** "9", or "8/4" for a crewed monster (crew / beast). */
  ld: string;
  as: string | null;
  mr: number | null;
  ward: string | null;
  regen: string | null;
  weapons: (CombatWeapon | ResolvedWeapon)[];
  /** Their mount's fighter (a Griffon, Ariandir's steed); null if none */
  mount: Extract<Fighter, { role: "mount" }> | null;
  crew: Fighter[];
  impactHits: string | null;
  impactS?: string | null;
  troopHits?: CombatBody["troopHits"];
  tags: WeaponTags;
  /** Its crew's: Poisoned Attacks, whatever magic weapon it carries. */
  crewTags: WeaponTags;
  combatRules: string[];
  itemNames: string[];
  /** Its banners (a BSB's), for its own Command line */
  bannerNames?: string[];
  bannerLabels?: Record<string, string>;
  singleUseItems: ResolvedMagicItem[];
  /** Assailment spells this character can cast */
  spells?: CombatSpell[];
  /** Its casting rules and arcane items, listed with its spells */
  castingExtras?: { name: string; text: string }[];
  id: string;
  /** AP bonus from the unit's items and from spells, on every weapon */
  apMod: number;
  /** With a spell on them: their defences, and all of this, without it */
  was?: DefencesWere;
  before?: JoinedCharacterProfile;
  /** The Blessing of the Lady's toggle (earned: Exiles) */
  blessing?: BlessingState | null;
  /** Wounds lost this game and the VP they give away */
  casualties?: Casualties;
}

/** One unit's card on the Combat Units panel (buildCombatEntries). */
export interface CombatCard {
  /** Its unit's (Unit.rulesVersion) */
  rulesVersion: string | null | undefined;
  /** Its command group (not a character's): champions by name, standard, musician */
  command?: {
    champions: string[];
    standard: { lost: boolean } | null;
    musician: boolean;
  } | null;
  /** The formation it's in, and those it may switch to (core/rules/formations.js) */
  formationNow?: string | null;
  formationOptions?: string[];
  unitName: string;
  customName?: boolean;
  points: number;
  /** Number of models. */
  strength: number;
  /** The mount's name, when it fights or changes T/W. */
  mount: string | null;
  t: string;
  w: string;
  ld: string;
  /** Static combat result bonus and musician, beside Leadership */
  combatResult?: StaticCombatResult;
  unitId: string;
  /** Leadership with Warband's Rank Bonus, when ranks raise it */
  ldWithRanks?: string | null;
  /** Ranks and Rank Bonus, for units that can claim one */
  formation?: Formation | null;
  /** Bretonnia: the Blessing of the Lady's toggle (earned: Exiles) */
  blessing?: BlessingState | null;
  /** Losses this game and the VP they give away */
  casualties?: Casualties;
  /** Assailment spells the unit (or a lone character) can cast */
  spells?: CombatSpell[];
  /** Its casting rules and arcane items, listed with its spells */
  castingExtras?: { name: string; text: string }[];
  as: string | null;
  mr: string | null;
  ward: string | null;
  regen: string | null;
  /** Highest Initiative on the card, for ordering. */
  iNum: number;
  /**
   * Who fights, in card order: champions, rank and file (or rider), crew,
   * mount; crew Attacks less the Wounds they've lost
   */
  fighters: Fighter[];
  stomp: string | null;
  impactHits: string | null;
  impactS?: string | null;
  stompS?: string | null;
  troopHits?: CombatBody["troopHits"];
  riderTags: WeaponTags;
  /** The crew's: the unit's Poisoned Attacks, whatever its rider carries. */
  crewTags: WeaponTags;
  combatRules: string[];
  itemNames: string[];
  singleUseItems: ResolvedMagicItem[];
  bannerNames: string[];
  bannerLabels: Record<string, string>;
  /** AP bonus from items and spells, applied to every weapon. */
  apMod: number;
  /** With a spell on it: its defences, and the whole card, without it */
  was?: DefencesWere;
  before?: CombatCard;
  conditionalStrengthMods: ConditionalStrengthMod[];
  assignedCharProfiles: JoinedCharacterProfile[];
  /** The unit's and its joined characters'. */
  unitStrength: number;
  detachments: DetachmentProfile[];
}

/** What buildCombatLeadershipData returns. */
/** Whose Leadership units may use besides their own (buildLeadershipAids) */
export interface LeadershipAids {
  general: {
    id: string;
    name: string;
    ld: number | null;
    range: number;
    chip: any;
  } | null;
  bsb: { id: string; name: string; range: number; chip: any } | null;
  /**
   * Vow-bearers, and the chip of each whose Ld Peasantry units may use
   * (when the army has any, and the bearer isn't slain or fleeing)
   */
  vow: { ids: Set<string>; lenders: Map<string, any> };
  /** Whose Ld Troll units may use (the best), and the chip for it */
  troll: { id: string; chip: any } | null;
}

export interface LeadershipData {
  rows: LeadershipRow[];
  general: Unit | null;
  generalLd: string | null;
  /** Inspiring Presence range in inches (18 for a Large Target). */
  generalRange: number;
  bsb: Unit | null;
  bsbRange: number;
}

/** A unit's Blessing of the Lady (src/combat/rules/blessing.js). */
export interface BlessingState {
  /** Has it now */
  has: boolean;
  /** Lost it this game (fled, refused a challenge) */
  lost: boolean;
  /** Exiles: earned during the game, not prayed for (Reclaimed Glory) */
  earned: boolean;
}

/** A unit's static combat result bonus, shown on its combat card. */
export interface StaticCombatResult {
  total: number;
  /** What it's made of, e.g. "Standard +1" */
  bonuses: string[];
  /** What it may add in the fight, e.g. "Battle Banner: +D3" */
  extras: string[];
  musician: boolean;
}

/** A model's defences on the opponent's-turn "Your Units" panel. */
export interface DefensiveStats {
  t: string;
  w: string;
  as: string | null;
  ward: string | null;
  regen: string | null;
  mr: string | null;
  ld: string;
  hasEvasive: boolean;
  /** Those a spell has changed */
  was?: DefencesWere;
  /** A ridden monster's name, else null. */
  mount: string | null;
}

/** A unit's row on the "Your Units" panel. */
export interface DefensiveRow extends DefensiveStats {
  id: string;
  /** Losses this game (recorded here in the opponent's Shooting phase) */
  casualties?: Casualties;
  /** Leadership with Warband's Rank Bonus, when ranks raise it */
  ldWithRanks?: string | null;
  /** Can claim a Rank Bonus (tracks its own casualties) */
  ranked?: boolean;
  name: string;
  customName?: boolean;
  strength: number;
  ldNum: number;
  /** Joined characters, with their own defences. */
  chars: (DefensiveStats & {
    name: string;
    id: string;
    casualties?: Casualties;
    /** Look Out, Sir! against their shooting and magic; null once the unit is gone */
    lookOutSir?: LookOutSir | null;
  })[];
}
