/** Types for src/fight/: one round of combat, played many times */

/** A D6: 1 to 6 */
export type Dice = () => number;

/** A unit's front rank: models wide, and a base's width in mm if known */
export interface Front {
  width: number;
  base: number | null;
}

/** A Ward save, and what it's against when not everything */
export interface Ward {
  base: number;
  /** Better against Strength 5 or more ("6+ (5+ vs S5+)") */
  vsStrong?: number;
  /** Only against wounds that aren't magical, or are Flaming */
  only?: "non-magical" | "flaming" | "magical or flaming";
}

/** One weapon's attacks, by each model of a squad */
export interface Strike {
  name: string;
  i: number;
  /** null: it hits automatically */
  ws: number | null;
  s: number;
  /** 2 for "-2" */
  ap: number;
  /** As rolled: "3", "D6+1" */
  attacks: string;
  /** Not made by a model out of base contact, which has one attack only */
  contactOnly?: true;
  /** The rank behind makes supporting attacks with it */
  supports?: true;
  rerollHits?: Reroll;
  rerollWounds?: Reroll;
  poisoned?: true;
  magical?: true;
  flaming?: true;
  /** What a high natural roll To Wound does */
  onSix?: OnSix[];
  /** Wounds each unsaved wound causes: "2", "D3" */
  multiply?: string;
  /** A natural roll that always wounds (Slayer: 4) */
  woundsOn?: number;
}

export type Reroll = "failed" | "ones";

/** What a natural 6 To Wound does, or a lower roll it names */
export interface OnSix {
  from?: number;
  /** Its AP is this much better */
  ap?: number;
  /** Troop types that get no armour save or Regeneration from it */
  noArmour?: string[];
  /** ...and lose every Wound they have left */
  slays?: true;
}

/** Hits made automatically: Impact Hits, Stomp Attacks */
export interface Hits extends Pick<
  Strike,
  "s" | "ap" | "magical" | "flaming" | "onSix" | "woundsOn"
> {
  hits: string;
}

/** Models alike, fighting as one: rank and file, a champion, a character */
export interface Squad {
  name: string;
  kind: "unit" | "champion" | "character";
  models: number;
  /** In the fighting rank, and of those in base contact */
  front: number;
  contact: number;
  /** Behind them, able to make supporting attacks */
  support?: number;
  t: number;
  /** Wounds each */
  w: number;
  ws: number;
  ld: number;
  /** Armour value: 7 for none */
  as: number;
  ward: Ward | null;
  regen: number | null;
  /** No Regeneration from Flaming Attacks */
  flammable?: true;
  troopTypes: string[];
  unitStrength: number;
  /** Combat result it brings while it lives: a standard, a banner */
  bonus: number;
  strikes: Strike[];
  impact: Hits | null;
  stomp: Hits | null;
  /** It fights the enemy's duellist, and no one else */
  duels?: true;
  /** It refused a challenge: it neither fights nor helps */
  retired?: true;
}

/** One side of a fight: a unit and the characters with it */
export interface Side {
  name: string;
  squads: Squad[];
  /** Inches it moved to charge (3: that or more); 0: it didn't */
  charged: 0 | 1 | 2 | 3;
  /** Its Rank Bonus with this many models lost */
  rankBonus: number[];
  /** +1 at Unit Strength 10 or more */
  closeOrder: boolean;
  /** +1 when its side has the higher Unit Strength */
  massed: boolean;
  musician: boolean;
  /** The Battle Standard is near: a Break test may be rolled again */
  reroll: boolean;
  /** The General is near: his Leadership */
  generalLd: number | null;
  /** Its charge takes the enemy's Rank Bonus (First Charge) */
  disrupts?: true;
  /** It adds its Rank Bonus to its Leadership (Warband) */
  warband?: true;
  /** It takes no Break test: it gives ground, or falls back */
  holds?: "unbreakable" | "stubborn";
  /** It gives ground in place of falling back */
  shieldwall?: true;
  /** It loses a Wound for each point it lost by */
  unstable?: true;
  /** It tests Leadership when it loses, or loses Wounds */
  instability?: true;
  /** Fewer Wounds lost to either */
  steadies?: number;
  fear?: true;
  terror?: true;
  /** It passes Fear tests (Immune to Psychology) */
  fearless?: true;
  /** It re-rolls a failed Leadership test */
  veteran?: true;
}

export type Outcome = "breaks" | "falls back" | "gives ground" | "destroyed";

/** One round, played */
export interface Bout {
  /** Wounds each side dealt */
  wounds: [number, number];
  score: [number, number];
  winner: 0 | 1 | null;
  /** What became of the loser */
  outcome: Outcome | null;
}
