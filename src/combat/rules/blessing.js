/**
 * Bretonnia's Blessings of the Lady (Forces of Fantasy p. 107). Instead of
 * rolling off for the first turn, the army may kneel and pray: the
 * opponent goes first, and models with Blessings of the Lady get a 6+
 * Ward save (5+ against Strength 5+). A unit loses it if it flees, a
 * character if it refuses a challenge. Grail Vow models always have it,
 * without praying (their vow carries the ward).
 *
 * Bretonnian Exiles can't pray (Reclaimed Glory, Arcane Journal p. 31): a
 * unit gains the Blessing during the game by overrunning, or contacting a
 * fleeing enemy in a charge or pursuit, or (a character and its unit) by
 * killing an enemy character in a challenge. Once lost, it can't be
 * regained that way.
 */
import { hasRuleWith } from "../../core/rules/characters.js";
import { findRule } from "../../data/special-rules.js";
import { computeWard } from "../../parsers/defences.js";
import { currentGame } from "../../state.js";

export const BLESSING_WARD = "6+ (5+ vs S5+)";

/**
 * Whether the army can pray: it has models with Blessings of the Lady
 * @param {import("../../types").Army} army
 */
export function canPray(army) {
  return (
    !isExiles(army) && army.units.some((u) => hasRuleWith(u, "prayedBlessing"))
  );
}

/**
 * Bretonnian Exiles: no praying; the Blessing is earned (Reclaimed Glory)
 * @param {import("../../types").Army} army
 */
export function isExiles(army) {
  return army.composition === "bretonnian-exiles";
}

/**
 * Whether the army prayed: as chosen on the First Turn screen, or by
 * default every Bretonnian army but the Exiles
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function hasPrayed(army, game = currentGame()) {
  if (isExiles(army)) return false;
  return game.prayed ?? true;
}

/**
 * Whether a unit has the Blessing now: prayed for (or, Exiles, earned)
 * and not lost
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function isBlessed(army, unit, game = currentGame()) {
  if (game.blessingLost.has(unit.id)) return false;
  return isExiles(army)
    ? game.blessingGained.has(unit.id)
    : hasPrayed(army, game);
}

/**
 * Whether a unit can have the Blessing marked lost (it has it from
 * praying; Grail Vow models never lose it)
 * @param {import("../../types").Unit} unit
 */
export function prayedForBlessing(unit) {
  return (
    hasRuleWith(unit, "prayedBlessing") && !hasRuleWith(unit, "keepsBlessing")
  );
}

/**
 * Whether marking a unit Fleeing takes its Blessing away: it has the
 * Blessing now, from praying (Exiles: earned), and can lose it (not a
 * Grail Vow)
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function fleeingLosesBlessing(army, unit, game = currentGame()) {
  return prayedForBlessing(unit) && isBlessed(army, unit, game);
}

/**
 * A unit's ward save, with the Blessing when it has it now
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 * @returns {string | null}
 */
export function wardWithBlessing(army, unit, game = currentGame()) {
  const own = unit.ward ?? null;
  if (!prayedForBlessing(unit)) return own;
  if (!isBlessed(army, unit, game))
    // without the Blessing, Warriors of Faith (Questing Host) gives nothing
    return hasRuleWith(unit, "wardNeedsBlessing")
      ? computeWard(
          unit.magicItems || [],
          (unit.specialRules || []).filter(
            (r) => !findRule(r.id ?? r.displayName ?? "")?.wardNeedsBlessing,
          ),
        )
      : own;
  // a better ward of its own wins (e.g. Warriors of Faith, a talisman)
  return own && parseInt(own) < 6 ? own : BLESSING_WARD;
}

/**
 * Whether a unit still has the Blessing of the Lady from praying, for its
 * card's toggle; null when it doesn't apply (didn't pray, Grail Vow, not
 * Bretonnian)
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @returns {import("../../types").BlessingState | null}
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function blessingOf(army, unit, game = currentGame()) {
  if (!prayedForBlessing(unit)) return null;
  // Exiles earn it during the game (Reclaimed Glory); others pray for it
  if (!isExiles(army) && !hasPrayed(army, game)) return null;
  return {
    has: isBlessed(army, unit, game),
    lost: game.blessingLost.has(unit.id),
    earned: isExiles(army),
  };
}
