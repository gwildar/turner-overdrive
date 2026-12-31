/**
 * Leadership for a Rally list (a musician's +1) or a Break Test, with the
 * aids a unit may use
 */
import { currentGame } from "../../state.js";
import { joinedRow } from "../../core/views/row-view.js";
import { ruleIcon } from "../../core/views/rule-icon.js";
import { takeUnitChips } from "../../core/views/chip-coverage.js";
import { plainLabel, unitNameParts } from "../../utils/unit-name.js";
import { renderPanel } from "../../widgets/render.js";
import { buildCombatLeadershipData } from "../rules/leadership-data.js";
import { cardContext, nameParts } from "./card-context.js";

/**
 * @param {import("../../types").Army} army
 * @param {string} [title]
 * @returns {import("../../widgets/types").PanelView | null}
 * @param {{ rally?: boolean, only?: (unitIds: string[]) => boolean }} [opts] -
 *   rally: a Rally list (a musician adds +1); only: which units, by the ids
 *   of the unit and its joined characters
 */
export function leadershipView(
  army,
  title = "Break Test",
  { rally = false, only = () => true } = {},
) {
  const game = currentGame();
  const lead = buildCombatLeadershipData(army, game);
  const rows = lead.rows.filter((r) => only([r.id, ...(r.charIds ?? [])]));
  if (rows.length === 0) return null;
  // the General's and BSB's aids by each Ld, as on the combat cards
  const ctx = cardContext(army, lead, game);
  return {
    colour: "phase",
    title,
    rows: rows.map((r) => {
      const unit = ctx.units.get(r.id);
      const { icons, chips: aidChips } = nameParts(ctx, unit);
      const ld = parseInt(r.ld);
      const withMusician =
        rally && r.hasMusician && ld < 10 ? String(Math.min(10, ld + 1)) : null;
      const musician =
        rally && r.hasMusician
          ? ` ${ruleIcon("Steadying Rhythm", "\u{1F3BA}", "Musician: Steadying Rhythm (+1 Ld to rally)", { owner: plainLabel(r), version: unit?.rulesVersion })}`
          : "";
      const aidKeys = new Set(aidChips.map((c) => c.chip.key));
      return {
        unitId: r.id,
        ...unitNameParts(r),
        icons: icons + musician,
        pills: [
          withMusician
            ? {
                label: "Ld",
                value: withMusician,
                was: r.ldWas ?? r.ld,
                tint: "accent",
                title: "Leadership to rally (musician's Steadying Rhythm: +1)",
              }
            : {
                label: "Ld",
                value: `${r.ld}${!rally && r.ldAlt ? `/${r.ldAlt}` : ""}`,
                ...(r.ldWas ? { was: r.ldWas } : {}),
                tint: "accent",
                title: "Leadership",
              },
        ],
        lines: [],
        chips: [
          ...aidChips.map((c) => c.chip),
          ...(r.id
            ? takeUnitChips(r.id, { skip: (c) => aidKeys.has(c.key) })
            : []),
        ],
        bands: [],
        joined: (r.charIds ?? [])
          .map((id) => ctx.units.get(id))
          .filter((c) => c !== undefined)
          .map((c) => {
            // a joined General's or BSB's aid shows with them
            const parts = nameParts(ctx, c);
            return {
              ...joinedRow(c),
              icons: parts.icons,
              chips: parts.chips.map((a) => a.chip),
            };
          }),
      };
    }),
  };
}

/**
 * Leadership: Rally (with a musician's +1) or Break Test
 * @param {import("../../types").Army} army
 * @param {string} [title]
 * @param {{ rally?: boolean }} [opts]
 */
export const renderCombatLeadershipContext = (army, title, opts) =>
  renderPanel(leadershipView(army, title, opts));
