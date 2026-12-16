/**
 * The one renderer: a panel's description to its markup. Panels say what
 * they show (PanelView); this decides how every one of them looks.
 * (docs/superpowers/specs/2026-12-15-shared-blocks-design.md)
 */
import { panel, fold } from "./panel.js";
import { pill, lines, chipStrip, band, BAND, GROUND } from "./blocks.js";

/**
 * A unit's bands: its head (name, icons, count, pills, lines, chips), its
 * other bands, then each joined character's after a "↳ Joined:" strip,
 * shaded a step lighter than its unit (the strip a step more)
 * @param {import("../types").RowView} row
 * @param {string} [ground] - its bands' ground
 * @returns {string}
 */
export function renderRow(row, ground = GROUND.unit) {
  // the name and count on one line; its tags after them, wrapping under
  // when there's no room ("👑 GENERAL ✨ WIZARD" after a long name). A long
  // name ends in an ellipsis; its count always shows
  const name = `<span class="flex flex-wrap items-baseline gap-x-1 min-w-0 text-wh-text text-sm font-semibold${row.struck ? " line-through opacity-60" : ""}" data-row-name><span class="flex items-baseline gap-x-1 min-w-0 whitespace-nowrap"><span class="truncate">${row.name}</span>${row.count ? ` <span class="shrink-0 text-wh-muted font-normal">${row.count}</span>` : ""}</span>${row.icons ? ` ${row.icons}` : ""}</span>`;
  const pills = row.pills.length
    ? // the pills keep their size (the name gives way), up to 65% of the
      // row: a longer one (a flyer's Move) is cut short
      `<span class="flex gap-1 min-w-0 shrink-0 max-w-[65%] justify-end" data-row-pills>${row.pills.map(pill).join("")}</span>`
    : "";
  const head = `<div class="${ground} ${BAND}" data-row="${row.unitId}"><div class="flex justify-between items-center gap-2">${name}${pills}</div>${lines(row.lines)}${chipStrip(row.chips)}</div>`;
  const joined = row.joined.map(joinedRow).join("");
  // one element per card, for finding it (no look of its own)
  return `<div data-card="${row.unitId}">${head}${row.bands.map((b) => band(b, ground)).join("")}${joined}</div>`;
}

/**
 * A character with the unit: its strip ("↳ Joined: Duke 👑", its pills on
 * the right) is its head, so its name shows once; what else it has
 * follows on the joined ground
 * @param {import("../types").RowView} c
 */
function joinedRow(c) {
  const name = `<span class="whitespace-nowrap${c.struck ? " line-through opacity-60" : ""}" data-row-name>${c.name}</span>${c.icons ? ` ${c.icons}` : ""}${c.count ? ` <span>${c.count}</span>` : ""}`;
  const pills = c.pills.length
    ? `<span class="flex gap-1 min-w-0 justify-end normal-case tracking-normal" data-row-pills>${c.pills.map(pill).join("")}</span>`
    : "";
  const strip = `<div class="bg-wh-joined-head ${BAND}" data-row="${c.unitId}"><div class="flex justify-between items-center gap-2 text-[11px] uppercase tracking-wide text-wh-muted"><span class="flex flex-wrap items-baseline gap-x-1 min-w-0"><span class="whitespace-nowrap">\u21B3 Joined:</span> ${name}</span>${pills}</div></div>`;
  const own =
    c.lines.length || c.chips.length
      ? `<div class="${GROUND.joined} ${BAND}">${lines(c.lines)}${chipStrip(c.chips)}</div>`
      : "";
  const bands = c.bands.map((b) => band(b, GROUND.joined)).join("");
  return `<div data-joined><div data-card="${c.unitId}">${strip}${own}${bands}</div></div>`;
}

/**
 * A panel: its title, a note, its units, and anything else it shows;
 * nothing when it has nothing to show
 * @param {import("../types").PanelView | null} view
 * @returns {string}
 */
export function renderPanel(view) {
  if (!view || (!view.rows.length && !view.after && !view.more)) return "";
  const pad = (/** @type {string | undefined} */ html) =>
    html ? `<div class="px-3 pb-2">${html}</div>` : "";
  // what follows the units (a Miscast table) is set apart from the last
  // one, as units are from each other (style.css)
  const after = view.after
    ? `<div data-after class="px-3 py-2">${view.after}</div>`
    : "";
  // more rows, folded away (their summary in a band of its own)
  const more = view.more
    ? `<details class="group/sub" data-fold="${view.more.key}"${view.more.open ? " open" : ""}><summary class="${BAND} bg-wh-card cursor-pointer select-none list-none text-xs font-semibold text-wh-muted hover:text-wh-text flex items-baseline gap-1.5"><span class="transition-transform group-open/sub:rotate-90" aria-hidden="true">\u25B8</span>${view.more.summary}</summary>${view.more.rows.map((r) => renderRow(r)).join("")}</details>`
    : "";
  const body = `${pad(view.intro)}${view.rows.map((r) => renderRow(r)).join("")}${more}${after}`;
  return view.fold
    ? fold(view.colour, view.title, body, { ...view.fold, flush: true })
    : panel(view.colour, view.title, body, { flush: true });
}
