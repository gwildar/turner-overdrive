/**
 * Recording losses and showing what they cost: the casualty row on combat
 * cards and in the Losses panel (models or Wounds lost; Fleeing,
 * Destroyed, Standard lost; the VP it gives away), and the Scoring step's
 * running totals. Bound by bindFormationControls (src/context/formation.js).
 */
import { renderPanel } from "../widgets/render.js";
import { rowOf } from "./row-view.js";
import {
  armyLosses,
  casualtiesOf,
  crewKey,
  companionsKey,
} from "./casualties.js";
import {
  getScores,
  getRound,
  getIsOpponentTurn,
  getScenarioOptions,
} from "../state.js";
import { bandBody } from "../widgets/blocks.js";

/** Strategic Locations: VP for each location held at the end of a turn */
const STRATEGIC_LOCATION_VP = 30;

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
 * start, and Fleeing / Destroyed / Standard lost, and what the losses give
 * away. A joined character: its Wounds and Slain only (it flees with its
 * unit). context: "combat" or "shooting" lets a war machine lose only its
 * crew's or only the machine's Wounds; "any" both.
 * @param {string} unitId
 * @param {import("../types").Casualties} c
 * @param {{ character?: boolean, context?: "combat" | "shooting" | "any" }} [opts]
 * @returns {Extract<import("../types").Band, { kind: "controls" }>}
 */
export function casualtyBand(
  unitId,
  c,
  { character = false, context = "any" } = {},
) {
  /**
   * a stepper counting down from the start: what's left (− loses one, +
   * takes one back)
   * @param {string} label
   * @param {string} key - the unit's id, or its crew's
   * @param {number} lost
   * @param {number} max
   * @returns {import("../types").Counter}
   */
  const stepper = (label, key, lost, max) => {
    const crew = label === "Crew" ? " (crew)" : "";
    const hook = (/** @type {string} */ delta) => ({
      casualtyUnit: key,
      delta,
      max: String(max),
    });
    return {
      label,
      value: max - lost,
      max,
      minus: hook("1"),
      plus: hook("-1"),
      aria: { minus: `One more lost${crew}`, plus: `One fewer lost${crew}` },
    };
  };
  // only the crew can be hit in combat, only the machine when shot at:
  // the other is shown, not edited
  /** @param {string} label @param {number} left @param {number} max */
  const fixed = (label, left, max) => ({ label, value: left, max });
  const counters = c.crew
    ? [
        context === "combat"
          ? fixed("Machine", c.max - c.lost, c.max)
          : stepper("Machine", unitId, c.lost, c.max),
        context === "shooting"
          ? fixed("Crew", c.crew.left, c.crew.max)
          : stepper("Crew", crewKey(unitId), c.crew.lost, c.crew.max),
      ]
    : [
        stepper(
          c.kind === "models" ? "Models" : "Wounds",
          unitId,
          c.lost,
          c.max,
        ),
        ...(c.companions
          ? [
              stepper(
                c.companions.label,
                companionsKey(unitId),
                c.companions.lost,
                c.companions.max,
              ),
            ]
          : []),
      ];
  /**
   * @param {string} status
   * @param {string} label
   * @param {boolean} pressed
   * @param {"warn" | "danger"} look
   * @returns {import("../types").Control}
   */
  const toggle = (status, label, pressed, look) => ({
    label,
    data: { statusUnit: unitId, status },
    pressed,
    look,
  });
  const vp = vpLine(c);
  return {
    kind: "controls",
    counters,
    controls: [
      ...(character ? [] : [toggle("fleeing", "Fleeing", c.fleeing, "warn")]),
      toggle(
        "destroyed",
        character || c.kind === "wounds" ? "Slain" : "Destroyed",
        c.destroyed,
        "danger",
      ),
      ...(c.hasStandard
        ? [toggle("standardLost", "Standard lost", c.standardLost, "danger")]
        : []),
    ],
    lines: vp ? [{ text: vp }] : [],
  };
}

/**
 * The casualty row as markup, for panels not yet drawn from descriptions
 * @param {string} unitId
 * @param {import("../types").Casualties} c
 * @param {Parameters<typeof casualtyBand>[2]} [opts]
 */
export const renderCasualtyControls = (unitId, c, opts) =>
  `<div class="mt-1 mb-2" data-casualty-row>${bandBody(casualtyBand(unitId, c, opts))}</div>`;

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
 * The Scoring step's running totals as rows: points still on the table,
 * VP conceded (as if the game ended now), locations held, bonuses
 * @param {import("../types").Army} army
 * @param {{ final?: boolean }} [opts] - final: the game is over
 * @returns {import("../types").PanelView}
 */
export function armyStatusView(army, { final = false } = {}) {
  const { totalPoints, pointsLeft, conceded, bonuses } = armyLosses(army);
  const held = locationsHeld();
  /**
   * @param {string} id
   * @param {string} name
   * @param {import("../types").Pill[]} pills
   * @param {import("../types").Line[]} [lines]
   * @returns {import("../types").RowView}
   */
  const row = (id, name, pills, lines = []) => ({
    unitId: `status:${id}`,
    name,
    icons: "",
    pills,
    lines,
    chips: [],
    bands: [],
    joined: [],
  });
  return {
    colour: "scoring",
    title: final ? "Final Score" : "Current Score",
    rows: [
      row("points", "Points on the table", [
        {
          label: "Pts",
          value: `${pointsLeft.toLocaleString()} / ${totalPoints.toLocaleString()}`,
          tint: "accent",
        },
      ]),
      row(
        "vp",
        "VP conceded",
        [
          {
            label: "VP",
            value: conceded.toLocaleString(),
            tint: conceded ? "shooting" : "muted",
            data: { vpConceded: "" },
          },
        ],
        final ? [] : [{ text: "if the game ended now", tint: "muted" }],
      ),
      ...(held
        ? [
            row(
              "held",
              `${held.label} held`,
              [
                {
                  label: "You",
                  value: `${held.total}${held.vpEach ? ` · ${held.total * held.vpEach} VP` : ""}`,
                  tint: "accent",
                  // for finding it
                  data: { locations: "" },
                },
                {
                  label: "Opp",
                  value: `${held.opponentTotal}${held.vpEach ? ` · ${held.opponentTotal * held.vpEach} VP` : ""}`,
                  tint: "muted",
                },
              ],
              final ? [] : [{ text: `${held.now} held now`, tint: "muted" }],
            ),
          ]
        : []),
      ...bonuses.map((b, n) =>
        row(`bonus:${n}`, b.label, [
          { label: "VP", value: `+${b.vp}`, tint: "shooting" },
        ]),
      ),
    ],
  };
}

/** @param {import("../types").Army} army @param {{ final?: boolean }} [opts] */
export const renderArmyStatus = (army, opts) =>
  renderPanel(armyStatusView(army, opts));

/**
 * A unit on the Losses panel: what's left, and its casualty controls
 * @param {{ unit: import("../types").Unit, c: import("../types").Casualties }} r
 * @param {"combat" | "shooting" | "any"} context
 * @returns {import("../types").RowView}
 */
function lossRow({ unit, c }, context) {
  return rowOf(unit, {
    chips: [],
    lines: [
      {
        text: `${c.crew ? `machine ${c.max - c.lost}/${c.max} · crew ${c.crew.left}/${c.crew.max} W` : `${c.left}/${c.max} ${c.kind === "models" ? "models" : "W"}${c.companions ? ` · ${c.companions.label.toLowerCase()} ${c.companions.left}/${c.companions.max}` : ""}`} · ${c.points}pts`,
        tint: "muted",
      },
    ],
    bands: [casualtyBand(unit.id, c, { context })],
    ...(c.destroyed ? { struck: true } : {}),
  });
}

/**
 * Losses: units that have taken any, with their controls; the rest folded
 * under "Unharmed" (open it to record a first casualty)
 * @param {import("../types").Army} army
 * @param {string} [title]
 * @param {"combat" | "shooting" | "any"} [context] - what can be hit now
 * @returns {import("../types").PanelView}
 */
export function lossesView(army, title = "Losses", context = "any") {
  const { rows } = armyLosses(army);
  /** @param {import("../types").Casualties} c */
  const hurt = (c) => c.lost > 0 || c.fleeing || c.destroyed || c.standardLost;
  const damaged = rows.filter((r) => hurt(r.c));
  const unharmed = rows.filter((r) => !hurt(r.c));
  const conceded = damaged.reduce((sum, r) => sum + r.c.vp, 0);
  return {
    colour: "scoring",
    title,
    fold: {
      key: "losses",
      open: openFolds.has("losses"),
      summary: `${damaged.length} unit${damaged.length === 1 ? "" : "s"} hit${conceded ? ` · <span class="text-wh-red font-mono">${conceded} VP</span>` : ""}`,
    },
    ...(damaged.length
      ? {}
      : { intro: `<p class="text-xs text-wh-muted pt-2">No losses yet.</p>` }),
    rows: damaged.map((r) => lossRow(r, context)),
    ...(unharmed.length
      ? {
          more: {
            summary: `Unharmed (${unharmed.length})`,
            key: "unharmed",
            open: openFolds.has("unharmed"),
            rows: unharmed.map((r) => lossRow(r, context)),
          },
        }
      : {}),
  };
}

/**
 * @param {import("../types").Army} army
 * @param {string} [title]
 * @param {"combat" | "shooting" | "any"} [context]
 */
export const renderLossesPanel = (army, title, context) =>
  renderPanel(lossesView(army, title, context));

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
 * A War Hydra's heads (If One Head Is Severed…): Wounds left as pips, each
 * one lost a button to regrow it
 * @param {import("../types").Unit} unit
 * @returns {import("../types").Band[]}
 */
export function regrowBands(unit) {
  const { max, lost } = casualtiesOf(unit);
  return [
    {
      kind: "controls",
      counters: [
        {
          label: "Heads",
          value: max - lost,
          max,
          pips: {
            hooks: { regrowUnit: unit.id, max: String(max) },
            valueKey: "wounds",
            aria: "Regrow to {n} Wounds",
          },
        },
      ],
      controls: [],
      lines: [],
    },
  ];
}
