/**
 * The info sheet: a tapped chip's rule or item, in a sheet from the bottom of the screen
 */
/**
 * Rules and items as chips on the units they belong to, each opening a
 * bottom-sheet modal with what it does at this step. A few rules players
 * must not miss (Impetuous, Terror…) also show their text under the chips.
 *
 *   const info = stepInfo(army, "declare-charges", "movement");
 *   html += unitChips(info, unit.id);        // under a unit in a panel
 *   html += renderUnitsPanel(army, info);    // units no panel showed
 *
 * The modal is installed once (installInfoModal, in main.js) and opens any
 * [data-info] chip from what renderChip registered for it.
 */
import { dataOf } from "../dom.js";
import { chipInfo } from "../widgets/chip.js";

/** @typedef {import("../widgets/chip.js").SheetEntry} SheetEntry */

/**
 * The modal: a sheet from the bottom of the screen with a chip's rule or
 * item. Closes on ✕, a tap outside it, or Escape.
 */
export function installInfoModal() {
  document.addEventListener("click", (e) => {
    const chip = /** @type {HTMLElement} */ (e.target).closest?.("[data-info]");
    if (!chip) return;
    const entry = chipInfo(dataOf(/** @type {HTMLElement} */ (chip), "info"));
    if (entry) openSheet(entry);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSheet();
  });
}

function closeSheet() {
  document.getElementById("info-sheet")?.remove();
}

/** @param {SheetEntry} entry */
function openSheet({ title, kind, body, units }) {
  closeSheet();
  const sheet = document.createElement("div");
  sheet.id = "info-sheet";
  sheet.className = "fixed inset-0 z-50 flex items-end justify-center";
  sheet.innerHTML = `
    <div class="absolute inset-0 bg-black/60" data-close></div>
    <div role="dialog" aria-modal="true" aria-labelledby="info-sheet-title"
      class="relative w-full max-w-2xl max-h-[75dvh] overflow-y-auto rounded-t-2xl border border-wh-border bg-wh-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="text-[10px] uppercase tracking-wide text-wh-muted">${kind === "item" ? "Magic item" : kind === "summary" ? "Combat result" : "Special rule"}</div>
          <h3 id="info-sheet-title" class="text-lg text-wh-accent">${title}</h3>
        </div>
        <button type="button" data-close class="w-9 h-9 rounded-full border border-wh-border text-wh-muted hover:text-wh-text" aria-label="Close">✕</button>
      </div>
      <div class="text-sm text-wh-text mt-2 leading-relaxed">${body}</div>
      ${units.length ? `<p class="text-xs text-wh-muted mt-3">${units.join(", ")}</p>` : ""}
    </div>`;
  sheet.addEventListener("click", (e) => {
    if (/** @type {HTMLElement} */ (e.target).closest("[data-close]"))
      closeSheet();
  });
  document.body.appendChild(sheet);
  /** @type {HTMLElement} */ (
    sheet.querySelector("button[data-close]")
  ).focus();
}
