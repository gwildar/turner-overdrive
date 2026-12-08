/**
 * Flee rolls (rulebook p. 132): a fleeing unit moves 2D6". Listed only for
 * units whose roll differs: Swiftstride (+D6 if it chooses, p. 178),
 * Resolute (-1, minimum 1) and re-rolls of natural 1s.
 */
import { hasRule } from "../helpers.js";
import { isCharacter, joinedCharacters } from "../utils/characters.js";
import { unitLabel } from "../utils/unit-name.js";
import { panel } from "./panel.js";

/** Rules and items that let a unit re-roll natural 1s on Flee rolls */
const REROLL_ONES_RULES = ["finest warhorses"];
const REROLL_ONES_ITEMS = ["Da Banner of Da Nomadz"];

/**
 * How a unit's Flee roll differs from 2D6, or null if it doesn't
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} [joined] - characters with the unit
 * @returns {{ swiftstride: boolean, resolute: boolean, rerollOnes: boolean } | null}
 */
export function fleeRoll(unit, joined = []) {
  const everyone = [unit, ...joined];
  // only a unit that consists entirely of Swiftstride models
  const swiftstride = everyone.every((m) => hasRule(m, "swiftstride"));
  const resolute = hasRule(unit, "resolute");
  const rerollOnes =
    REROLL_ONES_RULES.some((id) => hasRule(unit, id)) ||
    everyone.some((m) =>
      (m.magicItems || []).some((i) => REROLL_ONES_ITEMS.includes(i?.name)),
    );
  if (!swiftstride && !resolute && !rerollOnes) return null;
  return { swiftstride, resolute, rerollOnes };
}

const DIE =
  "rounded bg-wh-phase-movement/15 px-1.5 py-0.5 font-mono text-sm font-bold text-wh-phase-movement";

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderFleeContext(army) {
  const { isJoined, joinedTo } = joinedCharacters(army);
  const rows = army.units
    .filter((u) => !(isCharacter(u) && isJoined(u.id)))
    .map((u) => ({ unit: u, roll: fleeRoll(u, joinedTo(u.id)) }))
    .filter(({ roll }) => roll);
  if (rows.length === 0) return "";

  // one row per kind of roll, listing the units that make it
  /** @type {Map<string, { roll: NonNullable<ReturnType<typeof fleeRoll>>, names: string[] }>} */
  const groups = new Map();
  for (const { unit, roll } of rows) {
    if (!roll) continue;
    const key = JSON.stringify(roll);
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { roll, names: [] }));
    group.names.push(unitLabel(unit));
  }

  return panel(
    "movement",
    "Flee Rolls",
    `
      <p class="text-xs text-wh-muted mb-2">These units roll their flee distance differently, or may roll extra dice:</p>
      <div class="space-y-1">
        ${[...groups.values()]
          .map(({ roll, names }) => {
            const notes = [
              roll.swiftstride ? "Swiftstride: may roll an additional D6" : "",
              roll.resolute ? "Resolute: \u22121 (minimum 1)" : "",
              roll.rerollOnes ? "Re-roll natural 1s" : "",
            ].filter(Boolean);
            const dice = `<span class="${DIE}">2D6</span>${roll.swiftstride ? `<span class="text-wh-muted text-xs">+</span><span class="${DIE} border border-dashed border-wh-phase-movement bg-transparent opacity-80">D6</span><span class="text-wh-muted text-[10px]">optional</span>` : ""}${roll.resolute ? `<span class="font-mono text-sm text-wh-red">\u22121</span>` : ""}`;
            return `
          <div class="text-sm py-1.5 px-2 rounded bg-wh-card">
            <div class="flex justify-between items-center gap-2">
              <span class="text-[11px] text-wh-muted">${notes.join(" \u00B7 ")}</span>
              <span class="flex items-center gap-1 shrink-0">${dice}</span>
            </div>
            <p class="text-wh-text mt-1">${names.join(", ")}</p>
          </div>`;
          })
          .join("")}
      </div>`,
  );
}
