/**
 * The Charge odds screen's drawing: each side's unit as the player sets it
 * up, the charge and the challenge, and the odds
 */
import { FORMATION_NAMES } from "../../core/rules/formations.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";
import { plainLabel } from "../../utils/unit-name.js";
import { panel, subFold } from "../../widgets/panel.js";

/** @typedef {import("../types").Choice} Choice */
/** @typedef {import("../types").Charge} Charge */
/** @typedef {ReturnType<typeof import("../rules/matchup.js").choicesFor>} Options */
/** @typedef {ReturnType<typeof import("../rules/matchup.js").matchup>} Matchup */
/** @typedef {{ army: import("../../types").Army, choice: Choice, options: Options, made: Matchup["sides"][number] }} SideView */
/** What was said to a challenge @typedef {"none" | "accepted" | "refused"} Answer */

const WHOSE = ["Your unit", "Their unit"];

/** Text from a list, which someone else may have written, as text
 * @param {string} text */
const safe = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * A labelled list to pick from; nothing without a choice to make
 * @param {string} label
 * @param {string} hooks - its data-* attributes
 * @param {{ value: string, label: string, chosen: boolean }[]} options
 * @param {{ always?: boolean }} [opts] - always: drawn with one option too
 */
function pickList(label, hooks, options, { always = false } = {}) {
  if (options.length < 2 && !(always && options.length)) return "";
  return `
    <label class="flex items-center gap-3 mt-2">
      <span class="w-20 shrink-0 text-sm text-wh-muted">${label}</span>
      <select ${hooks} class="flex-1 min-w-0 h-10 rounded border border-wh-border bg-wh-card text-wh-text text-base px-2">
        ${options.map((o) => `<option value="${safe(o.value)}"${o.chosen ? " selected" : ""}>${safe(o.label)}</option>`).join("")}
      </select>
    </label>`;
}

/**
 * A row of buttons, some pressed
 * @param {string} label
 * @param {{ hooks: string, label: string, on: boolean }[]} buttons
 */
const buttonRow = (label, buttons) =>
  buttons.length
    ? `
    <div class="flex items-start gap-3 mt-2" role="group" aria-label="${label}">
      <span class="w-20 shrink-0 text-sm text-wh-muted pt-2" aria-hidden="true">${label}</span>
      <span class="flex flex-wrap gap-2">${buttons.map((b) => `<button type="button" ${b.hooks} aria-pressed="${b.on}" class="min-h-9 px-3 rounded border text-sm ${b.on ? "border-wh-accent bg-wh-accent text-wh-bg font-semibold" : "border-wh-border text-wh-text hover:border-wh-accent"}">${safe(b.label)}</button>`).join("")}</span>
    </div>`
    : "";

/** A number with − and + @param {string} key @param {string} label
 * @param {number} value */
const stepper = (key, label, value) => {
  const button = (/** @type {number} */ step) =>
    `<button type="button" data-step="${step}" aria-label="${label}: ${step < 0 ? "fewer" : "more"}" class="w-9 h-9 rounded border border-wh-border bg-wh-card text-wh-text text-lg leading-none hover:border-wh-accent">${step < 0 ? "−" : "+"}</button>`;
  return `<span class="flex items-center gap-2 text-sm text-wh-muted" data-counter="${key}">${label} ${button(-1)}<span class="font-mono text-wh-text w-6 text-center" data-counter-value>${value}</span>${button(1)}</span>`;
};

/** A list's options from names, the first chosen unless one is
 * @param {string[]} names @param {string | null | undefined} chosen */
const named = (names, chosen) =>
  names.map((name) => ({ value: name, label: name, chosen: name === chosen }));

/** How a side stands: its formation, width and models in contact
 * @param {SideView} side @param {0 | 1} n */
function standing({ army, choice, options, made }, n) {
  const isLance = options.formation === "lance";
  const modes = pickList(
    "Formation",
    `data-side="${n}" data-pick="mode"`,
    options.formations.map((f) => ({
      value: f,
      label: FORMATION_NAMES[f] ?? f,
      chosen: f === options.formation,
    })),
  );
  // a model on its own: nothing to set
  const unit = army.units.find((u) => u.id === choice.unitId);
  if ((unit?.strength ?? 1) + choice.charIds.length < 2) return modes;
  return `${modes}<div class="flex flex-wrap gap-x-5 gap-y-2 mt-3">${isLance ? "" : stepper(`${n}-width`, "Width", made.width)}${stepper(`${n}-contact`, "In contact", made.contact)}</div>`;
}

/** Whether the General and the Battle Standard are near enough to help
 * @param {SideView} side @param {string} at */
const nearRow = ({ choice, options }, at) =>
  buttonRow(
    "In range of",
    [
      {
        has: options.hasGeneral,
        key: /** @type {const} */ ("generalNear"),
        label: "General",
      },
      {
        has: options.hasBsb,
        key: /** @type {const} */ ("bsbNear"),
        label: "Battle Standard",
      },
    ]
      .filter((b) => b.has)
      .map(({ key, label }) => ({
        hooks: `${at} data-near="${key}"`,
        label,
        on: choice[key],
      })),
  );

/** What the unit and each character with it fight with
 * @param {SideView} side @param {string} at */
function weaponPicks({ choice, options, made }, at) {
  const withIt = options.characters.filter((c) =>
    choice.charIds.includes(c.id),
  );
  return [
    pickList(
      "Weapon",
      `${at} data-pick="weapon"`,
      named(options.weapons, choice.weapon),
    ),
    ...withIt.map((c) =>
      pickList(
        safe(c.name),
        `${at} data-pick="charWeapon" data-of="${safe(c.id)}"`,
        named(options.charWeapons[c.id] ?? [], choice.charWeapons[c.id]),
      ),
    ),
    ...made.magicWeapons.map(
      ({ who, weapon }) =>
        `<p class="text-sm text-wh-muted mt-2">${safe(who)} fights with <span class="text-wh-item">${safe(weapon)}</span>, a magic weapon. It can't be set aside for another.</p>`,
    ),
  ].join("");
}

/**
 * One side: its unit, who's with it, weapons, how it stands
 * @param {SideView} side
 * @param {0 | 1} n
 */
function sidePanel(side, n) {
  const { army, choice, options } = side;
  const at = `data-side="${n}"`;
  const units = army.units.map((u) => ({
    value: u.id,
    label: plainLabel(u),
    chosen: u.id === choice.unitId,
  }));
  const characters = options.characters.map((c) => ({
    hooks: `${at} data-char="${safe(c.id)}"`,
    label: c.name,
    on: choice.charIds.includes(c.id),
  }));
  return panel(
    "combat",
    WHOSE[n],
    [
      pickList("Unit", `${at} data-pick="unit"`, units, { always: true }),
      buttonRow("With", characters),
      weaponPicks(side, at),
      standing(side, n),
      nearRow(side, at),
    ].join(""),
  );
}

/**
 * Who charged, how far, and what came of a challenge
 * @param {[SideView, SideView]} sides
 * @param {Charge} charge
 * @param {Answer} answer
 */
function chargePanel(sides, charge, answer) {
  const canDuel = sides.every((s) => s.options.duellists.length > 0);
  const canRefuse = sides.some((s) => s.options.mayRetire.length > 0);
  /** @param {"duellist" | "retired"} what @param {string[]} labels */
  const duellists = (what, labels) =>
    sides
      .map(({ options, choice }, n) =>
        what === "retired" && !options.mayRetire.length
          ? ""
          : pickList(
              labels[n],
              `data-side="${n}" data-pick="${what}"`,
              [
                ...(what === "retired"
                  ? [{ value: "", label: "No one", chosen: !choice.retired }]
                  : []),
                ...options[what === "retired" ? "mayRetire" : "duellists"].map(
                  (d) => ({
                    value: d.id,
                    label: d.name,
                    chosen: choice[what] === d.id,
                  }),
                ),
              ],
              { always: true },
            ),
      )
      .join("");
  return panel(
    "combat",
    "The charge",
    [
      buttonRow("Who", [
        { hooks: `data-charger="0"`, label: "You", on: charge.charger === 0 },
        { hooks: `data-charger="1"`, label: "Them", on: charge.charger === 1 },
      ]),
      buttonRow(
        "Distance",
        [1, 2, 3].map((inches) => ({
          hooks: `data-inches="${inches}"`,
          label: inches === 3 ? '3" or more' : `${inches}"`,
          on: charge.inches === inches,
        })),
      ),
      canDuel
        ? buttonRow(
            "Challenge",
            /** @type {const} */ ([
              ["none", "None"],
              ["accepted", "Accepted"],
              ["refused", "Refused"],
            ])
              .filter(([id]) => id !== "refused" || canRefuse)
              .map(([id, label]) => ({
                hooks: `data-challenge="${id}"`,
                label,
                on: answer === id,
              })),
          )
        : "",
      canDuel && answer === "accepted"
        ? duellists("duellist", ["You send", "They send"])
        : "",
      canDuel && answer === "refused"
        ? duellists("retired", ["You retire", "They retire"])
        : "",
    ].join(""),
  );
}

/** A chance (0 to 1) as a whole number; one that's only nearly certain, or
 * nearly none, says so @param {number} chance */
function percent(chance) {
  const whole = Math.round(chance * 100);
  if (whole === 100 && chance < 1) return "&gt;99%";
  if (whole === 0 && chance > 0) return "&lt;1%";
  return `${whole}%`;
}

/**
 * Win, draw and lose as whole numbers that add up to 100: the largest takes
 * what the others leave
 * @param {number[]} chances
 */
export function wholePercents(chances) {
  const largest = chances.indexOf(Math.max(...chances));
  const others = chances
    .filter((_, k) => k !== largest)
    .reduce((sum, chance) => sum + Math.round(chance * 100), 0);
  return chances.map((chance, k) =>
    percent(k === largest && chance < 0.995 ? (100 - others) / 100 : chance),
  );
}

/**
 * The odds, kept in sight while the choices above change
 * @param {import("../types").Odds} odds
 */
function oddsPanel({ win, draw, lose, theyBreak, youBreak, wounds }) {
  const shown = wholePercents([win, draw, lose]);
  const big = [
    ["Win", "text-wh-green"],
    ["Draw", "text-wh-text"],
    ["Lose", "text-wh-phase-shooting"],
  ];
  return `
      <div class="flex justify-between text-center">${big.map(([label, colour], k) => `<div class="flex-1"><div class="text-sm text-wh-muted">${label}</div> <div class="text-2xl font-bold ${colour}">${shown[k]}</div></div>`).join(" ")}</div>
      <p class="text-sm text-wh-text text-center mt-1">They break ${percent(theyBreak)} · You break ${percent(youBreak)}</p>
      <p class="text-sm text-wh-muted text-center">Wounds: ${wounds[0].toFixed(1)} dealt, ${wounds[1].toFixed(1)} taken</p>`;
}

/**
 * The rules and items the odds leave out, each opening its text
 * @param {[SideView, SideView]} sides
 */
function notCounted(sides) {
  const never = `<p class="text-sm text-wh-muted px-3 mt-2">Spells, prayers and abilities used earlier in the turn aren't in the fight.</p>`;
  const count = sides.reduce((n, s) => n + s.made.notCounted.length, 0);
  if (!count)
    return `<p class="text-sm text-wh-muted px-3">All rules counted.</p>${never}`;
  const lists = sides.map(({ army, made, choice }) => {
    if (!made.notCounted.length) return "";
    const unit = army.units.find((u) => u.id === choice.unitId);
    const links = made.notCounted.map(
      ({ name, partly }) =>
        `${ruleLinkFor(name, safe(name), {
          hostId: choice.unitId,
          owner: "",
          version: unit?.rulesVersion,
        })}${partly ? " (its extra effect; the rest counts)" : ""}`,
    );
    return `<p class="text-sm text-wh-text mb-2"><span class="text-wh-muted">${safe(made.side.name)}:</span> ${links.join(", ")}</p>`;
  });
  return `<div class="px-3" data-not-counted>${subFold(
    `Not counted: ${count} rule${count === 1 ? "" : "s"}`,
    lists.join(""),
    { cls: "", key: "not-counted" },
  )}</div>${never}`;
}

/** The screen's frame: the odds have an element of their own, so a screen
 * reader hears each change to them */
export const oddsFrame = () => `
  <div id="odds-setup"></div>
  <section class="sticky bottom-0 z-10 bg-wh-surface border-t-2 border-wh-accent px-3 py-3 mb-4" data-odds aria-live="polite"></section>
  <div id="odds-left-out"></div>`;

/**
 * What goes in the frame's parts
 * @param {[SideView, SideView]} sides - yours first
 * @param {{ charge: Charge, answer: Answer, odds: import("../types").Odds }} fight
 */
export const oddsParts = (sides, { charge, answer, odds }) => ({
  setup: [
    sidePanel(sides[0], 0),
    sidePanel(sides[1], 1),
    chargePanel(sides, charge, answer),
  ].join(""),
  odds: oddsPanel(odds),
  leftOut: notCounted(sides),
});
