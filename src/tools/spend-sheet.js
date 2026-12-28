/**
 * What the army has left to spend, over any screen of the game: each
 * Wizard's Channelling dice, its single-use items and its once-per-game
 * rules. Opened from the header
 */
import { loadStoredArmy } from "../army.js";
import { armySpendables, channellers } from "../core/rules/spendables.js";
import {
  recordUse,
  useControl,
  usedText,
} from "../core/views/spend-control.js";
import { channellingDice } from "../magic/views/wizardry.js";
import { refresh } from "../navigate.js";
import { currentGame, saveChannelling } from "../state.js";
import { dataOf } from "../dom.js";
import { plainLabel, unitLabel } from "../utils/unit-name.js";
import { control, counter } from "../widgets/blocks.js";

/** @param {string} title @param {string} detail @param {string} control */
const row = (title, detail, control) => `
  <div class="flex justify-between items-center gap-3 bg-wh-card border-t border-wh-line px-3 py-2 min-h-11" data-spend-row>
    <div class="min-w-0 text-sm text-wh-text">${title}${detail ? `<span class="block text-xs text-wh-muted">${detail}</span>` : ""}</div>
    <div class="shrink-0 text-xs text-wh-muted">${control}</div>
  </div>`;

/** A unit's name, with its mount's: two heroes can share one
 * @param {import("../types").Unit} unit */
const labelOf = (unit) => unitLabel({ ...unit, mount: unit.mount?.name });

const heading = (/** @type {string} */ text) =>
  `<h3 class="text-xs uppercase tracking-wide text-wh-magic mt-4 mb-1.5">${text}</h3>`;

/** @param {ReturnType<typeof channellers>} pools */
function channellingHtml(pools) {
  if (!pools.length) return "";
  const rows = pools.map(({ unit, dice }) =>
    row(
      labelOf(unit),
      `Level ${unit.wizardLevel} · roll ${channellingDice(unit.wizardLevel ?? 0)} before the game`,
      counter({
        label: "",
        value: dice,
        minus: { dice: unit.id, by: "-1" },
        plus: { dice: unit.id, by: "1" },
        aria: {
          minus: `${plainLabel(unit)}: spend a die`,
          plus: `${plainLabel(unit)}: one more die`,
        },
      }),
    ),
  );
  return `${heading("&#127922; Channelling dice")}${rows.join("")}
    <p class="text-xs text-wh-muted mt-2"><b class="text-wh-accent">1 die</b>: another D6 to cast or dispel, without the lowest; or +D6" to a spell's or your dispel range. <b class="text-wh-accent">2 dice</b>: re-roll a failed roll, but not a miscast.</p>`;
}

/** @param {ReturnType<typeof armySpendables>} groups */
function usesHtml(groups) {
  if (!groups.length) return "";
  const rows = groups.flatMap(({ unit, spendables }) =>
    spendables.map((s) => {
      const gone = s.used.length >= s.total;
      return row(
        gone ? `<s class="text-wh-muted">${s.name}</s>` : s.name,
        [unit ? labelOf(unit) : "Your army", usedText(s)]
          .filter(Boolean)
          .join(" · "),
        control(useControl(s)),
      );
    }),
  );
  return `${heading("Once a game")}${rows.join("")}`;
}

/** @param {HTMLElement} el */
function draw(el) {
  const army = loadStoredArmy();
  if (!army) return;
  const game = currentGame();
  /** @type {HTMLElement} */ (el.querySelector("[data-spend-list]")).innerHTML =
    channellingHtml(channellers(army, game)) +
    usesHtml(armySpendables(army, game));
}

/**
 * A button on the sheet: spend, or take it back
 * @param {MouseEvent} e
 * @returns {boolean} whether it was one
 */
function record(e) {
  const target = /** @type {HTMLElement} */ (e.target);
  const use = /** @type {HTMLElement | null} */ (
    target.closest("[data-use-unit]")
  );
  const dice = /** @type {HTMLElement | null} */ (
    target.closest("[data-dice]")
  );
  if (use) recordUse(use);
  if (dice) {
    const id = dataOf(dice, "dice");
    const left = currentGame().channelling[id] ?? 0;
    saveChannelling(id, Math.max(0, left + Number(dataOf(dice, "by"))));
  }
  return Boolean(use || dice);
}

/** Open the sheet; the screen under it is drawn again once it closes */
export function openSpendSheet() {
  document.getElementById("spend-sheet")?.remove();
  const el = document.createElement("div");
  el.id = "spend-sheet";
  el.className =
    "fixed inset-0 z-40 flex items-end sm:items-center justify-center";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "spend-title");
  el.innerHTML = `
    <div data-close class="absolute inset-0 bg-black/60"></div>
    <div class="relative w-full max-w-2xl max-h-[85dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-wh-border bg-wh-surface shadow-2xl">
      <div class="flex items-center justify-between gap-2 p-4 pb-2 border-b border-wh-border">
        <h2 id="spend-title" class="text-lg font-bold text-wh-text">Left to spend</h2>
        <button data-close type="button" class="rounded-lg px-2 py-1 text-wh-muted hover:text-wh-text" aria-label="Close">&#10005;</button>
      </div>
      <div class="overflow-y-auto px-4 pb-6" data-spend-list></div>
    </div>`;
  document.body.appendChild(el);
  draw(el);
  let changed = false;
  const close = () => {
    el.remove();
    document.removeEventListener("keydown", onKey);
    if (changed) refresh();
    /** @type {HTMLElement | null} */ (
      document.querySelector("[data-spend]")
    )?.focus();
  };
  el.addEventListener("click", (e) => {
    if (/** @type {HTMLElement} */ (e.target).closest("[data-close]")) close();
    else if (record(e)) {
      changed = true;
      draw(el);
    }
  });
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (e.key === "Escape") close();
  };
  document.addEventListener("keydown", onKey);
  /** @type {HTMLElement} */ (el.querySelector("button[data-close]")).focus();
}
