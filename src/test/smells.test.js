/**
 * Guards against the code smells of the 2026-12-17 review (Fowler,
 * Refactoring): each test measures one smell, so it can't come back
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { appCode } from "./code-files.js";

const read = (/** @type {string} */ f) => fs.readFileSync(f, "utf8");

describe("dead code", () => {
  it("textOf is gone from blocks.js", () => {
    expect(read("src/widgets/blocks.js")).not.toMatch(/\btextOf\b/);
  });

  it("getShootingUnits is gone, tests included", () => {
    const users = [...appCode(), ...filesInTests()]
      .filter(({ text }) => /\bgetShootingUnits\b/.test(text))
      .map(({ file }) => file);
    expect(users).toEqual([]);
  });

  it.each([
    ["isExiles", "src/combat/rules/blessing.js"],
    ["isBlessed", "src/combat/rules/blessing.js"],
    ["prayedForBlessing", "src/combat/rules/blessing.js"],
    ["HELM", "src/combat/views/card-context.js"],
    ["PHASE_BG", "src/screens/game-header.js"],
  ])("%s is used only in its own file, so isn't exported", (name, file) => {
    expect(read(file)).not.toMatch(
      new RegExp(`export (const|function) ${name}\\b`),
    );
  });
});

function filesInTests() {
  return appCode().length
    ? fs
        .readdirSync("src/test", { recursive: true })
        .map(String)
        .filter((f) => f.endsWith(".js") && f !== "smells.test.js")
        .map((f) => ({ file: f, text: read(`src/test/${f}`) }))
    : [];
}
