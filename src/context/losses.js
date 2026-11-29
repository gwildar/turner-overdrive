/**
 * Recording losses and showing what they cost: the casualty row on combat
 * cards and in the Losses panel (models or Wounds lost; Fleeing,
 * Destroyed, Standard lost; the VP it gives away), and the Scoring step's
 * running totals. Bound by bindFormationControls (src/context/formation.js).
 */
import { panel } from "./panel.js";
import { armyLosses } from "./casualties.js";
import { unitLabel } from "../utils/unit-name.js";
import {
  getScores,
  getRound,
  getIsOpponentTurn,
  getScenarioOptions,
} from "../state.js";

const STEP_BTN =
  "w-7 h-6 rounded bg-wh-surface border border-wh-border text-wh-text leading-none hover:border-wh-accent";

/**
 * @param {string} attr
 * @param {string} label
 * @param {boolean} pressed
 * @param {string} [tone] - pressed colour
 */
const toggle = (attr, label, pressed, tone = "red") =>
  `<button type="button" ${attr} aria-pressed="${pressed}"
    class="px-2 h-6 rounded border text-[11px] ${pressed ? (tone === "amber" ? "border-amber-400/60 text-amber-300 bg-amber-400/10" : "border-wh-red text-wh-red bg-wh-red/10") : "border-wh-border text-wh-muted hover:border-wh-accent"}">${label}</button>`;

/**
 * What a unit's losses give away now, or how far it is from half
 * @param {import("../types").Casualties} c
 */
export function vpLine(c) {
  const why = {
    destroyed: "destroyed",
    fleeing: "½ if still fleeing at the end",
    quarter: "½: at 25% or less",
    "": "",
  }[c.reason];
  if (c.vp > 0)
    return `<span class="text-wh-red font-mono">VP conceded: ${c.vp}</span> <span class="text-wh-muted">(${why})</span>`;
  if (c.toQuarter != null && c.lost > 0)
    return `<span class="text-wh-phase-combat">${c.toQuarter} more ${c.kind === "models" ? "casualties" : "Wounds"}: ½ (${Math.ceil(c.points / 2)} VP)</span>`;
  return "";
}

/**
 * The casualty row: models (or Wounds) lost, and Fleeing / Destroyed /
 * Standard lost. A joined character: its Wounds and Slain only (it flees
 * with its unit).
 * @param {string} unitId
 * @param {import("../types").Casualties} c
 * @param {{ character?: boolean }} [opts]
 */
export function renderCasualtyControls(unitId, c, { character = false } = {}) {
  const what = c.kind === "models" ? "Lost" : "Wounds lost";
  const line = vpLine(c);
  return `
    <div class="flex items-center gap-1.5 flex-wrap mt-1 text-xs text-wh-muted" data-casualty-row>
      ${what}
      <button type="button" class="${STEP_BTN}" data-casualty-unit="${unitId}" data-delta="-1" data-max="${c.max}" aria-label="One fewer lost">−</button>
      <span class="font-mono text-wh-text w-5 text-center">${c.lost}</span>
      <button type="button" class="${STEP_BTN}" data-casualty-unit="${unitId}" data-delta="1" data-max="${c.max}" aria-label="One more lost">+</button>
      <span class="ml-auto flex gap-1 flex-wrap">
        ${character ? "" : toggle(`data-status-unit="${unitId}" data-status="fleeing"`, "Fleeing", c.fleeing, "amber")}
        ${toggle(`data-status-unit="${unitId}" data-status="destroyed"`, character || c.kind === "wounds" ? "Slain" : "Destroyed", c.destroyed)}
        ${c.hasStandard ? toggle(`data-status-unit="${unitId}" data-status="standardLost"`, "Standard lost", c.standardLost) : ""}
      </span>
    </div>
    ${line ? `<div class="text-[11px] mt-0.5">${line}</div>` : ""}`;
}

/**
 * Strategic locations you've held: this turn and in total
 * @returns {{ label: string, now: number, total: number } | null}
 */
function locationsHeld() {
  const opts = getScenarioOptions();
  const sl = opts.strategicLocations;
  if (
    !opts.domination &&
    !opts.baggageTrains &&
    !sl.enabled &&
    !opts.specialFeatures
  )
    return null;
  const scores = getScores();
  const turn = getIsOpponentTurn() ? "opponent" : "you";
  const now = scores[getRound()]?.[turn]?.you ?? 0;
  const total = Object.values(scores).reduce(
    (sum, round) => sum + (round.you?.you ?? 0) + (round.opponent?.you ?? 0),
    0,
  );
  return {
    label: sl.enabled ? "Strategic locations" : "Objectives",
    now,
    total,
  };
}

/**
 * The Scoring step's running totals: points still on the table, VP
 * conceded (as if the game ended now), bonuses, locations held
 * @param {import("../types").Army} army
 * @param {{ final?: boolean }} [opts] - final: the game is over
 */
export function renderArmyStatus(army, { final = false } = {}) {
  const { totalPoints, pointsLeft, conceded, bonuses } = armyLosses(army);
  const pct = totalPoints ? Math.round((pointsLeft / totalPoints) * 100) : 100;
  const held = locationsHeld();
  return panel(
    "scoring",
    "Your Army",
    `
      <div class="grid grid-cols-2 gap-2">
        <div class="p-2 rounded bg-wh-card">
          <div class="font-mono text-xl text-wh-text">${pointsLeft.toLocaleString()}<span class="text-sm text-wh-muted"> / ${totalPoints.toLocaleString()}</span></div>
          <div class="text-[10px] uppercase tracking-wide text-wh-muted">points on the table</div>
        </div>
        <div class="p-2 rounded bg-wh-card">
          <div class="font-mono text-xl ${conceded ? "text-wh-red" : "text-wh-text"}" data-vp-conceded>${conceded.toLocaleString()}</div>
          <div class="text-[10px] uppercase tracking-wide text-wh-muted">VP conceded${final ? "" : ", if the game ended now"}</div>
        </div>
      </div>
      <div class="h-1.5 rounded bg-wh-border overflow-hidden mt-2" aria-hidden="true"><div class="h-full bg-wh-accent" style="width:${pct}%"></div></div>
      ${
        held
          ? `<div class="flex justify-between items-center p-2 rounded bg-wh-card mt-2 text-sm">
        <span class="text-[10px] uppercase tracking-wide text-wh-muted">${held.label} held</span>
        <span class="font-mono text-wh-text">${final ? "" : `${held.now} now · `}${held.total} in total</span>
      </div>`
          : ""
      }
      ${
        bonuses.length
          ? `<div class="mt-2 space-y-0.5">${bonuses
              .map(
                (b) =>
                  `<div class="flex justify-between text-xs"><span class="text-wh-muted">${b.label}</span><span class="font-mono text-wh-red">+${b.vp}</span></div>`,
              )
              .join("")}</div>`
          : ""
      }
  `,
  );
}

/**
 * Losses: units that have taken any, with their controls; the rest folded
 * under "Unharmed" (open it to record a first casualty)
 * @param {import("../types").Army} army
 * @param {string} [title]
 */
export function renderLossesPanel(army, title = "Losses") {
  const { rows } = armyLosses(army);
  const hurt = (c) => c.lost > 0 || c.fleeing || c.destroyed || c.standardLost;
  const row = ({ unit, c }) => `
    <div class="p-2 rounded bg-wh-card ${c.destroyed ? "opacity-60" : ""}">
      <div class="flex justify-between items-baseline gap-2 text-sm">
        <span class="text-wh-text">${unitLabel({ name: unit.name, strength: unit.strength, customName: unit.customName })}${unit.isGeneral ? ' <span class="text-[10px] text-wh-phase-combat font-bold">GENERAL</span>' : ""}${unit.isBSB ? ' <span class="text-[10px] text-wh-accent font-bold">BSB</span>' : ""}</span>
        <span class="font-mono text-xs text-wh-muted shrink-0">${c.left}/${c.max} ${c.kind === "models" ? "models" : "W"} · ${c.points}pts</span>
      </div>
      ${renderCasualtyControls(unit.id, c)}
    </div>`;
  const damaged = rows.filter((r) => hurt(r.c));
  const unharmed = rows.filter((r) => !hurt(r.c));
  return panel(
    "scoring",
    title,
    `
      <div class="space-y-2" data-losses>
        ${damaged.length ? damaged.map(row).join("") : `<p class="text-xs text-wh-muted">No losses yet.</p>`}
        ${
          unharmed.length
            ? `<details class="mt-1">
          <summary class="text-xs text-wh-muted cursor-pointer select-none hover:text-wh-text">Unharmed (${unharmed.length})</summary>
          <div class="space-y-2 mt-2">${unharmed.map(row).join("")}</div>
        </details>`
            : ""
        }
      </div>
  `,
  );
}
