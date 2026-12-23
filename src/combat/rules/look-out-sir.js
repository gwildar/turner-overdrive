/**
 * Look Out, Sir!: a character joined to a unit of five or more rank and
 * file models of its troop type may pass a hit from an enemy shooting
 * attack (magic missiles and vortices included) to the unit on a 2+.
 * Champions count as rank and file; joined characters don't. Some rules
 * lower the number of models needed or allow a re-roll (SpecialRule's
 * lookOutSir field).
 */
import { findRule } from "../../data/special-rules.js";
import { joinsRanks } from "../../core/rules/ranks.js";
import { present } from "../../utils/present.js";

/** Rank and file models a unit needs, without rules that change it */
const LOOK_OUT_SIR_MODELS = 5;

/**
 * The Look Out, Sir! data of a unit's rules
 * @param {import("../../types").Unit} unit
 * @returns {import("../../data/types").LookOutSirMod[]}
 */
function lookOutSirMods(unit) {
  return (unit.specialRules ?? [])
    .map(
      (r) =>
        r.lookOutSir ??
        findRule(r.id ?? r.displayName, unit.rulesVersion)?.lookOutSir,
    )
    .filter(present);
}

/**
 * Whether a joined character may use Look Out, Sir! now, with the rules
 * of its own and its unit's that change it
 * @param {import("../../types").Unit} character
 * @param {import("../../types").Unit} unit - the unit it has joined
 * @param {number} rankAndFile - the unit's models left, champions included
 * @returns {import("../../data/types").LookOutSir}
 */
export function lookOutSir(character, unit, rankAndFile) {
  const mods = [...lookOutSirMods(character), ...lookOutSirMods(unit)];
  const need = Math.min(
    LOOK_OUT_SIR_MODELS,
    ...mods.map((m) => m.minRankAndFile ?? LOOK_OUT_SIR_MODELS),
  );
  if (!joinsRanks(character, unit))
    return {
      can: false,
      need,
      reason: "Not the unit's troop type",
      reroll: null,
    };
  if (rankAndFile < need)
    return {
      can: false,
      need,
      reason: `${rankAndFile} rank and file left, needs ${need}`,
      reroll: null,
    };
  // the first re-roll that applies with this many models
  const reroll =
    mods
      .map((m) => m.reroll)
      .find((r) => r && rankAndFile >= (r.minRankAndFile ?? 0)) ?? null;
  return {
    can: true,
    need,
    reason: null,
    reroll: reroll ? (reroll.oncePerTurn ? "once-per-turn" : "always") : null,
  };
}
