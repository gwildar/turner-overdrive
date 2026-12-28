/**
 * Marching: whether a unit can, and the Leadership test it takes within 8"
 * of an enemy (Enemy Sighted)
 */
import { hasRuleWith } from "../../core/rules/characters.js";
import { formationOf } from "../../core/rules/formation.js";
import { getCrewedLds, warbandLd } from "../../core/rules/leadership.js";
import { bannerChanges } from "../../core/rules/banners.js";
import { ldNow } from "../../core/rules/table-rolls.js";
import { raised } from "../../core/rules/changes.js";
import { isWarMachine } from "../../utils/unit-profile.js";

/**
 * Whether a unit can march on the ground (Undead only by flying)
 * @param {import("../../types").Unit} unit
 */
export const canMarch = (unit) =>
  !isWarMachine(unit) && !hasRuleWith(unit, "noMarch");

/**
 * Whether it marches with no test: Drilled, or a Virtue of Discipline
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined - characters with the unit
 */
export const marchesFreely = (unit, joined) =>
  hasRuleWith(unit, "marchesFreely") ||
  [unit, ...joined].some((m) => m.magicItems?.some((i) => i?.marchesFreely));

/**
 * The Leadership a unit tests on: the best in it (a Warband's with its
 * ranks), and with their banners' and a musician's +1, up to 10 (Quick Time)
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").Unit[]} joined - characters with the unit
 * @param {import("../../state.js").GameState} game
 * @returns {{ ld: number, best: number } | null} best: with every bonus
 */
export function marchLd(unit, joined, game) {
  const formation = formationOf(unit, joined, {}, game);
  const models = [unit, ...joined];
  const own = models
    .flatMap((m) => [ldNow(m, game), getCrewedLds(m)?.alt])
    .map(Number)
    .filter((n) => n > 0);
  if (!own.length) return null;
  const ld = Math.max(...own);
  const banners = bannerChanges({ host: unit, joined }, game);
  const ranked = models.map((m) =>
    Number(warbandLd(m, raised(ldNow(m, game), banners, "ld"), formation) ?? 0),
  );
  const best = Math.max(Number(raised(ld, banners, "ld")), ...ranked);
  return {
    ld,
    best: unit.hasMusician ? Math.max(best, Math.min(10, best + 1)) : best,
  };
}
