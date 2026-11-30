import { panel } from "./panel.js";
import { joinedCharacters, isCharacter } from "../utils/characters.js";
import {
  randomMovement,
  extractFlyMovement,
  baseMovement,
  hasRule,
} from "../helpers.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import { getStepInfo, unitChips, ruleIcon } from "./chips.js";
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
    .map((u) => {
      const chars = joinedTo(u.id).map((c) => `${c.name}${roleIcons(c)}`);

      // Crewed units: use crew M stat; war machines (WM) cannot march, others can
      const isWM = u.stats?.[0]?.troopType?.includes("WM");
      const crewProfile =
        u.stats?.[0]?.crewed === true
          ? u.stats.find((s) => s.Ld && s.Ld !== "-")
          : null;
      if (crewProfile) {
        const baseMv =
          crewProfile.M && crewProfile.M !== "-" ? Number(crewProfile.M) : null;
        const crewMarch = isWM ? null : baseMv != null ? baseMv * 2 : null;
        return { u, baseMv, march: crewMarch, flyMv: null, chars };
      }

      let baseMv = baseMovement(u);
      let march = baseMv != null ? baseMv * 2 : null;
      const flyMv = extractFlyMovement(u);

      // Run with the Pack: unit moves at the majority M when beasts outnumber keepers
      if (u.detachments && u.detachments.length > 0) {
        const keeperCount = u.strength || 1;
        const mCounts = {};
        let totalBeastCount = 0;
        for (const d of u.detachments) {
          const dM = d.stats?.[0]?.M;
          if (dM && dM !== "-") {
            const count = d.strength || 1;
            totalBeastCount += count;
            mCounts[dM] = (mCounts[dM] || 0) + count;
          }
        }
        if (totalBeastCount > keeperCount) {
          const majorityM = Number(
            Object.entries(mCounts).reduce((a, b) => (b[1] > a[1] ? b : a))[0],
          );
          baseMv = majorityM;
          march = majorityM * 2;
        }
      }

      return { u, baseMv, march, flyMv, chars };
    })
    .filter(({ baseMv }) => baseMv != null)
    .sort((a, b) => b.baseMv - a.baseMv);

  if (rows.length === 0) return "";

  return panel(
    "movement",
    "Movement",
    `
      <div class="space-y-1">
        ${rows
          .map(
            ({ u, baseMv, march, flyMv, chars }) => `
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
            ${getStepInfo() ? unitChips(getStepInfo(), u.id) : ""}
            ${unitEffectLines(army, u.id, movesUnit)}
          </div>
        `,
          )
          .join("")}
      </div>
  `,
  );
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
      hasRule(u, "reserve move") &&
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
