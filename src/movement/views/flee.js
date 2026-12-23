/**
 * The Flee panel: units whose Flee roll differs from 2D6" (movement/rules/flee.js)
 */
import { joinedCharacters } from "../../core/rules/characters.js";
import { plainLabel } from "../../utils/unit-name.js";
import { renderPanel } from "../../widgets/render.js";
import { fleeRoll } from "../rules/flee.js";
import { currentGame } from "../../state.js";
import { isCharacter } from "../../utils/unit-profile.js";

/**
 * Flee Rolls: one row per kind of roll that differs from 2D6, its dice in
 * the pill and the units that make it under
 * @param {import("../../types").Army} army
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function fleeView(army) {
  const { isJoined, joinedTo } = joinedCharacters(army, {}, currentGame());
  /** @type {Map<string, { roll: NonNullable<ReturnType<typeof fleeRoll>>, names: string[] }>} */
  const groups = new Map();
  for (const u of army.units) {
    if (isCharacter(u) && isJoined(u.id)) continue;
    const roll = fleeRoll(u, joinedTo(u.id));
    if (!roll) continue;
    const key = JSON.stringify(roll);
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { roll, names: [] }));
    group.names.push(plainLabel(u));
  }
  if (groups.size === 0) return null;
  return {
    colour: "movement",
    title: "Flee Rolls",
    intro: `<p class="text-xs text-wh-muted">These units roll their flee distance differently, or may roll extra dice:</p>`,
    rows: [...groups.entries()].map(([key, { roll, names }]) => ({
      unitId: `flee:${key}`,
      name: [
        roll.swiftstride ? "Swiftstride" : "",
        roll.resolute ? "Resolute" : "",
        roll.rerollOnes ? "Re-roll 1s" : "",
      ]
        .filter(Boolean)
        .join(" \u00B7 "),
      icons: "",
      pills: [
        {
          label: "Flee",
          value: `2D6${roll.swiftstride ? " + D6 optional" : ""}${roll.resolute ? " \u22121" : ""}`,
          tint: "movement",
        },
      ],
      lines: [
        { text: names.join(", ") },
        {
          text: [
            roll.swiftstride ? "Swiftstride: may roll an additional D6" : "",
            roll.resolute ? "Resolute: \u22121 (minimum 1)" : "",
            roll.rerollOnes ? "Re-roll natural 1s" : "",
          ]
            .filter(Boolean)
            .join(" \u00B7 "),
          tint: "muted",
        },
      ],
      chips: [],
      bands: [],
      joined: [],
    })),
  };
}

/** @param {import("../../types").Army} army */
export const renderFleeContext = (army) => renderPanel(fleeView(army));
