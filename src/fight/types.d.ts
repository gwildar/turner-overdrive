/** Types for src/fight/: one round of combat, played many times */

/** A D6: 1 to 6 */
export type Dice = () => number;

/** A unit's front rank: models wide, and a base's width in mm if known */
export interface Front {
  width: number;
  base: number | null;
}
