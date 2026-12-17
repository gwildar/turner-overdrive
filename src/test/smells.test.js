/**
 * Guards against the code smells of the 2026-12-17 review (Fowler,
 * Refactoring): each test measures one smell, so it can't come back
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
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

describe("types live with their domain", () => {
  it("the shared types file holds only what's shared", () => {
    expect(read("src/types.d.ts").split("\n").length).toBeLessThan(650);
  });

  it.each(["data", "parsers", "state", "widgets"])(
    "src/%s/types.d.ts holds that layer's types",
    (dir) => {
      expect(fs.existsSync(`src/${dir}/types.d.ts`)).toBe(true);
    },
  );

  it("every JSDoc type names a type its file declares", () => {
    /** @type {Map<string, Set<string>>} */
    const declared = new Map();
    /** @param {string} file */
    const namesIn = (file) => {
      if (!declared.has(file))
        declared.set(
          file,
          new Set(
            [...read(file).matchAll(/^export (?:interface|type) (\w+)/gm)].map(
              (m) => m[1],
            ),
          ),
        );
      return /** @type {Set<string>} */ (declared.get(file));
    };
    const refs = appCode().flatMap(({ file, text }) =>
      [...text.matchAll(/import\("([./]+(?:\w+\/)*types)"\)\.(\w+)/g)].map(
        (m) => ({
          file,
          target: path.join(path.dirname(file), `${m[1]}.d.ts`),
          name: m[2],
        }),
      ),
    );
    expect(refs.length).toBeGreaterThan(500);
    const wrong = refs
      .filter(({ target, name }) => !namesIn(target).has(name))
      .map(({ file, target, name }) => `${file}: ${name} not in ${target}`);
    expect(wrong).toEqual([]);
  });
});

describe("message chains", () => {
  it("only utils/unit-profile.js reaches into a unit's profiles", () => {
    const code = appCode().filter(
      ({ file }) =>
        !file.startsWith("src/parsers/") &&
        file !== "src/utils/unit-profile.js",
    );
    expect(code.length).toBeGreaterThan(50);
    const reach = code.flatMap(({ file, text }) =>
      text
        .split("\n")
        .map((l, i) => ({ l, at: `${file}:${i + 1}` }))
        .filter(({ l }) => /\bstats(\?\.)?\[\d\]/.test(l))
        .map(({ at }) => at),
    );
    expect(reach).toEqual([]);
  });
});

describe("large modules", () => {
  it("no module is over 700 lines", () => {
    const code = appCode();
    expect(code.length).toBeGreaterThan(50);
    const large = code
      .map(({ file, text }) => ({ file, n: text.split("\n").length }))
      .filter(({ n }) => n > 700)
      .map(({ file, n }) => `${file} (${n})`);
    expect(large).toEqual([]);
  });
});

describe("mutable data", () => {
  it("no screen keeps state in a module-level let", () => {
    const screens = appCode().filter(({ file }) =>
      file.startsWith("src/screens/"),
    );
    expect(screens.length).toBeGreaterThan(10);
    const lets = screens.flatMap(({ file, text }) =>
      parse(text)
        .body.filter(
          (/** @type {any} */ s) =>
            s.type === "VariableDeclaration" && s.kind === "let",
        )
        .flatMap((/** @type {any} */ s) =>
          s.declarations.map((/** @type {any} */ d) => `${file}: ${d.id.name}`),
        ),
    );
    expect(lets).toEqual([]);
  });
});

describe("global data", () => {
  it("no rules module reads or writes the saved game itself", () => {
    const rules = appCode().filter(({ file }) =>
      /^src\/\w+\/rules\//.test(file),
    );
    expect(rules.length).toBeGreaterThan(20);
    const reads = rules
      .filter(
        ({ text }) =>
          /from "(\.\.\/)+state(\.js|\/)/.test(text) ||
          /\bcurrentGame\b/.test(text),
      )
      .map(({ file }) => file);
    expect(reads).toEqual([]);
  });
});
