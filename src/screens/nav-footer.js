/**
 * The sticky Back / Next bar at the foot of a screen
 * @param {{ back?: string, backDisabled?: boolean, next?: string | null }} [opts]
 *   back: the back button's label; backDisabled: greyed out (the first
 *   step of the game); next: the next button's label, null for none
 * @returns {string}
 */
export function navFooter({
  back = "&#8592; Back",
  backDisabled = false,
  next = "Next &#8594;",
} = {}) {
  const backClass = backDisabled
    ? "bg-wh-card text-wh-muted cursor-not-allowed opacity-50"
    : "bg-wh-card text-wh-text hover:bg-wh-border";
  return `
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="prev-btn"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors ${backClass}"${backDisabled ? " disabled" : ""}>
              ${back}
            </button>${
              next === null
                ? ""
                : `
            <button id="next-btn"
              class="flex-1 py-3 rounded-lg font-bold text-lg transition-colors bg-wh-accent text-wh-bg hover:bg-wh-accent-dim">
              ${next}
            </button>`
            }
          </div>
        </footer>`;
}
