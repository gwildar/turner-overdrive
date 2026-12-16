/**
 * The Units panel: the units no other panel showed, with their chips
 */
/**
 * Rules and items as chips on the units they belong to, each opening a
 * bottom-sheet modal with what it does at this step. A few rules players
 * must not miss (Impetuous, Terror…) also show their text under the chips.
 *
 *   const info = stepInfo(army, "declare-charges", "movement");
 *   html += unitChips(info, unit.id);        // under a unit in a panel
 *   html += renderUnitsPanel(army, info);    // units no panel showed
 *
 * The modal is installed once (installInfoModal, in main.js) and opens any
 * [data-info] chip from what renderChip registered for it.
 */
import { unitNameParts } from "../utils/unit-name.js";
import { renderPanel } from "../widgets/render.js";
import { roleTags } from "../utils/roles.js";
import { covered, remainingChips, unitChipList } from "./chip-coverage.js";

/** @typedef {import("../types").Chip} Chip */

/**
 * Units with rules or items at this step that no panel showed
 * @param {import("../types").Army} army
 * @param {Map<string, Chip[]>} info
 * @param {string} [title]
 * @param {{ extraBands?: (unit: import("../types").Unit) => import("../types").Band[] }} [opts] -
 *   more for a unit's row (a War Hydra's heads on Command)
 * @returns {import("../types").PanelView | null}
 */
export function unitsView(
  army,
  info,
  title = "Units",
  { extraBands = () => [] } = {},
) {
  const rest = army.units.filter(
    (u) => remainingChips(info, u.id).length && !covered.has(u.id),
  );
  if (rest.length === 0) return null;
  return {
    colour: "rules",
    title,
    rows: rest.map((u) => ({
      unitId: u.id,
      ...unitNameParts(u),
      icons: roleTags(u),
      pills: [],
      lines: [],
      chips: unitChipList(info, u.id),
      bands: extraBands(u),
      joined: [],
    })),
  };
}

/**
 * @param {import("../types").Army} army
 * @param {Map<string, Chip[]>} info
 * @param {string} [title]
 * @param {Parameters<typeof unitsView>[3]} [opts]
 */
export const renderUnitsPanel = (army, info, title, opts) =>
  renderPanel(unitsView(army, info, title, opts));
