/**
 * The blocks every panel is drawn from: pills, chip strips, lines, buttons,
 * counters, weapon lines and the bands that hold them. Nothing here knows
 * a rule or an item: icons and colours come with the data.
 * (docs/superpowers/specs/2026-12-15-shared-blocks-design.md)
 */
import { renderChip, chipsHtml, escapeAttr } from "./chip.js";
import { effectLines } from "./effect-lines.js";
import { renderRulesTable } from "./rules-table.js";
import { subFold } from "./panel.js";
import { blastTemplateButton } from "../tools/launchers.js";

/** @typedef {import("./types").Tint} Tint */

/** Text colours, spelled out so Tailwind keeps them */
const TEXT = {
  accent: "text-wh-accent",
  movement: "text-wh-phase-movement",
  combat: "text-wh-phase-combat",
  shooting: "text-wh-phase-shooting",
  magic: "text-wh-magic",
  strategy: "text-wh-phase-strategy",
  muted: "text-wh-muted",
};

/** A pill's border and ground, by tint */
const PILL = {
  accent: "border-wh-accent/40 bg-wh-accent/10",
  movement: "border-wh-phase-movement/40 bg-wh-phase-movement/10",
  combat: "border-wh-phase-combat/40 bg-wh-phase-combat/10",
  shooting: "border-wh-phase-shooting/40 bg-wh-phase-shooting/10",
  magic: "border-wh-magic/40 bg-wh-magic/10",
  strategy: "border-wh-phase-strategy/40 bg-wh-phase-strategy/10",
  muted: "border-wh-border",
};

/** What a value was, struck out, and an arrow to what it is @param {string} was */
const wasThen = (was) =>
  `<span class="line-through opacity-60">${was}</span><span class="opacity-60 text-[9px] mx-0.5">▸</span>`;

/**
 * A number a spell changed: the old one (null: there was none), then the
 * new, not told apart by colour alone. A screen reader hears "3, was 2"
 * @param {string | null} was
 * @param {string} now
 */
export const changedValue = (was, now) =>
  `${was === null ? "" : `<span data-was aria-hidden="true">${wasThen(was)}</span>`}<span data-changed class="font-bold text-wh-ward">${now}</span>${was === null ? "" : `<span class="sr-only">, was ${was}</span>`}`;

/**
 * A labelled value: "LD 8", or "LD 6 ▸ 7" when something changed it
 * @param {import("./types").Pill} p
 */
export function pill(p) {
  const value = p.was ? `${wasThen(p.was)}${p.value}` : p.value;
  const tag = p.info ? "button" : "span";
  const attrs = `${p.info ? ` type="button" data-info="${escapeAttr(p.info)}"` : ""}${p.data ? ` ${hooks(p.data)}` : ""}${p.title ? ` title="${escapeAttr(p.title)}"` : ""}`;
  return `<${tag}${attrs} class="shrink min-w-0 truncate rounded-full border px-2 py-px font-mono text-xs whitespace-nowrap ${PILL[p.tint]} ${TEXT[p.tint]}${p.info ? " hover:brightness-125" : ""}"><span class="text-[9px] uppercase tracking-wide mr-1 opacity-80">${p.label}</span>${value}</${tag}>`;
}

/**
 * Chips, with the must-not-miss rules' text under them
 * @param {import("./types").Chip[]} chips
 */
export const chipStrip = (chips) => chipsHtml(chips);

/**
 * Lines of text: an optional bold lead, then the text
 * @param {import("./types").Line[]} ls
 */
export function lines(ls) {
  return ls
    .map((l) =>
      l.info
        ? `<button type="button" data-info="${escapeAttr(l.info)}" class="block w-full text-left text-xs mt-1 hover:brightness-125 ${l.tint ? TEXT[l.tint] : "text-wh-text"}">${l.icon ? `${l.icon} ` : ""}${l.lead ? `<span class="font-semibold">${l.lead}:</span> ` : ""}<span class="${l.lead ? "text-wh-muted" : ""}">${l.text}</span></button>`
        : `<p class="text-xs mt-1 ${l.tint ? TEXT[l.tint] : "text-wh-text"}">${l.icon ? `${l.icon} ` : ""}${l.lead ? `<span class="font-semibold">${l.lead}:</span> ` : ""}<span class="${l.lead ? "text-wh-text" : ""}">${l.text}</span></p>`,
    )
    .join("");
}

/**
 * A line as a span, in a row with others (a weapon's "Charge turn only")
 * @param {import("./types").Line} l
 */
function inlineNote(l) {
  const body = `${l.icon ? `${l.icon} ` : ""}${l.lead ? `<span class="font-semibold">${l.lead}:</span> ` : ""}${l.text}`;
  const look = `font-sans text-xs ${l.tint ? TEXT[l.tint] : "text-wh-text"}`;
  return l.info
    ? `<button type="button" data-info="${escapeAttr(l.info)}" class="${look} hover:brightness-125">${body}</button>`
    : `<span class="${look}">${body}</span>`;
}

/** camelCase hooks as data-* attributes */
const hooks = (/** @type {Record<string, string>} */ data) =>
  Object.entries(data)
    .map(
      ([k, v]) =>
        `data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${escapeAttr(v)}"`,
    )
    .join(" ");

/** A button's look, pressed or not */
function lookOf(/** @type {import("./types").Control} */ c) {
  if (c.look === "lost") return "border-wh-border text-wh-muted line-through";
  if (c.look === "pending")
    return "border-dashed border-wh-border text-wh-muted";
  if (!c.pressed)
    return "border-wh-border text-wh-muted hover:border-wh-accent";
  if (c.look === "warn")
    return "border-wh-warn/60 text-wh-warn-text bg-wh-warn/10";
  if (c.look === "on") return "border-wh-magic/60 text-wh-magic bg-wh-magic/10";
  if (c.look === "good")
    return "border-wh-phase-movement text-wh-phase-movement bg-wh-phase-movement/10";
  return "border-wh-red text-wh-red bg-wh-red/10";
}

const CHEVRON = `<svg aria-hidden="true" viewBox="0 0 10 6" class="w-2 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l4 4 4-4"/></svg>`;

/**
 * A button, with its hooks; a note after it ("lost")
 * @param {import("./types").Control} c
 */
export function control(c) {
  // the device's own list, unseen over a button's face (iOS zooms into a
  // list whose text is as small as a button's)
  if (c.options)
    return `<span class="relative inline-flex items-center gap-1.5 px-2 h-6 rounded border text-[11px] focus-within:ring-1 focus-within:ring-wh-accent ${lookOf(c)}"><span aria-hidden="true">${c.face}</span>${CHEVRON}<select ${hooks(c.data)} aria-label="${escapeAttr(c.label)}" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-wh-text bg-wh-card">${c.options.map((o) => `<option value="${escapeAttr(o.value)}"${o.selected ? " selected" : ""}>${o.label}</option>`).join("")}</select></span>`;
  const btn = `<button type="button" ${hooks(c.data)}${c.pressed != null ? ` aria-pressed="${c.pressed}"` : ""}${c.title ? ` title="${escapeAttr(c.title)}"` : ""} class="px-2 h-6 rounded border text-[11px] ${lookOf(c)}">${c.label}</button>`;
  return c.note
    ? `<span class="inline-flex items-center gap-2">${btn}<span class="text-[10px] text-wh-muted">${c.note}</span></span>`
    : btn;
}

/** A counter's − and + */
const STEP_BTN =
  "w-7 h-6 rounded bg-wh-surface border border-wh-border text-wh-text leading-none hover:border-wh-accent";

/**
 * A − left + counter, or, without hooks, what's left of the most
 * @param {import("./types").Counter} c
 */
export function counter(c) {
  if (c.pips) return pips(c, c.pips);
  if (!c.minus || !c.plus)
    return `<span class="inline-flex items-center gap-1 h-6">${c.label} <span class="font-mono text-wh-text">${c.value}${c.max != null ? `/${c.max}` : ""}</span></span>`;
  return `<span class="inline-flex items-center gap-1 h-6">${c.label}
    <button type="button" class="${STEP_BTN}" ${hooks(c.minus)}${c.aria ? ` aria-label="${escapeAttr(c.aria.minus)}"` : ""}>−</button>
    <span class="font-mono text-wh-text w-5 text-center" data-counter-value>${c.value}</span>
    <button type="button" class="${STEP_BTN}" ${hooks(c.plus)}${c.aria ? ` aria-label="${escapeAttr(c.aria.plus)}"` : ""}>+</button></span>`;
}

/**
 * A counter as pips: filled to what's left, a button for each above
 * @param {import("./types").Counter} c
 * @param {NonNullable<import("./types").Counter["pips"]>} p
 */
function pips(c, p) {
  const max = c.max ?? c.value;
  const dots = Array.from({ length: max }, (_, i) => {
    const n = i + 1;
    if (n <= c.value)
      return `<span class="p-1" aria-hidden="true"><span class="block w-3.5 h-3.5 rounded-full bg-wh-accent"></span></span>`;
    const said = escapeAttr(p.aria.replace("{n}", String(n)));
    return `<button type="button" ${hooks({ ...p.hooks, [p.valueKey]: String(n) })}${c.value === 0 ? " disabled" : ""} class="group p-1 cursor-pointer disabled:cursor-default" aria-label="${said}" title="${said}"><span class="block w-3.5 h-3.5 rounded-full border-2 border-wh-muted group-enabled:group-hover:border-wh-accent transition-colors"></span></button>`;
  }).join("");
  return `<span class="inline-flex items-center gap-1">${c.label}<span class="flex items-center ml-1" role="group" aria-label="Wounds left">${dots}</span><span class="font-mono">${c.value}/${max}</span></span>`;
}

/** A weapon line's place: a choice's profiles are set in under its name */
const WEAPON_LINE = {
  weapon: "py-0.5",
  model: "py-0.5",
  choice: "pt-1",
  profile: "py-0.5 pl-3",
};

/**
 * Weapon profiles: a label over a model's or mount's, cells, the name,
 * its rules and notes after its name, in the same row
 * @param {import("./types").WeaponLine[]} ws
 */
function weaponLines(ws) {
  // its rules and notes follow its name in the one row, wrapping only
  // when there's no room
  return ws
    .map(
      (w) =>
        `${w.label ? `<p class="text-[11px] text-wh-muted pt-1">${w.label}</p>` : ""}<div class="${WEAPON_LINE[w.role ?? "weapon"]}${w.divide ? " border-b border-wh-line pb-1.5 mb-1" : ""}" ${w.role === "model" ? "data-fighter" : w.role === "choice" ? "data-weapon-choice" : "data-weapon"}><div class="flex flex-wrap items-center gap-x-3 font-mono text-xs">${w.cells.map((c) => `<span class="${c.tint ? TEXT[c.tint] : "text-wh-text"}">${c.text}${c.changed ? changedValue(c.changed.was, c.changed.now) : ""}</span>`).join(" ")} <span class="font-sans text-wh-text">${w.name}</span>${w.template ? blastTemplateButton({ size: w.template.size }) : ""}${w.chips.map((c) => `<span class="font-sans">${renderChip(c, { faint: true, inLine: true })}</span>`).join("")}${(w.notes ?? []).map(inlineNote).join("")}</div></div>`,
    )
    .join("");
}

/**
 * Entries in a list (spells, auras): a title, its detail, chips, buttons
 * @param {import("./types").Entry[]} es
 */
function entries(es) {
  return es
    .map(
      (e) =>
        `<div class="py-1"><div class="flex justify-between items-center gap-2"><span class="flex items-center gap-1.5 min-w-0 flex-wrap text-sm text-wh-text"><span${e.spellType ? ` class="spell-type-${e.spellType}"` : ""}>${e.icon ? `<span aria-hidden="true">${e.icon}</span> ` : ""}${e.title}</span>${e.template ? blastTemplateButton({ size: e.template.size }) : ""}</span><span class="flex gap-2 shrink-0 items-center">${e.controls.map(control).join("")}${(e.cells ?? []).map((c) => `<span class="font-mono text-xs ${c.tint ? TEXT[c.tint] : "text-wh-text"}">${c.text}</span>`).join("")}</span></div>${e.detail ? `<p class="text-xs text-wh-muted">${e.detail}</p>` : ""}${e.notes ? lines(e.notes) : ""}${chipStrip(e.chips)}</div>`,
    )
    .join("");
}

/**
 * A band's contents
 * @param {import("./types").Band} b
 */
export function bandBody(b) {
  switch (b.kind) {
    case "lines":
      return lines(b.lines);
    case "chips":
      return chipStrip(b.chips);
    case "controls":
      return `<div class="flex items-center gap-1.5 flex-wrap text-xs text-wh-muted">${(b.counters ?? []).map(counter).join("")}<span class="ml-auto flex gap-1 flex-wrap">${b.controls.map(control).join("")}</span></div>${lines(b.lines)}`;
    case "html":
      // a screen's own drawing (Formations' block of dots), as it is
      return `<div>${b.html}</div>`;
    case "weapons":
      return weaponLines(b.weapons) + (b.lines ? lines(b.lines) : "");
    case "effects":
      return effectLines(b.effects);
    case "entries":
      return entries(b.entries);
    case "table":
      return renderRulesTable(b.table);
    case "fold":
      return subFold(b.summary, renderRulesTable(b.table), { cls: "" });
  }
}

/** A full-width band on a black line */
export const BAND = "border-t border-wh-line px-3 py-2";

/** A band's ground: a unit's, or a joined character's (a shade lighter) */
export const GROUND = {
  unit: "bg-wh-card",
  joined: "bg-wh-joined",
  banner: "bg-wh-banner",
};

/**
 * A band, on its own black line; nothing if it's empty
 * @param {import("./types").Band} b
 */
export function band(b, ground = GROUND.unit) {
  const body = bandBody(b);
  // a band may have a ground of its own (the banners' strip)
  const own = b.kind === "lines" && b.ground ? GROUND[b.ground] : ground;
  const hook =
    b.kind === "lines" && b.ground === "banner" ? " data-banners" : "";
  return body.trim() ? `<div class="${own} ${BAND}"${hook}>${body}</div>` : "";
}
