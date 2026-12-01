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

/**
 * What a troop type does to its Impact Hits and Stomp Attacks (rulebook,
 * Troop Types in Detail): a behemoth's stomps (Thunderstomp) and a heavy
 * chariot's impact hits (Scythed Wheels) are AP -2
 * @type {Record<string, { rule: string, impactAp?: string, stompAp?: string, note?: string }>}
 */
export const TROOP_TYPE_HITS = {
  Be: { rule: "Thunderstomp", stompAp: "-2", note: "not vs monsters" },
  HCh: { rule: "Scythed Wheels", impactAp: "-2" },
};
