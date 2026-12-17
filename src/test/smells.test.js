/**
 * Guards against the code smells of the 2026-12-17 review (Fowler,
 * Refactoring): each test measures one smell, so it can't come back
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { appCode, parse, functionsIn } from "./code-files.js";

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

describe("duplicated code", () => {
  /** @param {RegExp} re */
  const filesWith = (re) =>
    appCode()
      .filter(({ text }) => re.test(text))
      .map(({ file }) => file);

  it("one place binds the formation-mode buttons", () => {
    expect(filesWith(/\[data-formation-mode\]/)).toHaveLength(1);
  });

  it("one place draws a header's title row, with its New Game button", () => {
    expect(
      filesWith(/<div class="flex justify-between items-center mb-2">/),
    ).toEqual(["src/widgets/header.js"]);
  });

  it("spell selection draws a spell's row once", () => {
    const text = read("src/screens/spell-selection.js");
    expect(text.match(/spell-type-\$\{/g)).toHaveLength(1);
  });

  it("spell selection draws a caster's section frame once", () => {
    const text = read("src/screens/spell-selection.js");
    expect(text.match(/mb-6 last:mb-0 pb-4/g)).toHaveLength(1);
  });
});

describe("long parameter lists", () => {
  it("no function takes more than four parameters", () => {
    const code = appCode();
    expect(code.length).toBeGreaterThan(50);
    const long = code.flatMap(({ file, text }) =>
      functionsIn(parse(text))
        .filter(({ node }) => node.params.length > 4)
        .map(
          ({ name, line, node }) =>
            `${name} ${file}:${line} (${node.params.length})`,
        ),
    );
    expect(long).toEqual([]);
  });
});
