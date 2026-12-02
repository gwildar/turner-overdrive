/**
 * Buttons that open in-game tools, and the one click handler behind them.
 * The tools themselves load only when first opened.
 */

/**
 * A button that opens the blast template tool.
 * @param {{ size?: 3 | 5 | null, label?: string, className?: string }} [opts]
 */
export function blastTemplateButton({ size = null, label, className } = {}) {
  const text = label ?? (size ? `&#9678; ${size}"` : "&#9678; Template");
  return `<button type="button" data-blast-template="${size ?? ""}"
    class="${className ?? "rounded border border-wh-phase-shooting/40 px-1.5 py-px font-mono text-[10px] text-wh-phase-shooting hover:bg-wh-phase-shooting/10"}"
    title="Blast template${size ? ` (${size}")` : ""}" aria-label="Open the blast template tool${size ? ` (${size}")` : ""}">${text}</button>`;
}

/**
 * A button that opens the army list: every unit's profile, kit and rules
 * @param {{ className?: string }} [opts]
 */
export function armyListButton({ className } = {}) {
  return `<button type="button" data-army-list
    class="${className ?? "text-base leading-none text-wh-muted hover:text-wh-accent border border-wh-border px-2 py-1 rounded transition-colors"}"
    title="Army list" aria-label="Open the army list">&#128220;</button>`;
}

let installed = false;

/** Opens tools from any [data-blast-template] or [data-army-list] button */
export function installToolLaunchers() {
  if (installed) return;
  installed = true;
  document.addEventListener("click", async (e) => {
    const target = /** @type {HTMLElement} */ (e.target);
    const list = /** @type {HTMLElement | null} */ (
      target.closest?.("[data-army-list]")
    );
    if (list) {
      const { openArmyList } = await import("./army-list-sheet.js");
      openArmyList({ opener: list });
      return;
    }
    const btn = /** @type {HTMLElement | null} */ (
      target.closest?.("[data-blast-template]")
    );
    if (!btn) return;
    const { openBlastTemplateTool } = await import("./blast-template-sheet.js");
    const size = Number(btn.dataset.blastTemplate);
    openBlastTemplateTool({
      size: size === 3 || size === 5 ? size : null,
      opener: btn,
    });
  });
}
