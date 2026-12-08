/**
 * Recording losses and showing what they cost: the casualty row on combat
 * cards and in the Losses panel (models or Wounds lost; Fleeing,
 * Destroyed, Standard lost; the VP it gives away), and the Scoring step's
 * running totals. Bound by bindFormationControls (src/context/formation.js).
 */
import { panel, fold, subFold } from "./panel.js";
import {
  armyLosses,
  casualtiesOf,
  crewKey,
  companionsKey,
} from "./casualties.js";
import { unitLabel } from "../utils/unit-name.js";
import {
  getScores,
  getRound,
  getIsOpponentTurn,
  getScenarioOptions,
} from "../state.js";
import { roleTags } from "../utils/roles.js";

/** Strategic Locations: VP for each location held at the end of a turn */
const STRATEGIC_LOCATION_VP = 30;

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
function vpLine(c) {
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
 * The casualty row: models (or Wounds) left, counting down from the
 * start, and Fleeing / Destroyed /
 * Standard lost. A joined character: its Wounds and Slain only (it flees
 * with its unit). context: "combat" or "shooting" lets a war machine lose
 * only its crew's or only the machine's Wounds; "any" both.
 * @param {string} unitId
 * @param {import("../types").Casualties} c
 * @param {{ character?: boolean, context?: "combat" | "shooting" | "any" }} [opts]
 */
export function renderCasualtyControls(
  unitId,
  c,
  { character = false, context = "any" } = {},
) {
  const line = vpLine(c);
  /**
   * a stepper counting down from the start: what's left (− loses one, +
   * takes one back); the deltas are in losses
   * @param {string} label
   * @param {string} key - the unit's id, or its crew's
   * @param {number} lost
   * @param {number} max
   */
  const stepper = (label, key, lost, max) => {
    const crew = label === "Crew" ? " (crew)" : "";
    return `
      <span class="inline-flex items-center gap-1 h-6">${label}
      <button type="button" class="${STEP_BTN}" data-casualty-unit="${key}" data-delta="1" data-max="${max}" aria-label="One more lost${crew}">\u2212</button>
      <span class="font-mono text-wh-text w-5 text-center" data-left>${max - lost}</span>
      <button type="button" class="${STEP_BTN}" data-casualty-unit="${key}" data-delta="-1" data-max="${max}" aria-label="One fewer lost${crew}">+</button></span>`;
  };
  // a war machine: the machine's Wounds (shooting, magic) and the crew's
  // (combat)
  // only the crew can be hit in combat, only the machine when shot at:
  // the other is shown, not edited
  /** @param {string} label @param {number} left @param {number} max */
  const fixed = (label, left, max) =>
    `<span class="inline-flex items-center gap-1 h-6">${label} <span class="font-mono text-wh-text">${left}/${max}</span></span>`;
  const steppers = c.crew
    ? (context === "combat"
        ? fixed("Machine", c.max - c.lost, c.max)
        : stepper("Machine", unitId, c.lost, c.max)) +
      (context === "shooting"
        ? fixed("Crew", c.crew.left, c.crew.max)
        : stepper("Crew", crewKey(unitId), c.crew.lost, c.crew.max))
    : stepper(
        c.kind === "models" ? "Models" : "Wounds",
        unitId,
        c.lost,
        c.max,
      ) +
      (c.companions
        ? stepper(
            c.companions.label,
            companionsKey(unitId),
            c.companions.lost,
            c.companions.max,
          )
        : "");
  return `
    <div class="flex items-center gap-1.5 flex-wrap mt-1 mb-2 text-xs text-wh-muted" data-casualty-row>
      ${steppers}
      <span class="ml-auto flex gap-1 flex-wrap">
        ${character ? "" : toggle(`data-status-unit="${unitId}" data-status="fleeing"`, "Fleeing", c.fleeing, "amber")}
        ${toggle(`data-status-unit="${unitId}" data-status="destroyed"`, character || c.kind === "wounds" ? "Slain" : "Destroyed", c.destroyed)}
        ${c.hasStandard ? toggle(`data-status-unit="${unitId}" data-status="standardLost"`, "Standard lost", c.standardLost) : ""}
      </span>
    </div>
    ${line ? `<div class="text-[11px] mt-0.5">${line}</div>` : ""}`;
}

/**
 * Strategic locations (or objectives) held: yours this turn, and each
 * side's total, from the per-turn table on the Scoring step
 * Strategic Locations: 30 VP per location held at the end of each turn.
 * @returns {{ label: string, now: number, total: number, opponentTotal: number, vpEach: number | null } | null}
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
  /** @param {"you" | "opponent"} player */
  const totalFor = (player) =>
    Object.values(scores).reduce(
      (sum, round) =>
        sum + (round.you?.[player] ?? 0) + (round.opponent?.[player] ?? 0),
      0,
    );
  const total = totalFor("you");
  const opponentTotal = totalFor("opponent");
  return {
    label: sl.enabled ? "Strategic locations" : "Objectives",
    now,
    total,
    opponentTotal,
    vpEach: sl.enabled ? STRATEGIC_LOCATION_VP : null,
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
    final ? "Final Score" : "Current Score",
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
          ? `<div class="p-2 rounded bg-wh-card mt-2 text-sm" data-locations>
        <div class="text-[10px] uppercase tracking-wide text-wh-muted mb-1">${held.label} held</div>
        <div class="grid grid-cols-2 gap-2 font-mono">
          <span><span class="text-wh-muted text-xs">You</span> <span class="text-wh-text">${held.total}</span>${held.vpEach ? ` <span class="text-wh-accent text-xs">${held.total * held.vpEach} VP</span>` : ""}${final ? "" : ` <span class="text-wh-muted text-xs">(${held.now} now)</span>`}</span>
          <span><span class="text-wh-muted text-xs">Opponent</span> <span class="text-wh-text">${held.opponentTotal}</span>${held.vpEach ? ` <span class="text-wh-accent text-xs">${held.opponentTotal * held.vpEach} VP</span>` : ""}</span>
        </div>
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
 * @param {"combat" | "shooting" | "any"} [context] - what can be hit now
 */
export function renderLossesPanel(army, title = "Losses", context = "any") {
  const { rows } = armyLosses(army);
  /** @param {import("../types").Casualties} c */
  const hurt = (c) => c.lost > 0 || c.fleeing || c.destroyed || c.standardLost;
  /**
   * @param {{ unit: import("../types").Unit, c: import("../types").Casualties }} r
   */
  const row = ({ unit, c }) => `
    <div class="p-2 rounded bg-wh-card ${c.destroyed ? "opacity-60" : ""}">
      <div class="flex justify-between items-baseline gap-2 text-sm">
        <span class="text-wh-text">${unitLabel({ name: unit.name, strength: unit.strength, customName: unit.customName })}${roleTags({ isGeneral: unit.isGeneral, isBSB: unit.isBSB })}</span>
        <span class="font-mono text-xs text-wh-muted shrink-0">${c.crew ? `machine ${c.max - c.lost}/${c.max} · crew ${c.crew.left}/${c.crew.max} W` : `${c.left}/${c.max} ${c.kind === "models" ? "models" : "W"}${c.companions ? ` · ${c.companions.label.toLowerCase()} ${c.companions.left}/${c.companions.max}` : ""}`} · ${c.points}pts</span>
      </div>
      ${renderCasualtyControls(unit.id, c, { context })}
    </div>`;
  const damaged = rows.filter((r) => hurt(r.c));
  const unharmed = rows.filter((r) => !hurt(r.c));
  const conceded = damaged.reduce((sum, r) => sum + r.c.vp, 0);
  return fold(
    "scoring",
    title,
    `<div class="space-y-2" data-losses>
        ${damaged.length ? damaged.map(row).join("") : `<p class="text-xs text-wh-muted">No losses yet.</p>`}
        ${
          unharmed.length
            ? subFold(
                `Unharmed (${unharmed.length})`,
                `<div class="space-y-2">${unharmed.map(row).join("")}</div>`,
                {
                  key: "unharmed",
                  open: openFolds.has("unharmed"),
                  cls: "mt-1",
                },
              )
            : ""
        }
      </div>`,
    {
      key: "losses",
      open: openFolds.has("losses"),
      summary: `${damaged.length} unit${damaged.length === 1 ? "" : "s"} hit${conceded ? ` · <span class="text-wh-red font-mono">${conceded} VP</span>` : ""}`,
    },
  );
}

/** Folded sections left open (Losses, Unharmed): kept across re-renders */
const openFolds = new Set();

/** Remember which folds are open, so recording a loss doesn't close them */
export function bindLossFolds() {
  /** @type {NodeListOf<HTMLDetailsElement>} */ (
    document.querySelectorAll("details[data-fold]")
  ).forEach((el) => {
    el.addEventListener("toggle", () => {
      if (el.open) openFolds.add(el.dataset.fold);
      else openFolds.delete(el.dataset.fold);
    });
  });
}

/**
 * A model that regrows Wounds (a War Hydra's If One Head Is Severed…): a pip
 * per Wound, filled for those left; tapping a lost one regrows up to it
 * @param {import("../types").Unit} unit
 * @returns {string}
 */
export function renderRegrowWounds(unit) {
  const { max, lost } = casualtiesOf(unit);
  const left = max - lost;
  const pips = Array.from({ length: max }, (_, i) => {
    const w = i + 1;
    if (w <= left)
      return `<span class="p-1" aria-hidden="true"><span class="block w-3.5 h-3.5 rounded-full bg-wh-accent"></span></span>`;
    return `<button type="button" data-regrow-unit="${unit.id}" data-max="${max}" data-wounds="${w}"${left === 0 ? " disabled" : ""}
      class="group p-1 cursor-pointer disabled:cursor-default" aria-label="Regrow to ${w} Wounds" title="Regrow to ${w} Wounds"><span class="block w-3.5 h-3.5 rounded-full border-2 border-wh-muted group-enabled:group-hover:border-wh-accent transition-colors"></span></button>`;
  }).join("");
  return `<div class="flex items-center gap-1 mt-1 text-xs text-wh-muted">Heads
    <span class="flex items-center ml-1" role="group" aria-label="Wounds left">${pips}</span>
    <span class="font-mono">${left}/${max}</span></div>`;
}
