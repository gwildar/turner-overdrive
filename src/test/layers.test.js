/**
 * The layers: widgets/ draws view objects, and imports nothing above it
 * (docs/superpowers/plans/2026-12-15-rules-views-split.md)
 */
import { describe, it, expect } from "vitest";
import { importsOf } from "./code-files.js";
import { find } from "../dom.js";
import { renderChip } from "../widgets/chip.js";
import { installInfoModal } from "../tools/info-sheet.js";

describe("layers", () => {
  it("widgets/ draws from view objects: imports only data/, utils/, widgets/ and tools/launchers.js", () => {
    const bad = importsOf("src/widgets").filter(
      ({ to }) =>
        !/^src\/(data|utils|widgets)\/|^src\/tools\/launchers\.js$|^src\/types/.test(
          to,
        ),
    );
    expect(bad, "widgets import a layer above them").toEqual([]);
  });

  it("a tapped chip opens its rule's text", () => {
    /** @type {import("../types").Chip} */
    const chip = /** @type {any} */ ({
      key: "rule:fear",
      kind: "rule",
      name: "Fear",
      text: "Causes Fear.",
      units: ["Ghouls"],
    });
    document.body.innerHTML = `<div id="app">${renderChip(chip)}</div>`;
    installInfoModal();
    find(document, '[data-info="rule:fear"]').click();
    expect(document.body.textContent).toContain("Causes Fear.");
    expect(document.body.textContent).toContain("Ghouls");
  });
});
