/**
 * The button that records a use of a single-use item or once-per-game rule:
 * on a unit's card, and on the sheet of what the army has left to spend
 */
import { currentGame, saveActiveEffects, saveUses } from "../../state.js";
import { isUseOf } from "../rules/spendables.js";
import { dataOf } from "../../dom.js";

/**
 * "Use" / "Used ✓"; with more than one (two Favours of the Gods), "Use 2"
 * down to "Used ✓", which gives them all back
 * @param {import("../types").Spendable} s
 * @returns {import("../../widgets/types").Control}
 */
export function useControl(s) {
  const left = s.total - s.used.length;
  return {
    label: left ? (s.total > 1 ? `Use (${left} left)` : "Use") : "Used ✓",
    data: {
      useUnit: s.unitId,
      useKey: s.key,
      useName: s.name,
      useIt: left ? "1" : "",
    },
    pressed: !left,
    look: "good",
    title: left ? `Use ${s.name}` : `${s.name}: not used after all`,
  };
}

/**
 * "used in round 1", "used in rounds 1 and 3", or "" if it hasn't been
 * @param {import("../types").Spendable} s
 */
export function usedText({ used }) {
  const rounds = [...new Set(used)];
  return rounds.length
    ? `used in round${rounds.length > 1 ? "s" : ""} ${rounds.join(" and ")}`
    : "";
}

/**
 * Record what a button says: used this round, or not used after all (what
 * the Command step recorded too)
 * @param {HTMLElement} btn
 */
export function recordUse(btn) {
  const [unitId, key] = [dataOf(btn, "useUnit"), dataOf(btn, "useKey")];
  const game = currentGame();
  if (dataOf(btn, "useIt")) {
    saveUses(unitId, key, [...(game.uses[unitId]?.[key] ?? []), game.round]);
    return;
  }
  saveUses(unitId, key, []);
  const isUse = isUseOf(unitId, dataOf(btn, "useName"));
  saveActiveEffects(game.activeEffects.filter((e) => !isUse(e)));
}
