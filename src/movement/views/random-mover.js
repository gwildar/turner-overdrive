import { takeUnitChips } from "../../core/views/chip-coverage.js";
import { unitNameParts } from "../../utils/unit-name.js";
import { randomMovement } from "../rules/movement.js";
import { roleTags } from "../../utils/roles.js";
import { renderPanel } from "../../widgets/render.js";

/**
 * Random Movers: each unit that moves by dice, its dice in the pill
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function randomMoverView(army) {
  const movers = army.units.flatMap((u) => {
    const move = randomMovement(u);
    return move ? [{ unit: u, move }] : [];
  });
  if (movers.length === 0) return null;
  return {
    colour: "movement",
    title: "Random Movers",
    rows: movers.map(({ unit: u, move }) => ({
      unitId: u.id,
      ...unitNameParts({ ...u, mount: u.mount?.mDice ? u.mount.name : null }),
      icons: roleTags(u),
      pills: move.dice.length
        ? [
            {
              label: "Move",
              value: move.dice.map((d) => `${d}"`).join(" / "),
              tint: "movement",
              title: "Roll for the maximum distance moved",
            },
          ]
        : [],
      lines: [
        ...(move.dice.length
          ? []
          : [
              { text: "Random Movement", tint: /** @type {const} */ ("muted") },
            ]),
        ...(move.dice.length > 1
          ? [
              {
                text: "Different dice in the unit: roll each and use the lowest.",
                tint: /** @type {const} */ ("muted"),
              },
            ]
          : []),
      ],
      chips: takeUnitChips(u.id),
      bands: [],
      joined: [],
    })),
  };
}

/** @param {import("../../types").Army} army */
export const renderRandomMoverContext = (army) =>
  renderPanel(randomMoverView(army));
