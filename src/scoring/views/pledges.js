/**
 * The Pledges of Honour panel (Bretonnia), for the Scoring step
 */
import { renderPanel } from "../../widgets/render.js";

/**
 * Bretonnian Pledges of Honour sworn in this army, for the Scoring step:
 * most win or lose Victory Points at the end of the battle.
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function pledgesView(army) {
  /** @type {Map<string, { item: import("../../types").ResolvedMagicItem, units: string[] }>} */
  const sworn = new Map();
  for (const unit of army.units)
    for (const item of unit.magicItems || []) {
      if (item?.type !== "pledge") continue;
      let pledge = sworn.get(item.name);
      if (!pledge) sworn.set(item.name, (pledge = { item, units: [] }));
      pledge.units.push(unit.name);
    }
  if (sworn.size === 0) return null;
  return {
    colour: "rules",
    title: "Pledges of Honour",
    rows: [...sworn.values()].map(({ item, units }) => ({
      unitId: `pledge:${item.name}`,
      name: item.name,
      icons: "",
      pills: [],
      lines: [
        { text: item.effect, tint: /** @type {const} */ ("muted") },
        { text: units.join(", ") },
      ],
      chips: [],
      bands: [],
      joined: [],
    })),
  };
}

/** @param {import("../../types").Army} army */
export const renderPledgesContext = (army) => renderPanel(pledgesView(army));
