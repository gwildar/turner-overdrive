/**
 * A unit's casualty row: models or Wounds lost, Fleeing, Destroyed, Standard lost, and the VP it gives away (on combat cards and in the Losses panel)
 */
import { crewKey, companionsKey } from "../rules/casualties.js";
import { trackedControls } from "./tracked.js";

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
 * A stepper counting down from the start: what's left (− loses one, +
 * takes one back)
 * @param {string} label
 * @param {string} key - the unit's id, or its crew's
 * @param {number} lost
 * @param {number} max
 * @returns {import("../../widgets/types").Counter}
 */
function stepper(label, key, lost, max) {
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
}
/** @param {string} label @param {number} left @param {number} max */
const fixed = (label, left, max) => ({ label, value: left, max });

/**
 * Its steppers: models or Wounds (and companions); a war machine's machine
 * and crew, where only the crew can be hit in combat, only the machine
 * when shot at: the other is shown, not edited
 * @param {string} unitId
 * @param {import("../types").Casualties} c
 * @param {"combat" | "shooting" | "any"} context
 * @returns {import("../../widgets/types").Counter[]}
 */
function countersOf(unitId, c, context) {
  return c.crew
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
 * @returns {Extract<import("../../widgets/types").Band, { kind: "controls" }>}
 */
export function casualtyBand(
  unitId,
  c,
  { character = false, context = "any" } = {},
) {
  const tracked = trackedControls(unitId, c.tracked ?? []);
  const counters = [...countersOf(unitId, c, context), ...tracked.counters];
  /**
   * @param {string} status
   * @param {string} label
   * @param {boolean} pressed
   * @param {"warn" | "danger"} look
   * @returns {import("../../widgets/types").Control}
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
      ...tracked.controls,
      ...(character || c.destroyed
        ? []
        : [toggle("fleeing", "Fleeing", c.fleeing, "warn")]),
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
