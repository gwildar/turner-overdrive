/**
 * Shared types for Turner Overdrive.
 *
 * The app is plain JavaScript; these types are used by `tsc --noEmit`
 * (`npm run typecheck`) via JSDoc annotations, e.g.
 *   /** @type {import("../types").SpecialRule[]} *\/
 * Nothing here is compiled or shipped.
 */

// ─── Phases ──────────────────────────────────────────────────────────────────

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

// ─── Shared value formats ────────────────────────────────────────────────────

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

// ─── Special rules (src/data/special-rules/, supplements) ───────────────────

export interface RulePhase {
  subPhaseId: RulePhaseId;
  /** What it does at this step; the rule's description when left out. */
  description?: string;
  yourTurnOnly?: boolean;
  opponentOnly?: boolean;
  /** Only shown from this round onwards. */
  fromRound?: number;
  /** Only on units that can shoot (a shooting weapon or a breath attack):
   * Poisoned Attacks at Shoot means nothing to Doomfire Warlocks. */
  shootersOnly?: boolean;
  /** Only while one of the unit's companions is left: Spectral Hounds
   *  means nothing once Orion's last Hound is gone. */
  whileCompanions?: boolean;
  /** Left out while this Start of Turn roll is recorded on the unit: the
   *  Green Knight that stays asleep needs no placing. */
  unlessRecorded?: string;
  table?: RulesTable;
}

/**
 * A rules table: a roll, its result and that result's effect (a Giant's
 * attacks, a misfire, a miscast). Drawn by renderRulesTable.
 */
export interface RulesTable {
  name?: string;
  /** Heads the roll column ("D6", "2D6"); none: no roll column */
  dice?: string;
  /** The result column's heading; "Result" by default */
  resultLabel?: string;
  /** The effect column's heading; "Effect" by default */
  effectLabel?: string;
  rows: { roll?: string; result: string; effect?: string }[];
}

/**
 * An army rule on joining. Each list names rule ids, magic items (an Elven
 * Honour), "general" or a unit ("slayers").
 */
export interface JoinRules {
  /** A character with it only joins units that are one of these (Zealot) */
  joinsOnly?: string[];
  /** A character with it can't join units that are one of these (a vow: peasants) */
  joinsNot?: string[];
  /** A unit with it only takes characters that are one of these (Sons of Caledor) */
  joinedOnlyBy?: string[];
  /** A unit with it doesn't take characters that are one of these */
  joinedNotBy?: string[];
  /** A character with it may join these whatever their rules (Ungrim and Slayers) */
  mayJoin?: string[];
  /** A unit with it takes these characters and no others, whatever their rules (Fanatical Zeal) */
  admits?: string[];
  /** Rules a model with it no longer has (the Grail Vow replaces the Knight's Vow) */
  replaces?: string[];
  /** A character in a group only joins units of the same one, or none */
  group?: "mark" | "alignment";
  /** In its group but goes with any (Mark of Chaos Undivided) */
  wildcard?: boolean;
}

export interface SpecialRule {
  /** What the rule's bracketed number is: "Magic Resistance (-2)" is a
   *  Magic Resistance (mr) of -2; "Armoured Hide (1)" improves armour by 1 */
  param?: "mr" | "armouredHide";
  /** Its chip's icon, so it doesn't stand out by colour alone (red and
   *  orange look alike to many colour-blind players) */
  icon?: string;
  /** Its chip's colour, a Tailwind text class (Terror red) */
  tint?: string;
  /** Easy to forget and costly: its text shows under the chips too */
  mustNotMiss?: true;
  /** A General of these units (by unit key) has no Inspiring Presence
   *  (Worst Among Equals: a Daemon Slayer or Dragon Slayer) */
  notInspiringFor?: string[];
  /** A mount with this rule is this kind (a Howdah) */
  mountKind?: MountKind;
  /** Its units' Leadership shows for rallying on Command (Rallying Cry) */
  rallyLeadership?: true;
  /** Its units have a Reserve Moves step */
  reserveMove?: true;
  /** It regrows Wounds on Command (If One Head Is Severed) */
  regrowsWounds?: true;
  /** How it changes its Wizard's spells (Cursed Coven) */
  spells?: SpellsEffect;
  /** What the rule does, read by code instead of its name */
  causesFear?: true;
  causesTerror?: true;
  immuneToPsychology?: true;
  /** A unit that includes one such model must test to charge */
  impetuous?: true;
  /** The model's attacks are Magical Attacks */
  magicalAttacks?: true;
  /** A vow listed with the combat card's items (The Grail Vow) */
  combatVow?: true;
  /** A mount's charge rule the rider's combat card shows */
  mountChargeRule?: true;
  /** The unit re-rolls natural 1s on Flee rolls */
  fleeRerollOnes?: true;
  /** Its models pray for the Blessing of the Lady */
  prayedBlessing?: true;
  /** A model that never loses the Blessing */
  keepsBlessing?: true;
  /** The rule's ward save holds only with the Blessing */
  wardNeedsBlessing?: true;
  /**
   * About spells, dispelling or miscasts: shown in the Magic panel. true: a
   * caster's own rule (under that unit); "aura": affects Wizards around it.
   */
  magic?: boolean | "aura";
  /** Grants a spell to choose or roll for (shown as text in the Magic panel) */
  grantsSpell?: boolean;
  /** Bound spells the rule lets the unit cast */
  boundSpells?: BoundSpell[];
  /** Lowercase lookup key, matched against rule names in the army file. */
  id: string;
  displayName: string;
  /** Steps the reminder appears on. A bare id uses the rule-level description and flags. */
  phases: (RulePhaseId | RulePhase)[];
  description?: string;
  passive?: boolean;
  yourTurnOnly?: boolean;
  opponentOnly?: boolean;
  /** The rider's or handler's alone, not its mount's or beasts' (Elven Reflexes) */
  riderOnly?: boolean;
  /** On the model's combat card whatever its steps: it changes its attacks (Armour Bane) */
  combatCard?: boolean;
  fromRound?: number;
  aliases?: string[];
  ward?: SaveValue;
  /** The army list gives its Ward save in brackets ("Chaos Armour (5+)") */
  wardInBrackets?: boolean;
  /** Changes to its models' characteristics (Celestial Dragon Guard: +1 WS and Ld, max 10) */
  statMods?: Partial<
    Record<"M" | "WS" | "BS" | "S" | "T" | "W" | "I" | "A" | "Ld", number>
  >;
  chargeMod?: ChargeMod;
  /** Always applied to the armour value (negative = better). Conditional bonuses go in the description. */
  armourMod?: number;
  /** Rule ids this rule also grants (e.g. The Exile's Vow → Stubborn, Veteran). */
  grantsRules?: string[];
  /** Extra attacks shown beside the profile's, e.g. "+D3" (Rune of Khaine) */
  extraAttacks?: string;
  /** Units whose name has this may use the bearer's Ld (Motherly Love: "troll") */
  lendsLdTo?: string;
  /** The army's units with this rule may also use these units' Ld (Oi! Dis Way!: Shamans) */
  ldFromUnits?: string[];
  /** A unit with this rule may use the Ld of a model with one of these (Peasantry: the vows) */
  ldFromRules?: string[];
  /** The Battle Standard's aid is this rule instead of Hold Your Ground (Wight Banner) */
  replacesHoldYourGround?: boolean;
  /**
   * Who may join whom: "both" (a character with it only joins units with
   * it, and vice versa: Loner, Fly), "unit" (a unit with it is only joined
   * by characters with it: Clumsy), "character" (a character with it only
   * joins units with it: Peasantry), "none" (never joins or is joined:
   * Lumbering)
   */
  joining?: "both" | "unit" | "character" | "none";
  /** Army rules on who may join whom: see JoinRules */
  joinRules?: JoinRules;
  /** The formation this rule lets a unit adopt (Close Order: "close-order") */
  formation?: "close-order" | "open-order" | "skirmish" | "lance";
  /** Changes Look Out, Sir! for a character joined to the unit (or with the rule) */
  lookOutSir?: LookOutSirMod;
  /** A single non-magical hand weapon becomes this weapon (Ensorcelled Weapons) */
  handWeaponBecomes?: string;
}

/** A rule's change to Look Out, Sir! (Look-out Gnoblar, Protect Da Boss) */
export interface LookOutSirMod {
  /** Rank and file models needed, instead of 5 */
  minRankAndFile?: number;
  /** A failed roll may be re-rolled: once per turn, or with this many rank and file */
  reroll?: { oncePerTurn?: boolean; minRankAndFile?: number };
}

/** Whether a joined character may use Look Out, Sir! now */
export interface LookOutSir {
  can: boolean;
  /** Rank and file models needed */
  need: number;
  /** Why it can't, when it can't */
  reason: string | null;
  reroll: "once-per-turn" | "always" | null;
}

// ─── Magic items (src/data/magic-items/, supplements) ───────────────────────

export type MagicItemType =
  | "weapon"
  | "armour"
  | "talisman"
  | "arcane-item"
  | "enchanted-item"
  | "banner"
  | "standard"
  | "virtue"
  /** A Bretonnian Pledge of Honour (Questing Host) */
  | "pledge";

export interface WeaponProfile {
  name: string;
  s: string;
  ap: string;
  rules: string[];
  /** Text that isn't a rule, shown as written */
  notes?: string[];
  attacks?: string | null;
}

export interface MagicItem {
  name: string;
  /** A missile weapon's range, when it has no `ranged` profile ('30"') */
  range?: string;
  /** Its Command buff changes how a unit moves (Storm Banner) */
  moves?: true;
  /** How it changes its Wizard's spells (Lore Familiar) */
  spells?: SpellsEffect;
  /** Its bearer's unit re-rolls natural 1s on Flee rolls */
  fleeRerollOnes?: true;
  /** Who its bearer may join (the Virtue of Empathy: peasants) */
  joinRules?: JoinRules;
  /** Other names lists use for it ("Blessings of the Oak") */
  aliases?: string[];
  type: MagicItemType;
  points: number;
  effect: string;
  phases: (PhaseId | "passive")[];
  subPhases?: SubPhaseId[];
  yourTurnOnly?: boolean;
  opponentOnly?: boolean;
  /**
   * Rules the item's holder gains, listed with its special rules (unlike
   * grantsRules, not applied to the whole unit's weapons on combat cards)
   */
  gainsRules?: string[];
  /** A single-use ward against one wound (Charmed Shield), shown with the item */
  singleUseWard?: string;
  /** Its Magic Resistance adds up with copies of it (Obsidian Lodestone) */
  mrStacks?: boolean;
  /** Phases where it only matters on your turn (a charge item that also fights) */
  yourTurnPhases?: PhaseId[];
  /**
   * A spell the bearer can cast as a Bound spell: a lore spell by name, or
   * the item's own (name, type, Casting Value, range)
   */
  boundSpell?: BoundSpell;
  extremely?: boolean;
  singleUse?: boolean;
  maxPerModel?: number;
  /** Short label shown next to a banner, e.g. "+1 Combat Res". */
  label?: string;
  // Weapon stats
  /** A lance: used only on the turn its wielder charged, a hand weapon otherwise */
  chargeOnly?: boolean;
  /** A Dwarf rune, inscribed on a weapon: a Weapon rune (hand or great weapon) or an Engineers' rune (crossbow or handgun) */
  rune?: "weapon" | "engineer";
  /** What a rune does to the weapon it's on, for each one inscribed */
  runeMod?: { s?: number; ap?: number; rules?: string[]; notes?: string[] };
  /** Changes to its wielder's characteristics, for each one (Rune of Fury: +1 A) */
  statMods?: Partial<
    Record<"M" | "WS" | "BS" | "S" | "T" | "W" | "I" | "A" | "Ld", number>
  >;
  /** Its shooting profile, when it also fights in combat or its text holds it (Lifetaker: 24", S3, AP -1) */
  ranged?: {
    range: string;
    s: string;
    ap: string;
    rules?: string[];
    notes?: string[];
  };
  s?: string;
  ap?: string;
  attacks?: string;
  reservedAttacks?: number;
  /** A weapon's rules (names only) and notes, for its weapon line; its
   * effect stays for the item sheet */
  rules?: string[];
  notes?: string[];
  /** Multi-profile weapons (each profile becomes its own weapon row). */
  profiles?: WeaponProfile[];
  // Effects the app computes with
  ward?: SaveValue;
  regen?: SaveValue;
  mr?: number;
  armourBase?: number;
  armourMod?: number;
  armourBane?: number;
  apMod?: number;
  /** e.g. "+1" or "+1 when charging". */
  strengthMod?: string;
  impactHits?: string;
  combatResBonus?: number;
  chargeMod?: ChargeMod;
  grantsRules?: string[];
  removesRules?: string[];
}

// ─── Weapons (src/data/weapons.js) ──────────────────────────────────────────

export interface CombatWeapon {
  /** Used only on the turn its wielder charged (a lance) */
  chargeOnly?: boolean;
  name: string;
  /** "S", "S+1", "S-1" or a fixed value such as "4". */
  s: string;
  ap: string;
  rules: string[];
  /** Text that isn't a rule, shown as written */
  notes?: string[];
  /** Items on it: a runic weapon's runes */
  items?: string[];
  attacks?: string | null;
  /** Attacks that must be made with this weapon (split from the model's A). */
  reservedAttacks?: number | null;
  /** "wounds": as many attacks as the model has Wounds left (Serrated Maws). */
  attacksFrom?: "wounds";
  /** Attacks on top of the model's own, made with this weapon (Troll Vomit: 1) */
  bonusAttacks?: number | string;
  /** Hits automatically: no roll To Hit, so no WS */
  autoHit?: boolean;
  range?: string;
  /** Read from its rules at import (withRuleFlags): shown as tags */
  magicalAttacks?: boolean;
  poisonedAttacks?: boolean;
  /** The rules its line shows: not those its tags or A already show */
  lineRules?: string[];
  /** Attacks the model may make with it instead (Goring Horns: one); the rest keep the full count */
  optionalAttacks?: number;
  /** One of a weapon's profiles (a polearm's): the weapon it's from */
  choiceOf?: string;
  /** Its profiles, each a row; the unit chooses one (a polearm) */
  profiles?: {
    name: string;
    s: string;
    ap?: string;
    /** Its own extra Attacks (a Great Blade's Scything Blow: "+2D3") */
    attacks?: string;
    rules?: string[];
    notes?: string[];
  }[];
  /** What's different in a given army's list ("lizardmen": a Carnosaur's) */
  byArmy?: Record<string, Partial<CombatWeapon>>;
}

export interface RangedWeapon {
  name: string;
  range: string;
  s: string;
  ap: string;
  rules: string[];
  /** Text that isn't a rule, shown as written */
  notes?: string[];
  /** Templates and the like — no BS shown. */
  noBS?: boolean;
  /** Key into MISFIRE_TABLES. */
  misfireTable?: string;
  /** RANGED_WEAPONS keys for alternative profiles (e.g. grapeshot). */
  altProfiles?: string[];
}

/** A misfire table: a rules table with its name and dice */
export type MisfireTable = RulesTable & { name: string; dice: string };

// ─── Unit profiles (src/data/units/, supplements) ───────────────────────────

/**
 * One stat line. Characteristic values are strings because the data uses
 * "-" (none) and "(+1)" (mount bonus to the rider) as well as numbers.
 */
export interface UnitProfile {
  Name: string;
  /** The list gives each model its own kit, named in brackets ("Dragonblade (Prince Ulther)") */
  perModelKit?: boolean;
  M: string;
  WS: string;
  BS: string;
  S: string;
  T: string;
  W: string;
  I: string;
  A: string;
  Ld: string;
  rules?: string[];
  equipment?: string[];
  troopType?: TroopType[];
  /** Lore keys this caster can choose from. */
  magic?: string[];
  optionalRules?: string[];
  /** Combat weapon keys (crewed units). */
  weapons?: string[];
  /** Armour save from the model's own equipment, as a number (6 = 6+). */
  as?: number;
  /** Natural armour value for vehicles and monsters, e.g. "4". */
  AS?: string;
  armourMod?: number;
  crewed?: boolean;
  /** A model that fights beside the first in its own row (Orion's Hounds) */
  companion?: boolean;
  /** How many companion models of this profile (2 Hounds of Orion) */
  count?: number;
  /** The companions' name on the casualty stepper ("Hounds") */
  lossLabel?: string;
  Fly?: string;
  Regen?: string;
  "Magic-Res"?: string;
  "Impact-Hits"?: string;
  Stomps?: string;
  /** Toughness/Wounds this model adds to a character riding it ("(+1)"), when its own profile shows plain T/W. */
  mountT?: string;
  mountW?: string;
  /** Places its base fills in a unit it joins (Cauldron of Blood, Screaming Bell) */
  footprint?: Footprint;
  /** Units it may join though Lumbering (unit keys: "clanrats") */
  joins?: string[];
}

/** Places a big base fills in a unit's ranks: files wide, ranks deep */
export interface Footprint {
  files: number;
  ranks: number;
}

/**
 * A unit's profiles: either a plain list, or shared fields plus per-line
 * overrides (each stat line is `{ ...shared, ...line }`).
 */
export type UnitEntry =
  | UnitProfile[]
  | {
      shared: Partial<UnitProfile>;
      stats: Partial<UnitProfile>[];
      /** Other ids a list gives it (Old World Builder's "steam-tank") */
      aliases?: string[];
    };

// ─── Spells (src/data/spells.js) ────────────────────────────────────────────

export interface Spell {
  /** "S" for signature spells, otherwise 1–6. */
  num: "S" | number;
  name: string;
  type: SpellType;
  cv: string;
  range: string;
  /** Blast template size the spell places (3" or 5"), if any */
  template?: 3 | 5;
}

export interface Lore {
  name: string;
  spells: Spell[];
  faction?: string;
  signatureOnly?: boolean;
  /** Bound spells: always known, no selection. */
  bound?: boolean;
}

// ─── Army compositions (src/data/army-compositions.js) ─────────────────────

export interface DeploymentCard {
  title: string;
  colour: string;
  description: string;
  items: string[];
}

/**
 * A rule an Army of Infamy gives to units: those whose id starts with one
 * of unitIds, that have withRule, the General, every unit, units of a troop
 * type (or riding one), or units riding a mount
 */
export interface CompositionRule {
  /** The rule's name, as a list would write it ("Impact Hits (1)") */
  rule?: string;
  unitIds?: string[];
  withRule?: string;
  general?: boolean;
  all?: boolean;
  troopTypes?: ("cavalry" | "chariot")[];
  /** A mount's name, or part of it ("war boar") */
  withMount?: string;
  /** Units with a shooting weapon whose name matches (a regex: "handgun|pistol") */
  withShooting?: string;
  /** Rule ids taken away from those units instead (Solitary Fighters) */
  removes?: string[];
}

export interface ArmyComposition {
  name: string;
  /** Rules the composition gives (or takes away from) some of its units */
  rules: CompositionRule[];
  deploymentCards?: DeploymentCard[];
  /** Lore keys swapped for this composition (the v1.5 lores for Renegade armies). */
  loreRemaps?: Record<string, string>;
}

// ─── Supplements (src/data/supplements/) ────────────────────────────────────

export interface Supplement {
  units?: Record<string, UnitEntry>;
  specialRules?: SpecialRule[];
  magicItems?: MagicItem[];
  spells?: Record<string, Lore>;
  ranged_weapons?: Record<string, RangedWeapon>;
  combat_weapons?: Record<string, CombatWeapon>;
}

// ─── Old World Builder export (.owb.json) ──────────────────────────────────

/** An option, piece of kit or mount in an Old World Builder list: on if active */
export interface OwbOption {
  name_en?: string;
  active?: boolean | null;
  points?: number;
  /** Its points are for each model */
  perModel?: boolean;
  /** Taken this many times (its points each time), whether or not active */
  stackableCount?: number;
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

// ─── Parsed army (built by src/parsers/from-owb.js) ─────────────────────────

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
export type ResolvedRule = Omit<SpecialRule, "id"> & { id: string | null };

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
  /** Its profiles, each a row; the unit chooses one (a polearm) */
  profiles?: { name: string; s: string; ap?: string; rules?: string[] }[];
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
};

/** A crew member riding a mount (e.g. a chariot's charioteers). */
export interface MountCrew {
  name: string;
  i: string;
  ws: string;
  bs: string;
  s: string;
  a: string;
  equipment: string[];
}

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
  crew: MountCrew[] | null;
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
  /** Spells known in all, whatever the Level (Cursed Coven) */
  count?: number;
  /** Spells chosen freely, not rolled (Lore Familiar) */
  free?: true;
  /** Spells from every lore it has at once (Arcane Familiar) */
  allLores?: true;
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
  /** Arcane Familiar: choose from all lores. */
  multiLore: boolean;
  /** Wizarding Hat: one spell from any lore, plus any signature spell. */
  wizardingHat: boolean;
  /** Cursed Coven: only one spell. */
  maxSpells: number | null;
  /** Spells items add beyond the Level of Wizardry. */
  extraSpells: number;
  /** Most spells it may know; set once its Level is known, null if unknown. */
  spellLimit: number | null;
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
  shootingWeapons: ResolvedShootingWeapon[];
  /** The weapons and armour the list gives it, a piece each ("Thrusting spears") */
  kit?: string[];
  magicItems: ResolvedMagicItem[];
  specialRules: ResolvedRule[];
  mount: Mount | null;
  /** e.g. "4+", or null for no save. */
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
  /** Core lore chosen on the spell selection screen. */
  activeLore: string | null;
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
  /** Special rules as listed (one entry may hold several, comma-separated) */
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
  units: Unit[];
  /** Sub-phases this army never uses (e.g. Undead skip Rally). */
  skipPhases: SubPhaseId[];
}

// ─── Combat and step panels ────────────────────────────────────────────────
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

/** An item's +S that only applies sometimes ("+1 on the charge"). */
export interface ConditionalStrengthMod {
  /** "+1" */
  numeric: string;
  /** "on the charge" */
  condition: string;
  /** The item it comes from. */
  source: string;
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
}

/** A champion (Lordling, Herald…) on a unit's combat card. */
export interface ChampionProfile {
  name: string;
  i: string;
  ws: string;
  s: string;
  a: string;
  weapons: (CombatWeapon | ResolvedWeapon)[];
  /** Markers for the champion's own magic weapon; null if they use the unit's. */
  tags: WeaponTags | null;
}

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

/** A character who has joined a unit, as a section of its combat card. */
export interface JoinedCharacterProfile {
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
  /** The Blessing of the Lady's toggle (earned: Exiles) */
  blessing?: BlessingState | null;
  /** Wounds lost this game and the VP they give away */
  casualties?: Casualties;
}

/** One unit's card on the Combat Units panel (buildCombatEntries). */
export interface CombatCard {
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
  /** Set when the card stands for several identical units. */
  merged?: boolean;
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
  /** AP bonus from items, applied to every weapon. */
  apMod: number;
  conditionalStrengthMods: ConditionalStrengthMod[];
  assignedCharProfiles: JoinedCharacterProfile[];
  /** The unit's and its joined characters'. */
  unitStrength: number;
  detachments: DetachmentProfile[];
}

/** A unit's row in the Break Test / Rally leadership list. */
export interface LeadershipRow {
  id: string;
  name: string;
  customName?: boolean;
  strength: number;
  merged?: boolean;
  /** Highest Ld in the unit, joined characters included. */
  ld: string;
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
  /** Anything else to know (single use, a cost) */
  note?: string;
  powerLevel?: number;
}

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

/** A unit's state this game, for scoring (src/core/rules/casualties.js). */
export interface UnitStatus {
  fleeing?: boolean;
  /** Destroyed or fled off the battlefield */
  destroyed?: boolean;
  /** Its standard taken as a trophy */
  standardLost?: boolean;
}

/** A unit's losses and what they're worth to the opponent. */
export interface Casualties {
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

/** A unit's Blessing of the Lady (src/combat/rules/blessing.js). */
export interface BlessingState {
  /** Has it now */
  has: boolean;
  /** Lost it this game (fled, refused a challenge) */
  lost: boolean;
  /** Exiles: earned during the game, not prayed for (Reclaimed Glory) */
  earned: boolean;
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

/** A unit's static combat result bonus, shown on its combat card. */
export interface StaticCombatResult {
  total: number;
  /** What it's made of, e.g. "Standard +1" */
  bonuses: string[];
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
  merged?: boolean;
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

// ─── Saved in the browser (state.js) ───────────────────────────────────────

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
  /** Use the Disastrous Miscast table instead of the Miscast table. */
  disastrousMiscasts: boolean;
  /** Channelling the Winds of Magic: Wizards have Channelling dice. */
  channelling?: boolean;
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

// ─── The turn (phases.js) ──────────────────────────────────────────────────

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

// ─── Shared blocks: what a panel shows, drawn by src/widgets/ ───────────────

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
  /** A choice: drawn as a dropdown, its value one of these */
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
  label?: string;
  cells: { text: string; tint?: Tint }[];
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
  | { kind: "effects"; effects: import("./state.js").ActiveEffect[] }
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
