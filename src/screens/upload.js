/**
 * The upload box: drop zone, file picker and the "How to get your army
 * file" help. Shown on the army library (screens/library.js).
 */
import { byId } from "../dom.js";

/**
 * The upload box, with its help
 * @param {string} [intro] - what the list is for
 */
export function renderUploadSection(
  intro = "Phase-by-phase rules companion for Warhammer: The Old World.<br />Import your army list to get started.",
) {
  return `
    <div class="mt-8">
      <p class="text-base text-wh-muted text-center mb-4">${intro}</p>
      <div id="drop-zone"
        class="border-2 border-dashed border-wh-border rounded-xl p-12 text-center
               hover:border-wh-accent transition-colors cursor-pointer">
        <div class="text-4xl mb-4">&#128193;</div>
        <p class="text-lg mb-2">Drop your army file here</p>
        <p class="text-wh-muted text-sm mb-2"><span class="text-wh-accent font-mono">.owb.json</span> from Old World Builder, or <span class="text-wh-accent font-mono">.bb.json</span> from Battle Builder</p>
        <p class="text-wh-muted text-sm mb-4">or click to browse</p>
        <input type="file" id="file-input" accept=".json,.owb" class="hidden" />
        <button id="browse-btn"
          class="bg-wh-accent text-wh-bg px-6 py-2 rounded-lg font-semibold hover:bg-wh-accent-dim transition-colors">
          Choose File
        </button>
      </div>
      <p id="upload-error" class="text-wh-red text-sm mt-2 hidden"></p>

      <div class="mt-8 p-4 bg-wh-surface rounded-lg border border-wh-border">
        <h3 class="font-semibold text-wh-accent mb-2">How to get your army file</h3>
        <p class="text-xs text-wh-muted mb-2 font-semibold uppercase tracking-wide">Old World Builder</p>
        <ol class="text-sm text-wh-muted space-y-1 list-decimal list-inside">
          <li>Go to <a href="https://old-world-builder.com" target="_blank" rel="noopener noreferrer" class="text-wh-accent hover:underline">Old World Builder</a> (old-world-builder.com)</li>
          <li>Create or open your army list</li>
          <li>Export as <span class="font-mono text-wh-text">.owb.json</span></li>
          <li>Upload the file here</li>
        </ol>
        <p class="text-xs text-wh-muted mt-3 mb-2 font-semibold uppercase tracking-wide">Battle Builder</p>
        <ol class="text-sm text-wh-muted space-y-1 list-decimal list-inside">
          <li>Go to <a href="https://oldworldrankings.com/builder/" target="_blank" rel="noopener noreferrer" class="text-wh-accent hover:underline">Battle Builder</a> (oldworldrankings.com/builder)</li>
          <li>Open your army list and export it as <span class="font-mono text-wh-text">.bb.json</span></li>
          <li>Upload the file here</li>
        </ol>
      </div>

    </div>
  `;
}

/**
 * Wire up the upload box: a dropped or chosen file is read, parsed as
 * JSON and given to onFile; anything thrown shows under the box
 * @param {(original: any) => Promise<void>} onFile
 */
export function bindUpload(onFile) {
  const dropZone = byId("drop-zone");
  const fileInput = /** @type {HTMLInputElement} */ (byId("file-input"));
  const browseBtn = byId("browse-btn");
  const errorEl = byId("upload-error");

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  dropZone.addEventListener("click", () => fileInput.click());

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("border-wh-accent", "bg-wh-card");
  });
  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("border-wh-accent", "bg-wh-card");
  });
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("border-wh-accent", "bg-wh-card");
    const file = e.dataTransfer?.files[0];
    if (file) readFile(file, errorEl, onFile);
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) readFile(file, errorEl, onFile);
  });
}

/**
 * @param {File} file
 * @param {HTMLElement} errorEl
 * @param {(original: any) => Promise<void>} onFile
 */
function readFile(file, errorEl, onFile) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      await onFile(JSON.parse(String(reader.result)));
    } catch (err) {
      errorEl.textContent = `Failed to parse file: ${err instanceof Error ? err.message : String(err)}`;
      errorEl.classList.remove("hidden");
    }
  };
  reader.readAsText(file);
}
