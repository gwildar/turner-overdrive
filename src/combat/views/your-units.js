/**
 * Your Units, in your opponent's turn: each unit's Ld, defences and loss
 * controls, with Look Out, Sir! for its characters
 */
import { currentGame } from "../../state.js";
import { unitNameParts } from "../../utils/unit-name.js";
import { casualtyBand } from "../../core/views/casualty-band.js";
import { takeUnitChips } from "../../core/views/chip-coverage.js";
import { renderPanel } from "../../widgets/render.js";
import { buildDefensiveStatsEntries } from "../rules/your-units-data.js";
import { ruleKey } from "../../utils/rules.js";
import { roleTags } from "../../utils/roles.js";
import { destroyedLast, destroyedRow } from "./destroyed-row.js";
import { defenceBadges, defenceValue } from "./defence.js";
import {
  aidLinesOf,
  cardContext,
  effectsBand,
  ldPill,
  lostRegen,
  woundsFraction,
} from "./card-context.js";

/**
 * Look Out, Sir! on a joined character's line: 2+ (⟳ a re-roll), or
 * greyed out with why not
 * @param {import("../../data/types").LookOutSir | null | undefined} los
 * @returns {string}
 */
export function lookOutSirBadge(los) {
  if (!los) return "";
  if (!los.can)
    return `<span class="text-wh-muted opacity-60 font-mono text-xs line-through" title="Look Out, Sir!: ${los.reason}" data-look-out-sir="no">\u{1F64B}LOS</span><span class="text-wh-muted text-xs">${los.reason}</span>`;
  const reroll = los.reroll
    ? los.reroll === "once-per-turn"
      ? " \u27F3 once per turn"
      : " \u27F3"
    : "";
  const title = `Look Out, Sir!: a hit from their shooting or magic goes to the unit on a 2+${los.reroll ? ` (re-roll a failure${los.reroll === "once-per-turn" ? ", once per turn" : ""})` : ""}. Needs ${los.need}+ rank and file.`;
  return `<span class="text-wh-warn font-mono text-xs" title="${title}" data-look-out-sir="yes">\u{1F64B}LOS:2+${reroll}</span>`;
}

/**
 * Role icons, as every panel's rows have them
 * @param {import("./card-context.js").CardContext} ctx
 * @param {string} id
 */
function iconsOf(ctx, id) {
  const unit = ctx.units.get(id);
  return unit ? roleTags(unit) : "";
}

/**
 * Shot at: a war machine loses the machine's Wounds, not the crew's
 * @param {string} w
 * @param {import("../../core/types").Casualties | undefined} c
 */
const machineWounds = (w, c) =>
  c?.kind === "wounds" && c.lost ? woundsFraction(c.max - c.lost, c.max) : w;

/**
 * @param {import("../types").DefensiveStats} p
 * @param {import("../../core/types").Casualties | undefined} c
 * @param {string} [extra]
 * @returns {import("../../widgets/types").Line}
 */
const defences = (p, c, extra = "") => ({
  text: `<span class="flex items-center gap-2 flex-wrap"><span class="font-mono text-sm">T:${defenceValue(p, "t")}</span><span class="font-mono text-sm">W:${machineWounds(p.w, c)}</span>${defenceBadges(p)}${p.hasEvasive ? '<span class="text-wh-regen font-mono text-xs">\u{1F3C3}\u200D\u2640\uFE0FEvasive</span>' : ""}${extra}</span>`,
});

/**
 * A character joined to the unit: its defences, Look Out, Sir! and losses
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").DefensiveRow["chars"][number]} c
 * @returns {import("../../widgets/types").RowView}
 */
function joinedRow(ctx, c) {
  const head = {
    unitId: c.id,
    name: `${c.name}${c.mount ? ` (${c.mount})` : ""}`,
    icons: iconsOf(ctx, c.id),
  };
  if (c.casualties?.destroyed)
    return destroyedRow(head, c.casualties, ctx.units.get(c.id), {
      character: true,
    });
  return {
    ...head,
    pills: c.ld ? [ldPill(c.ld, null, c.was?.ld)] : [],
    lines: [
      defences(c, c.casualties, lookOutSirBadge(c.lookOutSir)),
      ...aidLinesOf(ctx, c.id),
    ],
    chips: [],
    bands: c.casualties
      ? [
          casualtyBand(c.id, c.casualties, {
            character: true,
            context: "shooting",
          }),
        ]
      : [],
    joined: [],
  };
}

/**
 * A unit's row, its joined characters after it
 * @param {import("./card-context.js").CardContext} ctx
 * @param {import("../types").DefensiveRow} r
 * @returns {import("../../widgets/types").RowView}
 */
function unitRow(ctx, r) {
  const head = {
    unitId: r.id,
    ...unitNameParts(r),
    icons: iconsOf(ctx, r.id),
  };
  if (r.casualties?.destroyed)
    return destroyedRow(head, r.casualties, ctx.units.get(r.id));
  return {
    ...head,
    pills: [ldPill(r.ld, r.ldWithRanks, r.was?.ld)],
    // the aids it lends on lines of their own, as on the combat cards
    lines: [defences(r, r.casualties), ...aidLinesOf(ctx, r.id)],
    chips: takeUnitChips(r.id, {
      skip: (c) =>
        ruleKey(c.name) === "regeneration" && lostRegen(ctx, r.id, r.regen),
    }),
    bands: [
      ...effectsBand(ctx, [r.id, ...(r.chars ?? []).map((c) => c.id)]),
      ...(r.casualties
        ? [casualtyBand(r.id, r.casualties, { context: "shooting" })]
        : []),
    ],
    joined: (r.chars || []).map((c) => joinedRow(ctx, c)),
  };
}

/**
 * Your Units, in their Strategy and Shooting: each unit's Ld, defences and
 * loss controls (a war machine loses the machine's Wounds), its joined
 * characters after it with theirs and Look Out, Sir!
 * @param {import("../../types").Army} army
 * @param {{ intro?: string }} [opts]
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function defensiveView(
  army,
  { intro = "Record casualties from their shooting and magic here." } = {},
) {
  const game = currentGame();
  const rows = buildDefensiveStatsEntries(army, game);
  if (rows.length === 0) return null;
  // the Ld aids by each row (👑, 🚩, a vow's helm, 🧌), as on the cards
  const ctx = cardContext(army, undefined, game);
  return {
    colour: "phase",
    title: "Your Units",
    intro: `<p class="text-xs text-wh-muted pt-2">${intro}</p>`,
    rows: destroyedLast(rows).map((r) => unitRow(ctx, r)),
  };
}

/**
 * @param {import("../../types").Army} army
 * @param {{ intro?: string }} [opts]
 */
export const renderDefensiveStatsContext = (army, opts) =>
  renderPanel(defensiveView(army, opts));
