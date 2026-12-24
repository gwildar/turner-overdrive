/**
 * Shared types for Turner Overdrive.
 *
 * The app is plain JavaScript; these types are used by `tsc --noEmit`
 * (`npm run typecheck`) via JSDoc annotations, e.g.
 *   /** @type {import("../types").Unit[]} *\/
 * Nothing here is compiled or shipped.
 */

import type {
  CombatWeapon,
  Footprint,
  MagicItem,
  RangedWeapon,
  SpecialRule,
  UnitProfile,
  WeaponProfile,
} from "./data/types";

// ─── Phases ────────────────────────────────────────────────────────────────────

export type PhaseId =
  "strategy" | "movement" | "shooting" | "combat" | "scoring";

/** Sub-phase ids from phases.js — the steps the game screen walks through. */
export type SubPhaseId =
  | "start-of-turn"
  | "command"
  | "conjuration"
  | "rally"
  | "declare-charges"
  | "compulsory-moves"
  | "remaining-moves"
  | "shoot"
  | "reserve-moves"
  | "choose-fight"
  | "scoring";

/** Where a special rule reminder can appear: any game step, or the deployment screen. */
export type RulePhaseId = SubPhaseId | "deployment";
// ─── Shared value formats ──────────────────────────────────────────────────────

/** A save value such as "5+", optionally followed by a condition: "5+ (4+ vs S5+)". */
export type SaveValue = `${2 | 3 | 4 | 5 | 6}+${string}`;

/** Troop type codes used in unit profiles. "Ch"/"NCh" mark characters. */
export type TroopType =
  | "RI"
  | "HI"
  | "MI"
  | "WB"
  | "Sw"
  | "LC"
  | "HC"
  | "MCa"
  | "Be"
  | "LCh"
  | "HCh"
  | "MCr"
  | "WM"
  | "Ch"
  | "NCh";

export type SpellType =
  | "assailment"
  | "conveyance"
  | "enchantment"
  | "hex"
  | "magic-missile"
  | "magical-vortex";

export interface ChargeMod {
  /** Extra inches added to the maximum charge. */
  range: number;
  /** Short label shown in the charge panel, e.g. "Swift". */
  tag: string;
  color: "green" | "orange" | "red" | "amber";
  /** The rule or item it comes from (its chip) */
  source?: string;
  /** Display order (lower first). */
  order: number;
}
// ─── Parsed army (built by src/parsers/from-owb.js) ────────────────────────────

export type UnitCategory =
  | "characters"
  | "lords"
  | "heroes"
  | "core"
  | "special"
  | "rare"
  | "mercenaries"
  | "allies";

/**
 * A special rule on a parsed unit. Rules the app doesn't know about are kept
 * as bare entries with `id: null` so their names still display.
 */
export type ResolvedRule = Omit<SpecialRule, "id"> & {
  id: string | null;
  /** How many times the list took it, when it is a counted option (2 bought Chaos Rewards) */
  count?: number;
  /** The profiles that have it, when not all the unit's do (a Master
   * Moulder's Verminous Valour) */
  profiles?: string[];
};

/** A magic item on a parsed unit. */
export type ResolvedMagicItem = MagicItem & {
  /** Bought for the unit's champion, not the whole unit. */
  championOnly?: boolean;
  /** How many are carried, when more than one (two Obsidian Lodestones) */
  count?: number;
};

/** A combat weapon resolved for a unit. */
export interface ResolvedWeapon {
  name: string;
  /** Used only on the turn its wielder charged (a lance) */
  chargeOnly?: boolean;
  /** How many of the unit's models carry it, when not all of them (a
   * Motley Crew's 5 additional hand weapons) */
  models?: number;
  s: string;
  ap: string;
  rules: string[];
  /** Text that isn't a rule, shown as written ([] when none) */
  notes: string[];
  /** Items on it, each a chip that opens its sheet (a runic weapon's runes: "Rune of Fury ×2") */
  items?: string[];
  magical: boolean;
  attacks: string | null;
  reservedAttacks: number | null;
  /** "wounds": as many attacks as the model has Wounds left (Serrated Maws). */
  attacksFrom?: "wounds";
  /** Attacks on top of the model's own, made with this weapon (Troll Vomit: 1) */
  bonusAttacks?: number | string;
  /** Hits automatically: no roll To Hit, so no WS */
  autoHit?: boolean;
  /** Its profiles, each a row; the unit chooses one (a polearm) */
  profiles?: WeaponProfile[] | null;
  /** Read from its rules at import (withRuleFlags): shown as tags */
  magicalAttacks?: boolean;
  poisonedAttacks?: boolean;
  /** The rules its line shows: not those its tags or A already show */
  lineRules?: string[];
  /** Attacks the model may make with it instead (Goring Horns: one); the rest keep the full count */
  optionalAttacks?: number;
  /** One of a weapon's profiles (a polearm's): the weapon it's from */
  choiceOf?: string;
  /** What's different in a given army's list */
  byArmy?: Record<string, any>;
}

/** A shooting weapon resolved for a unit. */
export type ResolvedShootingWeapon = RangedWeapon & {
  notes: string[];
  /** Items on it, each a chip (an Engineer's runes) */
  items?: string[];
  magical: boolean;
  attacks: string | null;
  /** Set when the weapon belongs to a mount's crew (uses the crew's BS). */
  crewBS?: string | null;
  crewName?: string;
  /** How many of the unit's models carry it, when not all of them */
  models?: number;
};

/** How a mount changes its rider: see mountKindOf() in parsers/resolve.js. */
export type MountKind = "cavalry" | "monster" | "chariot" | "howdah";

/** A mount resolved by findMount(). Characteristics are as in UnitProfile. */
export interface Mount {
  kind: MountKind;
  /** The mount's own Toughness/Wounds (chariots, howdahs); null for "(+N)" profiles. */
  t: number | null;
  w: number | null;
  name: string;
  /** Movement in inches; null for a random mover (see mDice). */
  m: number | null;
  /** A random mover's Movement dice ("3D6"), else null. */
  mDice: string | null;
  stomp: string | null;
  impactHits: string | null;
  troopHits?: CombatBody["troopHits"];
  /** Toughness/Wounds the mount adds to its rider ("(+1)" → 1). */
  tBonus: number;
  wBonus: number;
  ws: string;
  s: string;
  i: string;
  a: string;
  /** Natural armour save as a number (4 = 4+). */
  as: number | null;
  /** Lowercase combat weapon keys. */
  weapons: string[];
  crew: UnitProfile[] | null;
  troopType: TroopType | null;
  armourBane: number | null;
  /** Fly movement in inches. */
  f: number | null;
  /** Ranged weapon key of a breath attack. */
  breath: string | null;
  /** Places its base fills in a unit its rider joins; null for most. */
  footprint: Footprint | null;
  /** Units its rider may join though it's Lumbering (unit keys). */
  mayJoin: string[];
  /** The mount's special rules, as written in the unit data. */
  rules: string[];
}

/** Models attached to a unit, e.g. beasts in a Wood Elf Beast Pack. */
export interface Detachment {
  id: string;
  name: string;
  strength: number;
  points: number;
  stats: UnitProfile[];
  weapons: ResolvedWeapon[];
  specialRules: ResolvedRule[];
}

/** How an item or rule changes the spells its Wizard knows */
export interface SpellsEffect {
  /** Spells known beyond the Level of Wizardry (Tome of Midnight) */
  extra?: number;
  /** Spells known in all, whatever the Level (Cursed Coven, the Grimoire of
   * Ogvold); its army's own lore isn't offered unless signaturesOf has it */
  count?: number;
  /** Spells chosen freely, not rolled (Lore Familiar) */
  free?: true;
  /** Signature spells it may know, its army's and its lore's together, when
   * not the usual one (the Staff of the Elements: 2) */
  signatures?: number | "any";
  /** Lores whose signature spells it may know, beside its army's and its
   * chosen lore's (Wandering Deliberations) */
  signaturesOf?: string[];
  /** How many lores it knows spells from at once (Arcane Familiar: 2); 0:
   * it chooses none, only signature spells (Wandering Deliberations) */
  loreCount?: number;
  /** Makes a non-Wizard a Level 1 Wizard of one lore (Wizarding Hat) */
  hat?: true;
  /** Its lores, in place of the list's (Cursed Coven) */
  lores?: string[];
  /** A badge by the Wizard's name */
  badge?: string;
  /** A line above the spells */
  note?: string;
}

export interface SpellSelectionMode {
  /** Lore Familiar: choose spells freely. */
  canChoose: boolean;
  /** How many of its lores it knows spells from (Arcane Familiar: 2). */
  loreCount: number;
  /** Wizarding Hat: one spell from any lore, plus any signature spell. */
  wizardingHat: boolean;
  /** Spells known whatever the Level (Cursed Coven: 1). */
  maxSpells: number | null;
  /** Spells items add beyond the Level of Wizardry. */
  extraSpells: number;
  /** Most spells it may know; set once its Level is known, null if unknown. */
  spellLimit: number | null;
  /** Most signature spells it may know, its army's and its lore's together:
   * one, swapped for a spell it rolled, unless an item or rule says more.
   * Null: no limit (Lore Familiar) */
  signatureLimit: number | null;
  /** Lores whose signature spells it is offered, beside its army's and its
   * chosen lore's (the Cloak of Po Mei: Yin and Yang) */
  signatureLores: string[];
  /** A badge by the Wizard's name (Lore Familiar) */
  badge: string | null;
  /** A line above its spells (Cursed Coven) */
  note: string | null;
}

export interface Unit {
  /** Its champion's runes: the champion's weapon with them inscribed, and characteristic changes */
  championRunes?: { statMods: [string, number][]; weapons: any[] | null };
  /** Weapons the list gives one model, by its profile's name ("Dragonblade (Prince Ulther)") */
  modelKit?: Record<string, ResolvedWeapon[]>;
  /** The list's army ("lizardmen"): a weapon can differ by army */
  army?: string;
  /** The rules version it's read with ("de-renegade v1.5.2.2"), to look its
   * rules up in (findRule); absent for the legacy rules */
  rulesVersion?: string | null;
  /** OWB unit id, e.g. "dark-elf-dreadlord.abc123". Stable across re-parses. */
  id: string;
  name: string;
  /** The name is the player's own (shown as written, not pluralised). */
  customName?: boolean;
  category: UnitCategory;
  /** Number of models. */
  strength: number;
  points: number;
  /** Stat lines: the unit itself first, then champions, crew or embedded mounts. */
  stats: UnitProfile[];
  weapons: ResolvedWeapon[];
  /** Added to the AP of every melee weapon it fights with, for the game (a
   * Chaos Reward's -2) */
  meleeApMod?: number;
  /** Added to its Ld for its Impetuous test alone (a Chaos Reward) */
  impetuousLdMod?: number;
  shootingWeapons: ResolvedShootingWeapon[];
  /** The weapons and armour the list gives it, a piece each ("Thrusting spears") */
  kit?: string[];
  magicItems: ResolvedMagicItem[];
  specialRules: ResolvedRule[];
  mount: Mount | null;
  /** e.g. "4+", or null for no save. */
  /** Saves only some of its models have (a Motley Crew's 4 with shields:
   * 5+), when the majority's is armourSave */
  otherSaves?: { models: number; save: string | null }[];
  armourSave: string | null;
  /** The mount's natural save makes the rider's mundane armour redundant. */
  armourSaveFromMount: boolean;
  ward: string | null;
  regen: string | null;
  /** e.g. "-2". */
  magicResistance: string | null;
  poisonedAttacks: boolean;
  stomp: string | null;
  impactHits: string | null;
  troopHits?: CombatBody["troopHits"];
  detachments: Detachment[];
  isGeneral: boolean;
  isBSB: boolean;
  hasChampion: boolean;
  hasStandard: boolean;
  hasMusician: boolean;
  isCaster: boolean;
  /** Level of Wizardry (1-4), or null if the list doesn't say. */
  wizardLevel?: number | null;
  /** Lore keys this caster can use. */
  lores: string[];
  spellSelectionMode: SpellSelectionMode;
  /** The lore the list names, or the first chosen on Select Spells. */
  activeLore: string | null;
  /** The lores chosen on Select Spells, in place of the list's. */
  chosenLores?: string[];
  /** Faction lores whose signature spells are also available. */
  factionLores: string[];
  /** Who fights and with what (parsers/profiles.js), from when the army was read */
  fighters?: Fighter[];
  /** Its fighting body: Toughness and Wounds as its mount or crew makes them */
  combatBody?: CombatBody;
  /** What it carries into combat: rules and items shown on its card */
  combatKit?: CombatKit;
  unitStrength: number;
}

/**
 * An army list as the app reads it, whatever builder made it: what the list
 * says, before any rules data is applied (armyFromList turns it into an
 * Army). Old World Builder files become one through owbToList, Battle
 * Builder files through bbToList.
 */
export interface ListArmy {
  format: "list";
  name: string;
  /** The army's slug, e.g. "dark-elves" */
  army: string;
  /** The composition, e.g. "de-renegade"; "" for none */
  composition: string;
  points: number;
  /** The Renegade rules version the list was built for, if it says */
  supplementVersion?: string | null;
  units: ListUnit[];
}

/** One unit of a list, as the list gives it */
export interface ListUnit {
  /** "<unit key>.<anything unique>": stats are looked up by the key */
  id: string;
  /** The list's name for the unit ("Repeater Crossbowmen") */
  name: string;
  /** A name the player gave it */
  customName?: string;
  category: UnitCategory;
  strength: number;
  /** Its whole cost: models, options, items, detachments */
  points: number;
  /** Weapons and kit, as listed (one entry may name several) */
  equipment: string[];
  armour: string[];
  /** Options chosen (upgrades, attachments): their names may be rules */
  options: string[];
  /** The rules its options grant, as the list names them (Battle
   * Builder's: an Order's Hatred) */
  grantedRules?: string[];
  /** Options some of its models take, with how many ("Any model may
   * take…": 3 Pistols); Old World Builder lists only */
  counted?: CountedOption[];
  /** Special rules as listed (one entry may hold several, comma-separated):
   * the rules data gives a unit its rules, not these */
  rules: string[];
  /** Magic items, and the like chosen as items (Gifts of Khaine) */
  items: ListItem[];
  /** The mount ridden, or null on foot */
  mount: string | null;
  /** Command group: "General", "Battle Standard Bearer", "Musician", a champion… */
  command: string[];
  lores: string[];
  activeLore: string | null;
  /** The Level of Wizardry the list gives, if any */
  wizardLevel: number | null;
  detachments: ListDetachment[];
}

/** An option some of a unit's models take, and how many do */
export interface CountedOption {
  name: string;
  count: number;
}

export interface ListItem {
  name: string;
  /** "weapon", "armour", "talisman", "enchanted-item", "banner", "standard",
   * "virtue"; anything else (a gift) is a rule */
  type?: string;
  /** The command-group model carrying it ("Champion"), if not the unit */
  holder?: string;
  /** How many (Old World Builder's amount: two Runes of Fury) */
  count?: number;
}

/** A detachment of a unit (the beasts in a Wood Elf Beast Pack) */
export interface ListDetachment {
  id: string;
  name: string;
  strength: number;
  points: number;
  equipment: string[];
  rules: string[];
}

export interface Army {
  name: string;
  /** OWB army id, e.g. "dark-elves". */
  armySlug: string;
  faction: string;
  points: number;
  /** Army of Infamy / composition key, e.g. "de-renegade". */
  composition: string | null;
  /** Community supplement version the army was resolved with, e.g. "v1.5.2.2"; null for none. */
  supplementVersion?: string | null;
  /** Its composition's version, to look its rules up in (findRule); absent
   * for the legacy rules */
  rulesVersion?: string | null;
  units: Unit[];
  /** Sub-phases this army never uses (e.g. Undead skip Rally). */
  skipPhases: SubPhaseId[];
}
// ─── Combat and step panels ────────────────────────────────────────────────────
// What the builders in combat/rules/combat-data.js and shooting/views/shooting.js hand
// to the renderers. Values come from profiles, so most are strings ("4",
// "?" when unknown, "-" for none).

/** A weapon line's markers (AB(n), S+1) and rules (Magical, Poisoned Attacks) */
export interface WeaponTags {
  /** Markers shown on the weapon line ("AB(1)", "S+1"). */
  markers: string[];
  /** Rules shown underneath, each a link with its icon ("Magical Attacks"). */
  rules: string[];
}

/**
 * One fighting profile of a unit: its rank and file (or rider), a champion,
 * a crew member (or a crewed unit's beast), or its mount
 */
export type Fighter =
  | {
      role: "rider";
      /** Named on the card only beside its champions; with any extra
       * attacks in `a`, e.g. "2+1" */
      name: string | null;
      /** How many, when the list counts them (a cohort's 11 Warriors) */
      count?: number;
      i: string;
      ws: string;
      s: string;
      a: string;
      weapons: (CombatWeapon | ResolvedWeapon)[];
    }
  | ({ role: "champion" } & ChampionProfile)
  | ({ role: "crew" } & CrewProfile)
  | {
      role: "mount";
      name: string | null;
      i: any;
      ws: any;
      s: any;
      a: any;
      weapons: (CombatWeapon | ResolvedWeapon)[];
      armourBane: number | null;
    };

/** What a unit carries into combat, shown on its card */
export interface CombatKit {
  combatRules: string[];
  /** Items listed by name (not banners, single-use items or those shown elsewhere) */
  itemNames: string[];
  bannerNames: string[];
  bannerLabels: Record<string, string>;
  singleUseItems: ResolvedMagicItem[];
}

/** A unit's fighting body, as its mount or crew makes it */
export interface CombatBody {
  /** The mount shown beside its name (a ridden monster or a mount that fights) */
  mount: string | null;
  t: string;
  w: string;
  /** Its fastest Initiative, rider or mount (cards are sorted by it) */
  iNum: number;
  stomp: string | null;
  impactHits: string | null;
  /** The Strength of those hits: the mount's or vehicle's, else the model's */
  impactS?: string | null;
  stompS?: string | null;
  /** Its troop type's rule for them: Thunderstomp, Scythed Wheels */
  troopHits: {
    rule: string;
    impactAp?: string;
    stompAp?: string;
    note?: string;
  } | null;
}

/** Someone fighting alongside a unit's models: chariot crew, a beast. */
export interface CrewProfile {
  name: string;
  i: string | number;
  ws: string | number;
  s: string | number;
  a: string | number;
  weapons: (CombatWeapon | ResolvedWeapon)[];
  /** It draws the chariot (Chaos Steeds): no rule for the crew's weapons */
  beast?: boolean;
}

/** A champion (Lordling, Herald…) on a unit's combat card. */
export interface ChampionProfile {
  name: string;
  i: string;
  ws: string;
  s: string;
  a: string;
  weapons: (CombatWeapon | ResolvedWeapon)[];
  /** How many models have this profile, when a list counts them (2
   * Packmasters) */
  count?: number;
  /** Markers for the champion's own magic weapon; null if they use the unit's. */
  tags: WeaponTags | null;
}

/**
 * A spell cast as a Bound spell (an item's or a rule's): a lore spell by
 * name, or its own name, type, Casting Value, range and effect
 */
export interface BoundSpell {
  spell?: string;
  name?: string;
  type?: SpellType;
  cv?: string;
  range?: string;
  effect?: string;
  /** How long an enchantment lasts */
  lasts?: import("./data/types").SpellDuration;
  /** Anything else to know (single use, a cost) */
  note?: string;
  powerLevel?: number;
}

/** A unit's state this game, for scoring (src/core/rules/casualties.js). */
export interface UnitStatus {
  fleeing?: boolean;
  /** Destroyed or fled off the battlefield */
  destroyed?: boolean;
  /** Its standard taken as a trophy */
  standardLost?: boolean;
}
// ─── The turn (phases.js) ──────────────────────────────────────────────────────

/** A step of your turn ("Declare Charges & Charge Reactions"). */
export interface Step {
  id: SubPhaseId;
  name: string;
  /** Rules Summary lines; "•" starts a sub-point. */
  rules: string[];
  /** A rule shown above everything else on the step, always visible. */
  pinnedRule?: string;
  /** Your turn: the panels it shows, in order (src/steps/views/panels.js) */
  panels?: { id: PanelId; when?: PanelWhen }[];
  /** Shown only when one of these holds (no empty step) */
  shownWhen?: PanelWhen;
}

/** A panel a step can show: src/steps/views/panels.js */
export type PanelId =
  | "special-features"
  | "start-of-turn-rolls"
  | "command-abilities"
  | "spells"
  | "missiles-and-vortices"
  | "conveyance"
  | "rally-leadership"
  | "charge"
  | "random-movers"
  | "flee"
  | "movement-stats"
  | "shooting"
  | "reserve-move"
  | "combat-weapons"
  | "army-status"
  | "losses"
  | "pledges"
  | "scoring"
  | "units"
  | "units-regrowing-wounds";

/** When a panel or step shows: when any of these holds */
export interface PanelWhen {
  /** a unit has a rule with this field (Rallying Cry: rallyLeadership) */
  unitsWithField?: keyof SpecialRule;
  /** a scenario option is on */
  scenario?: "specialFeatures";
  /** a unit has special rules at the step this round */
  stepRules?: true;
  /** a unit has a Command buff (its rule's or its item's) */
  commandBuffs?: true;
  /** a unit has an item used at the step */
  items?: true;
}

/** A phase of the turn (Strategy, Movement…) and its steps. */
export interface Phase {
  id: PhaseId;
  name: string;
  /** Theme colour name, e.g. "wh-phase-combat". */
  colour: string;
  subPhases: Step[];
}
