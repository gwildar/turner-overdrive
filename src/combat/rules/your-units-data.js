/**
 * Your Units' rows: each unit's Ld and defences, its losses, and its joined characters with Look Out, Sir!
 */
import { joinedCharacters } from "../../core/rules/characters.js";

import { formationOf } from "../../core/rules/formation.js";
import { casualtiesOf } from "../../core/rules/casualties.js";
import { lookOutSir } from "./look-out-sir.js";
import { defenceOf } from "./combat-data.js";
import { bannerChanges } from "../../core/rules/banners.js";
import {
  ldOnly,
  ownChanges,
  unitChanges,
} from "../../core/rules/table-rolls.js";
import { defencesWithSpells, spellMods } from "./spell-mods.js";
import { effectsInPlay } from "../../core/rules/effects.js";
import { warbandLd } from "../../core/rules/leadership.js";
import { isCharacter } from "../../utils/unit-profile.js";

/**
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {import("../types").DefensiveRow[]}
 */
export function buildDefensiveStatsEntries(army, game) {
  if (army.units.length === 0) return [];

  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);

  const effects = effectsInPlay(army, game);
  const entries = [];
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;
    const joined = joinedTo(u.id);
    const group = { host: u, joined };
    const banners = bannerChanges(group, game);
    const stats = defencesWithSpells(defenceOf(u, joined, army, game), [
      ...ldOnly(ownChanges(u, game)),
      ...unitChanges(u, game),
      ...banners,
      ...spellMods(effects, u, group),
    ]);
    // as on the combat cards: casualties, and Warband's Ld with ranks
    const formation = formationOf(u, joined, {}, game);
    const casualties = casualtiesOf(u, {}, game);
    entries.push({
      id: u.id,
      name: u.name,
      customName: u.customName,
      strength: (u.strength ?? 1) - (formation?.lost ?? 0),
      ...stats,
      ldWithRanks: warbandLd(u, stats.ld, formation),
      ranked: Boolean(formation),
      ldNum: parseInt(stats.ld) || 0,
      casualties,
      chars: joined.map((c) => ({
        id: c.id,
        name: c.name,
        ...defencesWithSpells(defenceOf(c, [], army, game), [
          ...ldOnly(ownChanges(c, game)),
          ...banners,
          ...spellMods(effects, c, group),
        ]),
        // a joined character flees with its unit
        casualties: casualtiesOf(
          c,
          { unitFleeing: Boolean(casualties.fleeing) },
          game,
        ),
        // champions count as rank and file; a single model's Wounds don't
        lookOutSir: casualties.destroyed
          ? null
          : lookOutSir(
              c,
              u,
              casualties.kind === "models" ? casualties.left : 1,
            ),
      })),
    });
  }
  // every unit records its own losses, so has its own row
  return entries.sort((a, b) => b.ldNum - a.ldNum);
}
