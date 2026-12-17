/**
 * The parts every panel's unit row starts from (a RowView): its name and
 * count, role icons, and its chips at this step. Panels add their pills,
 * lines and bands. (docs/superpowers/specs/2026-12-15-shared-blocks-design.md)
 */
import { unitNameParts } from "../../utils/unit-name.js";
import { roleTags } from "../../utils/roles.js";
import { takeUnitChips } from "./chip-coverage.js";
import { unitEffects } from "../rules/effects.js";
import { currentGame } from "../../state.js";

/**
 * A unit's row: name, count, role icons, and its chips no panel showed
 * yet, unless the panel gives its own (then the unit isn't covered: the
 * Units panel may still show the rest)
 * @param {import("../../types").Unit} u
 * @param {Partial<import("../../widgets/types").RowView>} [over]
 * @returns {import("../../widgets/types").RowView}
 */
export function rowOf(u, over = {}) {
  return {
    unitId: u.id,
    ...unitNameParts(u),
    icons: roleTags(u),
    pills: [],
    lines: [],
    chips: over.chips ?? takeUnitChips(u.id),
    bands: [],
    joined: [],
    ...over,
  };
}

/**
 * A character with a unit, named on the unit's row (its chips show on the
 * unit's)
 * @param {import("../../types").Unit} c
 * @returns {import("../../widgets/types").RowView}
 */
export function joinedRow(c) {
  return rowOf(c, { chips: [] });
}

/**
 * The effects on a unit and its characters, as a band (none: no band)
 * @param {import("../../types").Army} army
 * @param {string} unitId
 * @param {(e: import("../../state.js").ActiveEffect) => boolean} [only]
 * @returns {import("../../widgets/types").Band[]}
 */
export function effectsBands(army, unitId, only) {
  const effects = unitEffects(
    army,
    unitId,
    only ?? (() => true),
    currentGame(),
  );
  return effects.length ? [{ kind: "effects", effects }] : [];
}
