/**
 * The layers: widgets/ draws view objects, and imports nothing above it
 * (docs/superpowers/plans/2026-12-15-rules-views-split.md)
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { importsOf, filesIn } from "./code-files.js";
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

  it("rules/ decides, it doesn't draw: no views/, widgets/, screens/ or tools/ imports", () => {
    const bad = importsOf("src/rules").filter(({ to }) =>
      /^src\/(views|widgets|screens|tools)\//.test(to),
    );
    expect(bad).toEqual([]);
  });

  it("rules/ writes no markup and touches no DOM", () => {
    const bad = filesIn("src/rules").filter(({ text }) =>
      /class="|document\.|innerHTML|addEventListener/.test(text),
    );
    expect(bad.map((f) => f.file)).toEqual([]);
  });

  it("the rules/ and views/ folders are checked (not empty)", () => {
    expect(filesIn("src/rules").length).toBeGreaterThan(0);
    expect(filesIn("src/views").length).toBeGreaterThan(0);
  });

  it("resetCoverage forgets the last step's shown chips", async () => {
    const { setStepInfo, markShown, remainingChips, resetCoverage } =
      await import("../views/chip-coverage.js");
    /** @type {import("../types").Chip} */
    const fear = /** @type {any} */ ({
      key: "rule:fear",
      kind: "rule",
      name: "Fear",
      text: "",
      units: [],
    });
    const info = new Map([["u1", [fear]]]);
    setStepInfo(info);
    markShown("u1", "rule:fear");
    expect(remainingChips(info, "u1")).toEqual([]);
    resetCoverage();
    expect(remainingChips(info, "u1")).toEqual([fear]);
    setStepInfo(null);
  });

  it("context/ is gone: every module is rules, views, widgets or a screen", () => {
    expect(fs.existsSync("src/context")).toBe(false);
  });

  it("views/ is never imported by rules/ or widgets/", () => {
    const bad = [...importsOf("src/rules"), ...importsOf("src/widgets")].filter(
      ({ to }) => to.startsWith("src/views/"),
    );
    expect(bad).toEqual([]);
  });

  it("views/ never imports screens/", () => {
    const bad = importsOf("src/views").filter(({ to }) =>
      to.startsWith("src/screens/"),
    );
    expect(bad).toEqual([]);
  });

  it("importsOf sees a dynamic import with .then", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "layers-"));
    fs.writeFileSync(
      path.join(dir, "a.js"),
      'import("./b.js").then((m) => m);\n/** @type {import("./c.js").T} */\n',
    );
    expect(importsOf(dir).map((i) => path.basename(i.to))).toEqual(["b.js"]);
    fs.rmSync(dir, { recursive: true });
  });

  it("rules/ imports only data/, parsers/, utils/, state.js, phases.js and rules/", () => {
    const bad = importsOf("src/rules").filter(
      ({ to }) =>
        !/^src\/(data|parsers|utils|rules)\/|^src\/(state|phases)\.js$|^src\/types/.test(
          to,
        ),
    );
    expect(bad).toEqual([]);
  });

  it("chip coverage keeps its sets private", async () => {
    const cov = await import("../views/chip-coverage.js");
    expect("covered" in cov).toBe(false);
    expect(typeof cov.isCovered).toBe("function");
  });

  it("combat views don't import the Losses panel, and magic doesn't import step wiring", () => {
    const bad = importsOf("src/views").filter(
      ({ from, to }) =>
        (/(combat-card|your-units)\.js$/.test(from) &&
          to === "src/views/losses.js") ||
        (/\/magic\.js$/.test(from) && to === "src/views/effects-panels.js"),
    );
    expect(bad).toEqual([]);
  });
});
