/**
 * Special rules registry.
 * Universal rules (and rules several armies share) live in
 * special-rules/common.js; each army's own rules in special-rules/<army>.js,
 * sorted by the army tow.whfb.app gives for the rule.
 */

import { SUPPLEMENT_RULES } from "./supplements/index.js";
import COMMON from "./special-rules/common.js";
import CHAOS_MARKS from "./special-rules/chaos-marks.js";
import BEASTMEN from "./special-rules/beastmen.js";
import BRETONNIA from "./special-rules/bretonnia.js";
import CHAOS_DWARFS from "./special-rules/chaos-dwarfs.js";
import DAEMONS from "./special-rules/daemons.js";
import DARK_ELVES from "./special-rules/dark-elves.js";
import DWARFS from "./special-rules/dwarfs.js";
import EMPIRE from "./special-rules/empire.js";
import GRAND_CATHAY from "./special-rules/grand-cathay.js";
import GREENSKINS from "./special-rules/greenskins.js";
import HIGH_ELVES from "./special-rules/high-elves.js";
import LIZARDMEN from "./special-rules/lizardmen.js";
import OGRE_KINGDOMS from "./special-rules/ogre-kingdoms.js";
import SKAVEN from "./special-rules/skaven.js";
import TOMB_KINGS from "./special-rules/tomb-kings.js";
import VAMPIRE_COUNTS from "./special-rules/vampire-counts.js";
import WARRIORS_OF_CHAOS from "./special-rules/warriors-of-chaos.js";
import WOOD_ELVES from "./special-rules/wood-elves.js";

// Universal rules first, then each army's own (one file per army; the
// Marks of Chaos are shared by Warriors, Beastmen and Daemons)
export const CORE_RULES = [
  ...COMMON,
  ...CHAOS_MARKS,
  ...BEASTMEN,
  ...BRETONNIA,
  ...CHAOS_DWARFS,
  ...DAEMONS,
  ...DARK_ELVES,
  ...DWARFS,
  ...EMPIRE,
  ...GRAND_CATHAY,
  ...GREENSKINS,
  ...HIGH_ELVES,
  ...LIZARDMEN,
  ...OGRE_KINGDOMS,
  ...SKAVEN,
  ...TOMB_KINGS,
  ...VAMPIRE_COUNTS,
  ...WARRIORS_OF_CHAOS,
  ...WOOD_ELVES,
];

export const SPECIAL_RULES = [...CORE_RULES, ...SUPPLEMENT_RULES];

// ─── Helpers ────────────────────────────────────────────────────────

/**
 * Look up a specific rule by name (case-insensitive).
 * @param {string} name
 * @returns {import("../types").SpecialRule | undefined}
 */
export function findRule(name) {
  if (!name) return undefined;
  return ruleIndex().get(ruleKey(name));
}

/** A rule name as a lookup key: lower case, apostrophes ignored ("The
 * Exile's Vow", "the exile’s vow" and "the exiles vow" are one)
 * @param {string} name */
const ruleKey = (name) =>
  String(name)
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    // "…", "..." and " … " are one ("If One Head Is Severed…")
    .replace(/\u2026/g, "...")
    .replace(/\s*\.\.\.\s*/g, "... ")
    // "*Giant Attacks": an army list's footnote mark
    .replace(/^\*+|\*+$/g, "")
    .trim();

/** @type {Map<string, import("../types").SpecialRule> | null} */
let index = null;
/** Every rule by its id, display name and aliases (first one wins) */
function ruleIndex() {
  if (index) return index;
  /** @type {Map<string, import("../types").SpecialRule>} */
  const built = new Map();
  index = built;
  /**
   * @param {string | undefined} key
   * @param {import("../types").SpecialRule} rule
   */
  const add = (key, rule) => {
    if (key && !built.has(ruleKey(key))) built.set(ruleKey(key), rule);
  };
  // ids first, so an id always beats another rule's name or alias
  for (const r of SPECIAL_RULES) add(r.id, r);
  for (const r of SPECIAL_RULES) {
    add(r.displayName, r);
    for (const a of r.aliases ?? []) add(a, r);
  }
  return built;
}
