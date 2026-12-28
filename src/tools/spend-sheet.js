/**
 * What the army has left to spend, over any screen of the game: its ploys
 * or its Wizards' Channelling dice, its single-use items and its
 * once-per-game rules. Opened from the header
 */
import { loadStoredArmy } from "../army.js";
import { armySpendables } from "../core/rules/spendables.js";
import {
  labelOf,
  recordUse,
  spendHeading,
  spendRow,
  useControl,
  usedText,
} from "../core/views/spend-control.js";
import { bindWinds, windsHtml } from "../magic/views/winds.js";
import { refresh } from "../navigate.js";
import { currentGame } from "../state.js";
import { control } from "../widgets/blocks.js";

/** @param {ReturnType<typeof armySpendables>} groups */
function usesHtml(groups) {
  if (!groups.length) return "";
  const rows = groups.flatMap(({ unit, spendables }) =>
    spendables.map((s) => {
      const gone = s.used.length >= s.total;
      return spendRow(
        gone ? `<s class="text-wh-muted">${s.name}</s>` : s.name,
        [unit ? labelOf(unit) : "Your army", usedText(s), s.note]
          .filter(Boolean)
          .join(" · "),
        control(useControl(s)),
      );
    }),
  );
  return `${spendHeading("Once a game")}${rows.join("")}`;
}

/** @param {HTMLElement} el */
function draw(el) {
  const army = loadStoredArmy();
  if (!army) return;
  const game = currentGame();
  /** @type {HTMLElement} */ (el.querySelector("[data-spend-list]")).innerHTML =
    windsHtml(army, game) + usesHtml(armySpendables(army, game));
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
  const redraw = () => {
    changed = true;
    draw(el);
  };
  bindWinds(el, redraw);
  el.addEventListener("click", (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    const use = /** @type {HTMLElement | null} */ (
      target.closest("[data-use-unit]")
    );
    if (use) {
      recordUse(use);
      redraw();
    } else if (target.closest("[data-close]")) close();
  });
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (e.key === "Escape") close();
  };
  document.addEventListener("keydown", onKey);
  /** @type {HTMLElement} */ (el.querySelector("button[data-close]")).focus();
}
