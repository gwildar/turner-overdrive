import { panel } from "./panel.js";
import {
  joinedCharacters,
  isCharacter,
  hasRuleWith,
} from "../utils/characters.js";
import {
  randomMovement,
  extractFlyMovement,
  baseMovement,
} from "../helpers.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import { getStepInfo, unitChips, stepUnitChips, ruleIcon } from "./chips.js";
import { roleIcons } from "../utils/roles.js";
import { unitEffectLines, movesUnit } from "./effects.js";

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderMovementStatsContext(army) {
  const { isJoined, joinedTo } = joinedCharacters(army);
  // Random movers move in Compulsory Moves (see Random Movers), not here
  const rows = army.units
    .filter((u) => !(isCharacter(u) && isJoined(u.id)) && !randomMovement(u))
    .map((u) => ({
      u,
      ...movementOf(u),
      chars: joinedTo(u.id).map((c) => `${c.name}${roleIcons(c)}`),
    }))
    .filter(({ baseMv }) => baseMv != null)
    .sort((a, b) => (b.baseMv ?? 0) - (a.baseMv ?? 0));
  if (rows.length === 0) return "";

  return panel(
    "movement",
    "Movement",
    `
      <div class="space-y-1">
        ${rows.map((row) => renderMovementRow(row, army)).join("")}
      </div>
  `,
  );
}

/**
 * A unit's Movement, march and fly. A war machine moves at its crew's M and
 * can't march; another crewed unit at its beasts' M (the profiles after its
 * crew), or else its own (a chariot with no beasts, a monster). A beast pack
 * whose beasts outnumber their keepers moves at its beasts' commonest M (Run
 * with the Pack)
 * @param {import("../types").Unit} u
 * @returns {{ baseMv: number | null, march: number | null, flyMv: number | null }}
 */
function movementOf(u) {
  if (u.stats?.[0]?.crewed === true) {
    const isWM = u.stats[0].troopType?.includes("WM");
    const crewAt = u.stats.findIndex((s) => s.Ld && s.Ld !== "-");
    /** @param {typeof u.stats} profiles */
    const mOf = (profiles) => profiles.find((s) => s.M && s.M !== "-")?.M;
    const m = isWM
      ? mOf(u.stats.slice(crewAt, crewAt + 1))
      : (mOf(u.stats.slice(crewAt + 1)) ?? mOf(u.stats));
    const baseMv = m ? Number(m) : null;
    return {
      baseMv,
      march: isWM || baseMv == null ? null : baseMv * 2,
      flyMv: isWM ? null : extractFlyMovement(u),
    };
  }
  const packM = packMovement(u);
  const baseMv = packM ?? baseMovement(u);
  return {
    baseMv,
    march: baseMv != null ? baseMv * 2 : null,
    flyMv: extractFlyMovement(u),
  };
}

/**
 * Run with the Pack: the beasts' commonest M when they outnumber their
 * keepers, else null
 * @param {import("../types").Unit} u
 */
function packMovement(u) {
  if (!u.detachments?.length) return null;
  /** @type {Record<string, number>} */
  const mCounts = {};
  let beasts = 0;
  for (const d of u.detachments) {
    const dM = d.stats?.[0]?.M;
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
 * One unit's line: name (and a musician's Quick Time), joined characters,
 * then fly, Movement and march
 * @param {{ u: import("../types").Unit, baseMv: number | null, march: number | null, flyMv: number | null, chars: string[] }} row
 * @param {import("../types").Army} army
 */
function renderMovementRow({ u, baseMv, march, flyMv, chars }, army) {
  return `
          <div class="text-sm py-1 px-2 rounded bg-wh-card">
            <div class="flex justify-between items-start">
              <div>
                <div class="flex flex-wrap items-center gap-1">
                  <span class="text-wh-text">${unitLabel(u)}${roleIcons(u)}</span>
                  ${u.hasMusician ? `<span class="text-xs">${ruleIcon("Quick Time", "\u{1F3BA}", 'Musician: Quick Time (+1 Ld to march within 8" of an enemy)', plainLabel(u))}</span>` : ""}
                </div>
                ${chars.map((c) => `<div class="text-wh-muted text-xs">${c}</div>`).join("")}
              </div>
              <div class="text-right shrink-0 ml-2 whitespace-nowrap">
                ${
                  flyMv != null
                    ? `<span class="text-blue-400 text-xs mr-1">Fly</span><span class="text-blue-400 font-mono text-xs">${flyMv}"</span><span class="text-wh-muted text-xs mx-1">/</span>`
                    : ""
                }
                <span class="text-wh-phase-movement font-mono text-xs">${baseMv}"</span>
                ${
                  march != null
                    ? `<span class="text-wh-muted font-mono text-xs ml-2">March ${march}"</span>`
                    : `<span class="text-wh-muted text-xs ml-2">No march</span>`
                }
              </div>
            </div>
            ${stepUnitChips(u.id)}
            ${unitEffectLines(army, u.id, movesUnit)}
          </div>
        `;
}

/**
 * Reserve Moves: the units that can make one, prominent, with how far, and
 * the rule (it's short)
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderReserveMoveContext(army) {
  const { isJoined } = joinedCharacters(army);
  const units = army.units.filter(
    (u) =>
      !(isCharacter(u) && isJoined(u.id)) &&
      hasRuleWith(u, "reserveMove") &&
      baseMovement(u) != null,
  );
  if (units.length === 0) return "";
  const info = getStepInfo();
  return panel(
    "shooting",
    "Reserve Move",
    `
      <p class="text-xs text-wh-muted mb-2">After all shooting, a unit that didn't charge, march or flee this turn may make a basic move (no march).</p>
      <div class="space-y-1">
        ${units
          .map((u) => {
            const mv = baseMovement(u);
            return `
          <div class="text-sm py-1.5 px-2 rounded bg-wh-card">
            <div class="flex justify-between items-center gap-2">
              <span class="text-wh-text font-semibold">${unitLabel(u)}${roleIcons(u)}</span>
              <span class="shrink-0"><span class="text-wh-muted text-xs mr-1">may move</span><span class="text-wh-phase-movement font-mono">${mv}"</span></span>
            </div>
            ${info ? unitChips(info, u.id) : ""}
          </div>`;
          })
          .join("")}
      </div>
  `,
  );
}
