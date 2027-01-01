/**
 * Types for src/data/: see src/types.d.ts for how they're used
 */

import type {
  BoundSpell,
  ChargeMod,
  MountKind,
  PhaseId,
  RulePhaseId,
  SaveValue,
  SpellType,
  SubPhaseId,
  TroopType,
} from "../types";

// ─── Special rules (src/data/special-rules/, supplements) ──────────────────────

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
  rows: {
    roll?: string;
    result: string;
    effect?: string;
    reward?: TableReward;
  }[];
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
  /** What it does in the charge odds */
  fight?: Fight;
  /** What it changes on its model for the rest of the game */
  tracks?: Tracks;
  /** What the rule's bracketed number is: "Magic Resistance (-2)" is a
   *  Magic Resistance (mr) of -2; "Armoured Hide (1)" improves armour by 1 */
  param?: "mr" | "armouredHide";
  /** Its chip's icon, so it doesn't stand out by colour alone (red and
   *  orange look alike to many colour-blind players) */
  icon?: string;
  /** Its chip's colour, a Tailwind text class (Terror red) */
  tint?: string;
  /** It acts as its model loses its last Wound ("then"), or from then on, at
   * its steps too ("after"): a destroyed unit still shows it */
  whenSlain?: "then" | "after";
  /** Whoever animates the army has this rule (the General, or its highest
   * Wizard, of those with `withRule`; or whom the list names): once they're
   * slain its undead (`units`, a rule) test Leadership each turn */
  animates?: {
    units: string;
    by: "general" | "wizard";
    withRule?: string;
    named?: string;
  };
  /** Not affected when whoever animates the army is slain (Dark Vitality) */
  ownAnimus?: true;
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
  /** +1 combat result for the side with the higher Unit Strength, as its
   * troop type may give (Monstrous Ranks) */
  massedInfantry?: true;
  /** It can't march, except by flying (Undead, a Steam Tank) */
  noMarch?: true;
  /** It marches near an enemy with no Leadership test (Drilled) */
  marchesFreely?: true;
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
  yourTurnOnly?: boolean;
  opponentOnly?: boolean;
  /** The rider's or handler's alone, not its mount's or beasts' (Elven Reflexes) */
  riderOnly?: boolean;
  /** On the model's combat card whatever its steps: it changes its attacks (Armour Bane) */
  combatCard?: boolean;
  fromRound?: number;
  aliases?: string[];
  ward?: SaveValue;
  /** A mount's, whose ward its rider has too (Altar of Khaine) */
  wardCoversRider?: true;
  /** The Ward save it gives a unit its model joins, one with the rule `to` if named (Altar of Khaine) */
  joinedUnitWard?: { ward: SaveValue; to?: string };
  /** Its models see 90° to the front, though Skirmishers (Dispersed Formation) */
  frontArcOnly?: true;
  /** The army list gives its Ward save in brackets ("Chaos Armour (5+)") */
  wardInBrackets?: boolean;
  /** Changes to its models' characteristics (Celestial Dragon Guard: +1 WS and Ld, max 10) */
  statMods?: Partial<
    Record<"M" | "WS" | "BS" | "S" | "T" | "W" | "I" | "A" | "Ld", number>
  >;
  /** The profiles its statMods and statSets change, by name, in place of
   * its models' (Function Over Form: the war machine, not its crew) */
  statModsOn?: string[];
  /** Its statMods change its mounts' lines too (Kinbands of Cavaroc: +1 M) */
  statModsOnMounts?: true;
  /** A mount's: changes to its own characteristics (Two Heads: +1 A) */
  mountMods?: { a?: number };
  /** Characteristics its models have, whatever their profile's (Campaign
   * Yeomen: WS 3), and Impact Hits and Stomp Attacks (Skullcracker) */
  statSets?: Partial<
    Record<"M" | "WS" | "BS" | "S" | "T" | "W" | "I" | "A" | "Ld", number> &
      Record<"Impact-Hits" | "Stomps", string>
  >;
  chargeMod?: ChargeMod;
  /** Always applied to the armour value (negative = better). Conditional bonuses go in the description. */
  armourMod?: number;
  /** Rule ids this rule also grants (e.g. The Exile's Vow → Stubborn, Veteran). */
  grantsRules?: string[];
  /**
   * Rules it grants only some units: a character, or a unit with a rule (a
   * Knightly Order's Grand Master, Chapter Master and Inner Circle Knights)
   */
  grantsRulesTo?: {
    rules: string[];
    characters?: boolean;
    withRule?: string;
    /** These units, by key (The Sons of Ghorros: a Centigor Herd) */
    units?: string[];
  }[];
  /** Can be used once in a game, by each unit with it, the General alone, or
   *  the army; or each of these can be (Implacable) */
  oncePerGame?: true | "general" | "army" | string[];
  /** What makes the army's characters, or its units, roll on the Gaze of the
   *  Gods table in combat, as their button asks it */
  gazeWhen?: { character?: string; unit?: string };
  /** Units that roll on its table (Chaos Rewards): how many times, and the list option that buys more rolls */
  rewards?: { units: string[]; rolls: number; bought: string };
  /** Rules some of the unit's weapons gain, by weapon name (Flaming Arrows: { Warbow: ["Flaming Attacks"] }) */
  weaponRules?: Record<string, string[]>;
  /** Rules the unit's weapons no longer have (Function Over Form: Move or Shoot) */
  weaponRulesRemoved?: string[];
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
// ─── Magic items (src/data/magic-items/, supplements) ──────────────────────────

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
  /** Most spells it may know of a lore (Wandering Deliberations: one of
   * Lustria) */
  loreLimits?: Record<string, number>;
  /** It also knows every spell of one of these lores (the Cloak of Po Mei:
   * Yin or Yang) */
  knowsOneOf?: string[];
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

/**
 * What a rule, a weapon or a magic item does in the first round of a fight,
 * as the charge odds count it (src/fight/). Without one it's listed as not
 * counted; "none": it changes nothing there, or the card's numbers have it.
 * "param": the number in the rule's brackets
 */
export interface FightEffect {
  /** Only then. "charging 3": it moved 3" or more to charge; "charged": the
   * enemy charged it; "hated": the brackets name the enemy */
  when?: "charging" | "charging 3" | "not charging" | "charged" | "hated";
  /** Only these attacks: the riders' and crew's, the mounts' and beasts',
   * Impact Hits, Stomp Attacks. Impact Hits and Stomps have magical attacks
   * from any rule, and nothing else from one that doesn't name them */
  on?: "rider" | "mount" | "impact" | "stomp";
  with?: "hand weapon" | "mundane weapon";
  /** Added to a characteristic; ap: 1 is 1 better */
  ws?: number;
  s?: number;
  i?: number;
  a?: string;
  ap?: number;
  /** Strike First, Strike Last */
  setI?: 10 | 1;
  rerollHits?: "failed" | "ones";
  rerollWounds?: "failed" | "ones";
  poisoned?: true;
  magical?: true;
  flaming?: true;
  /** A natural 6 To Wound: better AP; or no armour save or Regeneration for
   * these troop types, which it may slay */
  onSix?: { ap?: number | "param"; noArmour?: TroopType[]; slays?: true };
  /** Wounds each unsaved wound causes */
  multiply?: "param";
  /** A natural roll To Wound that always succeeds */
  woundsOn?: number;
  /** Saves it never allows; Regeneration it does */
  noSaves?: "armour" | "armour and ward";
  /** The rank behind makes supporting attacks */
  supports?: true;
  /** The second rank is a fighting rank too (Press of Battle) */
  press?: true;
  /** Weapons it may Parry with, beside a hand weapon and shield */
  parries?: string[];
  /** A weapon's: what of its profile counts only in a turn it charged */
  charging?: ("s" | "ap" | "bane")[];
  /** The unit's: see Side in src/fight/types.d.ts */
  disrupts?: true;
  holds?: "unbreakable" | "stubborn";
  unstable?: true;
  instability?: true;
  steadies?: "param";
  fear?: true;
  terror?: true;
  /** Fear, or Terror for a unit that causes Fear already */
  moreFear?: true;
  fearless?: true;
  rerollFear?: true;
  warband?: true;
  shieldwall?: true;
  flammable?: true;
  /** It has no use of the General's Leadership or the Battle Standard */
  leaderless?: true;
  /** It isn't Undisciplined, though its troop type is */
  disciplined?: true;
}

/** "none": nothing the odds need; "left out": it matters, and they say that
 * they leave it out */
export type Fight = FightEffect | FightEffect[] | "none" | "left out";

export interface MagicItem {
  name: string;
  /** What it does in the charge odds */
  fight?: Fight;
  /** What it changes on its bearer for the rest of the game */
  tracks?: Tracks;
  /** It acts as its bearer loses their last Wound: shown when they're slain */
  whenSlain?: "then";
  /** Has a use to spend, but isn't gone after it (Helm of Courage) */
  oncePerGame?: true;
  /** Its armour value (armourBase) can't be improved: a shield adds nothing */
  armourFixed?: true;
  /** A missile weapon's range, when it has no `ranged` profile ('30"') */
  range?: string;
  /** Its Command buff changes how a unit moves (Storm Banner) */
  moves?: true;
  /** How it changes its Wizard's spells (Lore Familiar) */
  spells?: SpellsEffect;
  /** Lores of Magic its Wizard may also know, by lower-case name
   * (Da Hag's Brew: "lore of troll magic") */
  magic?: string[];
  /** Its bearer's unit marches near an enemy with no Leadership test */
  marchesFreely?: true;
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
  /** Added to its bearer's mount's characteristics, to a maximum of 10
   * (Daemon-Blooded Steed) */
  mountMods?: { m?: number; s?: number; a?: number };
  /** It makes its bearer's own Magic Resistance this much better (Collar of
   * Khorne: -2 is -3) */
  mrBetter?: number;
  /** Phases where it only matters on your turn (a charge item that also fights) */
  yourTurnPhases?: PhaseId[];
  /**
   * A spell the bearer can cast as a Bound spell: a lore spell by name, or
   * the item's own (name, type, Casting Value, range)
   */
  boundSpell?: BoundSpell;
  singleUse?: boolean;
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
  /** Changes only while its bearer is infantry or cavalry, not on a monster
   * or in a chariot (Circlet of Atrazar: +1 T) */
  footOrCavalryStatMods?: Partial<Record<"T", number>>;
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
  /** A combat result bonus that depends on the fight ("+D3", "+1 on a turn
   * it charged"): listed, not counted */
  combatResNote?: string;
  chargeMod?: ChargeMod;
  grantsRules?: string[];
  removesRules?: string[];
}
// ─── Weapons (src/data/weapons.js) ─────────────────────────────────────────────

/** What a weapon does this battle, on a roll of its table (a Darkforged
 * weapon's Infernal Blade: Flaming Attacks) */
export interface WeaponRollEffect {
  /** What it does, in short, as the table shows it */
  effect?: string;
  /** Rules the weapon gains */
  weaponRules?: string[];
  /** Rules its bearer gains */
  bearerRules?: string[];
  /** Its Strength ("S+1") */
  s?: string;
  /** Added to its AP ("-1" improves it by 1) */
  apMod?: number;
}

export interface WeaponRoll extends WeaponRollEffect {
  roll: number;
  name: string;
  effect: string;
  /** What it does instead if its bearer is a Wizard */
  wizard?: WeaponRollEffect;
}

export interface CombatWeapon {
  /** What its notes do in the charge odds */
  fight?: Fight;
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
  /** Its bearer rolls a D6 on this table after deployment, before the
   * first turn: what the weapon does this battle (a Darkforged weapon) */
  rollTable?: WeaponRoll[];
  /** Its profiles, each a row; the unit chooses one (a polearm) */
  profiles?: {
    name: string;
    s: string;
    ap?: string;
    /** Its own extra Attacks (a Great Blade's Scything Blow: "+2D3") */
    attacks?: string;
    rules?: string[];
    notes?: string[];
    fight?: Fight;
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
// ─── Unit profiles (src/data/units/, supplements) ──────────────────────────────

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
  /** The Lores of Magic this caster can choose from, by lower-case name ("battle magic", "lore of the lady"). */
  magic?: string[];
  /** It knows spells from all its lores, not one of them (Ogdruz Swampdigga). */
  allLores?: true;
  /** Special rules the unit's options can give it (Ambushers, The Grail Vow) */
  optionalRules?: string[];
  /** Weapons the unit's options can give it (Drakegun, Ogre pistol), by name */
  optionalWeapons?: string[];
  /** Combat weapon keys (crewed units). */
  weapons?: string[];
  /** Armour save from the model's own equipment, as a number (6 = 6+). */
  as?: number;
  /** Natural armour value for vehicles and monsters, e.g. "4". */
  AS?: string;
  armourMod?: number;
  crewed?: boolean;
  /** There only when the list takes this option (a Stonehorn's Ogre Crew) */
  byOption?: string;
  /** A model that fights beside the first in its own row (Orion's Hounds) */
  companion?: boolean;
  /** The rules each of its options replaces, by the option's rule name and
   * the replaced rules' ids (Chaos Marauders' Skirmishers: Close Order) */
  optionReplaces?: Record<string, string[]>;
  /** The rules, by id, a character has on foot only (an Ogre Tyrant's Impact
   * Hits, on a Stonehorn) */
  lostWhenMounted?: string[];
  /** The models of one of the unit's detachments, not its own (a Beast
   * Pack's Forest Cats): its rules are the detachment's */
  detachment?: true;
  /** How many models of this profile: companions (2 Hounds of Orion), or
   * those a unit always has (a Dragon Company's 2 troopers) */
  count?: number;
  /** The list's counted options that give this profile's models ("Packmaster,
   * Whip" ×1, "Giant Slayers" ×4), as words their names contain. A profile
   * named "(x2)" has that many per model, and the count adds to them (a
   * Third Giant Wolf); else the count is how many there are, none when
   * the list counts none */
  countedBy?: string[];
  /** The unit's smallest size, when a list gives none (Old World Builder
   * leaves Prince Ulther's Dragon Company's empty: it's 4 models) */
  baseModels?: number;
  /** The unit's models are all counted by its list's options (a Tomb
   * Kings cohort's Warriors and Archers): its size is their sum */
  sizeFromCounts?: boolean;
  /** Its counted models are beside the unit's own (Packmasters with Giant
   * Rats), not upgrades of them (Giant Slayers) */
  addsModels?: boolean;
  /** The profile it's one model of, upgraded (a Master Moulder is one of
   * the Packmasters): when the list buys it, that profile has one model
   * fewer, or goes when it's a single model */
  upgradeOf?: string;
  /** Each profile's equipment is its own (a Squig Herd's Herders have hand
   * weapons, its Squigs huge gobs), not the whole unit's */
  profileKit?: boolean;
  /** When the list doesn't count its models, they're the list's unit size
   * (Old World Builder's Squig Herd: its Squigs, the Herders an option) */
  listedModels?: boolean;
  /** The companions' name on the casualty stepper ("Hounds") */
  lossLabel?: string;
  Fly?: string;
  "Impact-Hits"?: string;
  Stomps?: string;
  /** Toughness/Wounds this model adds to a character riding it ("(+1)"), when its own profile shows plain T/W. */
  mountT?: string;
  mountW?: string;
  /** Places its base fills in a unit it joins (Cauldron of Blood, Screaming Bell) */
  footprint?: Footprint;
  /** A mount whose rider sees 90° to the front, though a Skirmisher (Pegasus) */
  frontArcOnly?: true;
  /** Units it may join though Lumbering (unit keys: "clanrats") */
  joins?: string[];
}

/** Places a big base fills in a unit's ranks: files wide, ranks deep */
export interface Footprint {
  files: number;
  ranks: number;
  /** It may join a unit of any size, not only of Unit Strength 10+ */
  anySize?: true;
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
// ─── Spells (src/data/spells.js) ───────────────────────────────────────────────

export interface Spell {
  /** "S" for signature spells, otherwise 1–6. */
  num: "S" | number;
  name: string;
  type: SpellType;
  cv: string;
  range: string;
  /** Blast template size the spell places (3" or 5"), if any */
  template?: 3 | 5;
  /** Only where this lore's differs from the spell's entry in
   * spell-effects.js: another rules version's, or a namesake */
  effect?: string;
  lasts?: SpellDuration;
}

export interface Lore {
  name: string;
  spells: Spell[];
  faction?: string;
  signatureOnly?: boolean;
  /** Bound spells: always known, no selection. */
  bound?: boolean;
  /** A bound lore's Power Level */
  powerLevel?: number;
}
// ─── Army compositions (src/data/army-compositions.js) ─────────────────────────

export interface DeploymentCard {
  title: string;
  colour: string;
  description: string;
  items: string[];
}

/**
 * A rule (or lores) an Army of Infamy gives to units: those whose id starts with one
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
  /** A rule those units may take, not one they all have (Bretonnian Exiles:
   * The Exile's Vow): the list says which took it */
  optional?: boolean;
  /** Lores of Magic those units' Wizards may also know, by lower-case name
   * (Troll Tongue: "lore of troll magic") */
  magic?: string[];
  /** Rule ids a unit with the rule loses: it has the rule in their place
   * (Hunting Packs: Close Order in place of Open Order and Skirmishers) */
  replaces?: string[];
}

export interface ArmyComposition {
  name: string;
  /** Rules the composition gives (or takes away from) some of its units */
  rules: CompositionRule[];
  deploymentCards?: DeploymentCard[];
  /** Lore keys swapped for this composition (the v1.5 lores for Renegade armies). */
  loreRemaps?: Record<string, string>;
}
// ─── Supplements (src/data/supplements/) ───────────────────────────────────────

export interface Supplement {
  units?: Record<string, UnitEntry>;
  specialRules?: SpecialRule[];
  magicItems?: MagicItem[];
  spells?: Record<string, Lore>;
  ranged_weapons?: Record<string, RangedWeapon>;
  combat_weapons?: Record<string, CombatWeapon>;
}

/** What a table row gives the model that rolled it (a Chaos Reward, the Gaze
 * of the Gods) */
export interface TableReward {
  statMods?: Partial<
    Record<"M" | "WS" | "BS" | "S" | "T" | "W" | "I" | "A" | "Ld", number>
  >;
  /** Rules gained */
  rules?: string[];
  /** For a rule it already has: -1 Ld, -1 Ld for its Impetuous test alone, or Regeneration improved by 1 */
  again?: "Ld" | "Impetuous test" | "Regeneration";
  /** Needs a D3: added to Attacks, or to its melee weapons' AP */
  d3?: "A" | "AP";
  /** When it ends (else it lasts the game) */
  until?: "next-start";
  /** Can't be taken twice: a second roll of it is re-rolled */
  once?: boolean;
  /** Highest a characteristic may go (Toughness 7) */
  max?: Partial<Record<"T" | "A", number>>;
}

/** What a spell does (src/data/spell-effects.js) */
export interface SpellFacts {
  /** In short, from the rules index text, with the game's letters (S, T,
   * AP, Ld…) */
  effect: string;
  /** How long an enchantment lasts once cast (its Cast control records it).
   * None: it's done at once */
  lasts?: SpellDuration;
  /** The numbers it changes on its unit's card. Not those that depend on a
   * roll or a charge, nor what a card doesn't show: the text says it */
  change?: SpellChange;
  /** It changes how a unit moves: it shows on the Movement and Charge panels */
  moves?: true;
  /** Range Self, but on a unit you pick in Command range (or all, on a
   * high roll) */
  picksUnit?: true;
  /** Range Self, on the caster's unit too (those on every friendly unit in
   * range as well), not the caster alone */
  wholeUnit?: true;
}

/** The turn, your next Start of Turn (or its end), or until dispelled */
export type SpellDuration =
  "turn" | "next-start" | "next-start-end" | "dispelled";

/** What an item or rule changes on its bearer for the rest of the game, each
 * time something happens */
export interface Tracks {
  /** What's counted ("natural 1s to save"), or when it happens (once) */
  label: string;
  /** What each one changes: the bearer's own characteristics, not its mount's */
  change?: Pick<SpellChange, "ws" | "s" | "t" | "i" | "a" | "as">;
  /** Inches added to its Command range */
  commandRange?: number;
  /** Rules it gains: "Terror" */
  rules?: string;
  /** Happens once at most: a button, not a − + */
  once?: true;
  /** One for each Wound lost: it needs no control of its own */
  fromWounds?: true;
  /** Happens when casting: its control is on the Magic panel too */
  casting?: true;
}

/** What a spell in effect, or a tracked item, changes on a unit's card */
export interface SpellChange {
  /** Added to Strength, Attacks, Initiative, Toughness */
  s?: number;
  a?: number;
  i?: number;
  t?: number;
  /** Added to Movement and Leadership (a banner's) */
  m?: number;
  ld?: number;
  /** Added to Weapon Skill, and to an armour save: -1 is 1 better */
  ws?: number;
  as?: number;
  /** Added to its weapons' AP: -1 is 1 better */
  ap?: number;
  /** The highest it may take a characteristic (else 10) */
  max?: number;
  /** A save it gains: the better of this and its own */
  ward?: string;
  regen?: string;
  /** Nothing for a model on a big mount: the spell doesn't name the mount */
  notMonster?: true;
}
