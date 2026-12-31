/**
 * The layers and the domains. Each domain (core, combat, magic…) has rules/
 * (what applies; no markup) and views/ (each panel's view); widgets/ draws.
 * A domain imports core and the domains MAY_IMPORT lists, never steps/.
 * (docs/superpowers/plans/2026-12-15-rules-views-split.md,
 * docs/superpowers/plans/2026-12-16-domain-folders.md)
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { importsOf, filesIn } from "./code-files.js";
import { find } from "../dom.js";
import { renderChip } from "../widgets/chip.js";
import { installInfoModal } from "../tools/info-sheet.js";

const DOMAINS = [
  "core",
  "combat",
  "magic",
  "movement",
  "shooting",
  "scoring",
  "fight",
  "steps",
];

/** @type {Record<string, string[]>} besides core, which every domain may */
const MAY_IMPORT = {
  core: [],
  combat: ["magic"],
  magic: [],
  movement: [],
  shooting: [],
  scoring: [],
  fight: ["combat"],
  steps: DOMAINS,
};

/** @param {"rules" | "views"} layer */
const layerDirs = (layer) =>
  DOMAINS.map((d) => `src/${d}/${layer}`).filter((d) => fs.existsSync(d));
/** @param {"rules" | "views"} layer */
const layerFiles = (layer) => layerDirs(layer).flatMap((d) => filesIn(d));
/** @param {"rules" | "views"} layer */
const layerImports = (layer) => layerDirs(layer).flatMap((d) => importsOf(d));

/**
 * The circles in an import graph, each as "a > b > a"
 * @param {Map<string, string[]>} graph - file → the files it imports
 */
function circles(graph) {
  /** @type {string[]} */
  const found = [];
  const done = new Set();
  /** @param {string} file @param {string[]} trail - the files that led here */
  const visit = (file, trail) => {
    if (trail.includes(file))
      found.push([...trail.slice(trail.indexOf(file)), file].join(" > "));
    if (trail.includes(file) || done.has(file)) return;
    for (const to of graph.get(file) ?? []) visit(to, [...trail, file]);
    done.add(file);
  };
  for (const file of graph.keys()) visit(file, []);
  return found;
}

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
    /** @type {import("../widgets/types").Chip} */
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

  it("resetCoverage forgets the last step's shown chips", async () => {
    const { setStepInfo, markShown, remainingChips, resetCoverage } =
      await import("../core/views/chip-coverage.js");
    /** @type {import("../widgets/types").Chip} */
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

  it("importsOf sees a dynamic import with .then, not a type's", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "layers-"));
    fs.writeFileSync(
      path.join(dir, "a.js"),
      'import("./b.js").then((m) => m);\n/** @type {import("./c.js").T} */\n/** @type {ReturnType<typeof import("./d.js").f>} */\n',
    );
    expect(importsOf(dir).map((i) => path.basename(i.to))).toEqual(["b.js"]);
    fs.rmSync(dir, { recursive: true });
  });

  it("chip coverage keeps its sets private", async () => {
    const cov = await import("../core/views/chip-coverage.js");
    expect("covered" in cov).toBe(false);
    expect(typeof cov.isCovered).toBe("function");
  });

  it("rules/ imports only data/, parsers/, utils/, rules/, state.js and phases.js", () => {
    const bad = layerImports("rules").filter(
      ({ to }) =>
        !/^src\/(data|parsers|utils)\/|^src\/[a-z]+\/rules\/|^src\/(state|phases)\.js$|^src\/types/.test(
          to,
        ),
    );
    expect(bad).toEqual([]);
  });

  it.each([
    ["data", /^src\/data\//],
    ["utils", /^src\/(data|utils)\//],
    // parsers get the game's choices as arguments, not from state.js
    ["parsers", /^src\/(data|parsers|utils)\//],
  ])("%s/ imports nothing from a layer above it", (dir, mayImport) => {
    const imports = importsOf(`src/${dir}`);
    expect(imports.length).toBeGreaterThan(0);
    expect(imports.filter(({ to }) => !mayImport.test(to))).toEqual([]);
  });

  it("no files import each other in a circle", () => {
    /** @type {Map<string, string[]>} */
    const graph = new Map();
    for (const { from, to } of importsOf("src"))
      graph.set(from, [...(graph.get(from) ?? []), to]);
    expect(circles(graph)).toEqual([]);
    expect(
      circles(
        new Map([
          ["a", ["b"]],
          ["b", ["c", "a"]],
        ]),
      ),
    ).toEqual(["a > b > a"]);
  });

  it("rules/ writes no markup and touches no DOM", () => {
    const bad = layerFiles("rules").filter(({ text }) =>
      /class="|document\.|innerHTML|addEventListener/.test(text),
    );
    expect(bad.map((f) => f.file)).toEqual([]);
  });

  it("views/ never imports screens/", () => {
    const bad = layerImports("views").filter(({ to }) =>
      to.startsWith("src/screens/"),
    );
    expect(bad).toEqual([]);
  });

  it("each domain imports only core and the domains it may", () => {
    const bad = DOMAINS.flatMap((d) =>
      importsOf(`src/${d}`).filter(({ to }) => {
        const other = to.split("/")[1];
        return (
          DOMAINS.includes(other) &&
          other !== d &&
          other !== "core" &&
          !MAY_IMPORT[d].includes(other)
        );
      }),
    );
    expect(bad).toEqual([]);
  });

  it("every domain's rules/ and views/ are seen by the layer tests", () => {
    for (const d of DOMAINS)
      expect(
        fs
          .readdirSync(`src/${d}`)
          // types.d.ts: the domain's types, not code
          .filter((f) => !["rules", "views", "types.d.ts"].includes(f)),
        `${d} has a folder the layer tests don't read`,
      ).toEqual([]);
    expect(layerFiles("rules").length).toBeGreaterThan(0);
    expect(layerFiles("views").length).toBeGreaterThan(0);
  });

  it("every domain has code", () => {
    for (const d of DOMAINS)
      expect(filesIn(`src/${d}`).length, d).toBeGreaterThan(0);
  });

  it("the layer folders are gone from the top", () => {
    expect(fs.existsSync("src/rules")).toBe(false);
    expect(fs.existsSync("src/views")).toBe(false);
  });
});
