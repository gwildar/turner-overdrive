/**
 * The one click handler behind the buttons of launchers.js. The tools
 * themselves load only when first opened.
 */

let installed = false;

/** Opens tools from any [data-blast-template], [data-army-list] or
 * [data-spend] button */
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
    const spend = /** @type {HTMLElement | null} */ (
      target.closest?.("[data-spend]")
    );
    if (spend) {
      const { openSpendSheet } = await import("./spend-sheet.js");
      openSpendSheet();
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
