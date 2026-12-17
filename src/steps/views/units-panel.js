/**
 * The Units panel: the units no other panel showed, with their chips
 */
import { unitNameParts } from "../../utils/unit-name.js";
import { renderPanel } from "../../widgets/render.js";
import { roleTags } from "../../utils/roles.js";
import {
  isCovered,
  remainingChips,
  unitChipList,
} from "../../core/views/chip-coverage.js";

/** @typedef {import("../../widgets/types").Chip} Chip */

/**
 * Units with rules or items at this step that no panel showed
 * @param {import("../../types").Army} army
 * @param {Map<string, Chip[]>} info
 * @param {string} [title]
 * @param {{ extraBands?: (unit: import("../../types").Unit) => import("../../widgets/types").Band[] }} [opts] -
 *   more for a unit's row (a War Hydra's heads on Command)
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function unitsView(
  army,
  info,
  title = "Units",
  { extraBands = () => [] } = {},
) {
  const rest = army.units.filter(
    (u) => remainingChips(info, u.id).length && !isCovered(u.id),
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
 * @param {import("../../types").Army} army
 * @param {Map<string, Chip[]>} info
 * @param {string} [title]
 * @param {Parameters<typeof unitsView>[3]} [opts]
 */
export const renderUnitsPanel = (army, info, title, opts) =>
  renderPanel(unitsView(army, info, title, opts));
