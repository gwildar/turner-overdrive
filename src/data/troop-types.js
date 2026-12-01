/**
 * The universal special rule each troop type has that limits joining
 * (rulebook, Troop Types in Detail): Lumbering models can't join or be
 * joined; a Clumsy or Churning Wheels unit can only be joined by a
 * character with that rule too.
 * @type {Record<string, string>} troop type → rule id
 */
export const TROOP_TYPE_JOINING_RULES = {
  Be: "lumbering",
  MCr: "lumbering",
  HCh: "lumbering",
  MI: "clumsy",
  MCa: "clumsy",
  LCh: "churning wheels",
};
