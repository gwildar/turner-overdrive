/**
 * The Losses and Army Status panels: each unit's casualty row
 * (casualty-band.js), and the Scoring step's running totals. Bound by bindFormationControls (src/steps/views/formation-controls.js).
 */
import { currentGame } from "../../state.js";
import { renderPanel } from "../../widgets/render.js";
import { rowOf } from "../../core/views/row-view.js";
import { casualtiesOf } from "../../core/rules/casualties.js";
import { locationsHeld } from "../rules/victory-points.js";
import { casualtyBand } from "../../core/views/casualty-band.js";
import { armyLosses } from "../../core/rules/army-losses.js";

/**
 * @param {string} id
 * @param {string} name
 * @param {import("../../widgets/types").Pill[]} pills
 * @param {import("../../widgets/types").Line[]} [lines]
 * @returns {import("../../widgets/types").RowView}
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

/**
 * Locations held, yours and the opponent's (and their VP)
 * @param {NonNullable<ReturnType<typeof locationsHeld>>} held
 * @param {boolean} final - the game is over
 */
const heldRow = (held, final) =>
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
  );

/**
 * The Scoring step's running totals as rows: points still on the table,
 * VP conceded (as if the game ended now), locations held, bonuses
 * @param {import("../../types").Army} army
 * @param {{ final?: boolean }} [opts] - final: the game is over
 * @returns {import("../../widgets/types").PanelView}
 */
export function armyStatusView(army, { final = false } = {}) {
  const game = currentGame();
  const { totalPoints, pointsLeft, conceded, bonuses } = armyLosses(army, game);
  const held = locationsHeld(game);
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
      ...(held ? [heldRow(held, final)] : []),
      ...bonuses.map((b, n) =>
        row(`bonus:${n}`, b.label, [
          { label: "VP", value: `+${b.vp}`, tint: "shooting" },
        ]),
      ),
    ],
  };
}

/** @param {import("../../types").Army} army @param {{ final?: boolean }} [opts] */
export const renderArmyStatus = (army, opts) =>
  renderPanel(armyStatusView(army, opts));

/**
 * A unit on the Losses panel: what's left, and its casualty controls
 * @param {{ unit: import("../../types").Unit, c: import("../../core/types").Casualties }} r
 * @param {"combat" | "shooting" | "any"} context
 * @returns {import("../../widgets/types").RowView}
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
 * @param {import("../../types").Army} army
 * @param {string} [title]
 * @param {"combat" | "shooting" | "any"} [context] - what can be hit now
 * @returns {import("../../widgets/types").PanelView}
 */
export function lossesView(army, title = "Losses", context = "any") {
  const { rows } = armyLosses(army, currentGame());
  /** @param {import("../../core/types").Casualties} c */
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
 * @param {import("../../types").Army} army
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
 * @param {import("../../types").Unit} unit
 * @returns {import("../../widgets/types").Band[]}
 */
export function regrowBands(unit) {
  const { max, lost } = casualtiesOf(unit, {}, currentGame());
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
