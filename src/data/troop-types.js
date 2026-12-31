/**
 * The troop types (rulebook, Troop Types, p.105, and Troop Types in
 * Detail): one entry per type, everything the app needs to know about it
 */

/**
 * @typedef {object} TroopTypeEntry
 * @property {string} name - the rulebook's name
 * @property {number | "W"} unitStrength - per model; "W": its starting Wounds
 * @property {{ perRank: number, max: number } | null} rankBonus - models a
 *   rank needs to count, and the most Rank Bonus; null: none
 * @property {"infantry" | "cavalry" | "chariot" | "monster" | "war-machine" | "swarm"} group
 * @property {true} [massedInfantry] - +1 combat result for the side with the
 *   higher Unit Strength (Massed Infantry)
 * @property {true} [pressOfBattle] - two fighting ranks, except in a turn it
 *   charged (Press of Battle)
 * @property {true} [parry] - better armour with hand weapon and shield (Parry)
 * @property {true} [undisciplined] - no use of the General's Leadership or
 *   the Battle Standard (Undisciplined)
 * @property {true} [separateRider] - rider and mount are separate models
 *   (rules for the rider only, like Elven Reflexes)
 * @property {string} [joiningRule] - the universal rule that limits joining:
 *   Lumbering models can't join or be joined; a Clumsy or Churning Wheels
 *   unit only by a character with that rule too
 * @property {{ rule: string, impactAp?: string, stompAp?: string, note?: string }} [hits]
 *   - what the type does to its Impact Hits and Stomp Attacks
 */

/** @type {Record<Exclude<import("../types").TroopType, "Ch" | "NCh">, TroopTypeEntry>} */
export const TROOP_TYPES = {
  RI: {
    name: "Regular Infantry",
    unitStrength: 1,
    rankBonus: { perRank: 5, max: 2 },
    group: "infantry",
    massedInfantry: true,
    pressOfBattle: true,
    parry: true,
  },
  HI: {
    name: "Heavy Infantry",
    unitStrength: 1,
    rankBonus: { perRank: 4, max: 2 },
    group: "infantry",
    massedInfantry: true,
    pressOfBattle: true,
    parry: true,
  },
  MI: {
    name: "Monstrous Infantry",
    unitStrength: 3,
    rankBonus: { perRank: 3, max: 2 },
    group: "infantry",
    joiningRule: "clumsy",
  },
  Sw: {
    name: "Swarms",
    unitStrength: 3,
    rankBonus: null,
    group: "swarm",
    undisciplined: true,
  },
  LC: {
    name: "Light Cavalry",
    unitStrength: 2,
    rankBonus: { perRank: 5, max: 1 },
    group: "cavalry",
    separateRider: true,
  },
  HC: {
    name: "Heavy Cavalry",
    unitStrength: 2,
    rankBonus: { perRank: 4, max: 1 },
    group: "cavalry",
    separateRider: true,
  },
  MCa: {
    name: "Monstrous Cavalry",
    unitStrength: 3,
    rankBonus: { perRank: 3, max: 1 },
    group: "cavalry",
    separateRider: true,
    joiningRule: "clumsy",
  },
  // cavalry (Troop Types in Detail), with no rider
  WB: {
    name: "War Beasts",
    unitStrength: 1,
    rankBonus: { perRank: 5, max: 1 },
    group: "cavalry",
    undisciplined: true,
  },
  LCh: {
    name: "Light Chariots",
    unitStrength: 3,
    rankBonus: { perRank: 3, max: 1 },
    group: "chariot",
    joiningRule: "churning wheels",
  },
  HCh: {
    name: "Heavy Chariots",
    unitStrength: 5,
    rankBonus: null,
    group: "chariot",
    joiningRule: "lumbering",
    hits: { rule: "Scythed Wheels", impactAp: "-2" },
  },
  MCr: {
    name: "Monstrous Creatures",
    unitStrength: "W",
    rankBonus: null,
    group: "monster",
    joiningRule: "lumbering",
  },
  Be: {
    name: "Behemoths",
    unitStrength: "W",
    rankBonus: null,
    group: "monster",
    joiningRule: "lumbering",
    hits: { rule: "Thunderstomp", stompAp: "-2", note: "not vs monsters" },
  },
  WM: {
    name: "War Machines",
    unitStrength: "W",
    rankBonus: null,
    group: "war-machine",
  },
};

/** Character markers in a troopType list: not the troop type itself */
export const CHARACTER_MARKERS = new Set(["Ch", "NCh"]);

/**
 * A model's troop type from its troopType list, without the character
 * marker
 * @param {string[] | null | undefined} types
 * @returns {string | null}
 */
export const troopTypeIn = (types) =>
  (types ?? []).find((t) => !CHARACTER_MARKERS.has(t)) ?? null;

/**
 * A troop type's entry, if it is one
 * @param {string | null | undefined} type
 * @returns {TroopTypeEntry | null}
 */
export const troopTypeEntry = (type) =>
  /** @type {Record<string, TroopTypeEntry>} */ (TROOP_TYPES)[type ?? ""] ??
  null;
