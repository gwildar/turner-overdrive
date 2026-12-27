import { joinedCharacters, hasRuleWith } from "../../core/rules/characters.js";
import {
  randomMovement,
  extractFlyMovement,
  baseMovement,
  movementWithBanners,
} from "../rules/movement.js";
import { canMarch, marchesFreely, marchLd } from "../rules/march.js";
import { plainLabel } from "../../utils/unit-name.js";
import { ruleIcon } from "../../core/views/rule-icon.js";
import { roleTags } from "../../utils/roles.js";
import { withBannerLines } from "./banner-lines.js";
import { movesUnit } from "../../core/rules/effects.js";
import { rowOf, joinedRow, effectsBands } from "../../core/views/row-view.js";
import { renderPanel } from "../../widgets/render.js";
import {
  mainProfile,
  isWarMachine,
  isCharacter,
} from "../../utils/unit-profile.js";
import { currentGame } from "../../state.js";

/**
 * Movement: each unit's fly, Movement and march, and the Leadership it
 * marches on, fastest first (random
 * movers move in Compulsory Moves, not here)
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function movementStatsView(army) {
  const game = currentGame();
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);
  const rows = army.units
    .filter((u) => !(isCharacter(u) && isJoined(u.id)) && !randomMovement(u))
    .map((u) => ({ u, ...movementOf(u, joinedTo(u.id), game) }))
    .filter(({ baseMv }) => baseMv != null)
    .sort((a, b) => (b.baseMv ?? 0) - (a.baseMv ?? 0));
  if (rows.length === 0) return null;
  return {
    colour: "movement",
    title: "Movement",
    rows: rows.map(({ u, baseMv, was, march, flyMv, banners }) =>
      withBannerLines(
        rowOf(u, {
          // a musician's Quick Time, by the name
          icons:
            roleTags(u) +
            (u.hasMusician
              ? ` ${ruleIcon("Quick Time", "\u{1F3BA}", 'Musician: Quick Time (+1 Ld to march within 8" of an enemy)', { owner: plainLabel(u), version: u.rulesVersion })}`
              : ""),
          pills: [
            {
              label: "Move",
              value: `${baseMv}" · ${march != null ? `March ${march}"` : "No march"}`,
              ...(was != null ? { was: `${was}"` } : {}),
              tint: "movement",
            },
            ...(march != null ? ldPills(u, joinedTo(u.id)) : []),
          ],
          lines:
            flyMv != null
              ? [
                  {
                    lead: "Fly",
                    text: `${flyMv}" · March ${flyMv * 2}", no Ld test`,
                    tint: /** @type {const} */ ("movement"),
                  },
                ]
              : [],
          bands: effectsBands(army, u.id, movesUnit),
          joined: joinedTo(u.id).map(joinedRow),
        }),
        banners,
      ),
    ),
  };
}

/**
 * The Leadership a unit marches on within 8" of an enemy
 * @param {import("../../types").Unit} u
 * @param {import("../../types").Unit[]} joined
 * @returns {import("../../widgets/types").Pill[]}
 */
function ldPills(u, joined) {
  const title = 'Leadership test to march within 8" of an enemy';
  if (marchesFreely(u, joined))
    return [{ label: "Ld", value: "no test", tint: "accent", title }];
  const test = marchLd(u, joined, currentGame());
  if (!test) return [];
  return [
    {
      label: "Ld",
      value: String(test.best),
      ...(test.best !== test.ld ? { was: String(test.ld) } : {}),
      tint: "accent",
      title,
    },
  ];
}

/** @param {import("../../types").Army} army */
export const renderMovementStatsContext = (army) =>
  renderPanel(movementStatsView(army));

/**
 * A unit's Movement (and what it was, when a banner changes it), march and
 * fly
 * @param {import("../../types").Unit} u
 * @param {import("../../types").Unit[]} joined
 * @param {import("../../state.js").GameState} game
 */
function movementOf(u, joined, game) {
  const own = ownMovement(u);
  const { m, banners } = movementWithBanners(own, { host: u, joined }, game);
  return {
    baseMv: m,
    was: m !== own ? own : null,
    march: m == null || !canMarch(u) ? null : m * 2,
    flyMv: isWarMachine(u) ? null : extractFlyMovement(u),
    banners,
  };
}

/**
 * A unit's own Movement. A war machine moves at its crew's M and
 * can't march; another crewed unit at its beasts' M (the profiles after its
 * crew), or else its own (a chariot with no beasts, a monster). A beast pack
 * whose beasts outnumber their keepers moves at its beasts' commonest M (Run
 * with the Pack)
 * @param {import("../../types").Unit} u
 * @returns {number | null}
 */
function ownMovement(u) {
  if (mainProfile(u)?.crewed === true) {
    const isWM = isWarMachine(u);
    const crewAt = u.stats.findIndex((s) => s.Ld && s.Ld !== "-");
    /** @param {typeof u.stats} profiles */
    const mOf = (profiles) => profiles.find((s) => s.M && s.M !== "-")?.M;
    const m = isWM
      ? mOf(u.stats.slice(crewAt, crewAt + 1))
      : (mOf(u.stats.slice(crewAt + 1)) ?? mOf(u.stats));
    return m ? Number(m) : null;
  }
  return packMovement(u) ?? baseMovement(u);
}

/**
 * Run with the Pack: the beasts' commonest M when they outnumber their
 * keepers, else null
 * @param {import("../../types").Unit} u
 */
function packMovement(u) {
  if (!u.detachments?.length) return null;
  /** @type {Record<string, number>} */
  const mCounts = {};
  let beasts = 0;
  for (const d of u.detachments) {
    const dM = mainProfile(d)?.M;
    if (dM && dM !== "-") {
      const count = d.strength || 1;
      beasts += count;
      mCounts[dM] = (mCounts[dM] || 0) + count;
    }
  }
  if (beasts <= (u.strength || 1)) return null;
  return Number(
    Object.entries(mCounts).reduce((a, b) => (b[1] > a[1] ? b : a))[0],
  );
}

/**
 * Reserve Moves: the units that can make one, prominent, with how far, and
 * the rule (it's short)
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function reserveMoveView(army) {
  const game = currentGame();
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);
  const units = army.units.filter(
    (u) =>
      !(isCharacter(u) && isJoined(u.id)) &&
      hasRuleWith(u, "reserveMove") &&
      baseMovement(u) != null,
  );
  if (units.length === 0) return null;
  return {
    colour: "shooting",
    title: "Reserve Move",
    intro: `<p class="text-xs text-wh-muted">After all shooting, a unit that didn't charge, march or flee this turn may make a basic move (no march).</p>`,
    rows: units.map((u) => {
      const own = baseMovement(u);
      const group = { host: u, joined: joinedTo(u.id) };
      const { m, banners } = movementWithBanners(own, group, game);
      return withBannerLines(
        rowOf(u, {
          pills: [
            {
              label: "Move",
              value: `${m}"`,
              ...(m !== own ? { was: `${own}"` } : {}),
              tint: "movement",
            },
          ],
        }),
        banners,
      );
    }),
  };
}

/** @param {import("../../types").Army} army */
export const renderReserveMoveContext = (army) =>
  renderPanel(reserveMoveView(army));
