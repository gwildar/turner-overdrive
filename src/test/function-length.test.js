/**
 * No function grows past the limit. The limit is the longest function
 * when the test was written: lower it as long functions are split, never
 * raise it. A function at the limit is split (Extract Function) before
 * it gains a line
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Linter } from "eslint";

const MAX_LINES = 127;

/** @param {string} dir @returns {string[]} */
const filesIn = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory())
      return [path.join("src", "test"), path.join("src", "data")].includes(p)
        ? []
        : filesIn(p);
    return /\.js$/.test(e.name) ? [p] : [];
  });

describe("function length", () => {
  it(`no function in src is longer than ${MAX_LINES} lines`, () => {
    const linter = new Linter({ configType: "flat" });
    const config = [
      {
        languageOptions: {
          ecmaVersion: /** @type {const} */ ("latest"),
          sourceType: /** @type {const} */ ("module"),
        },
        rules: {
          "max-lines-per-function": /** @type {const} */ ([
            "error",
            { max: MAX_LINES },
          ]),
        },
      },
    ];
    const tooLong = filesIn("src").flatMap((f) =>
      linter
        .verify(fs.readFileSync(f, "utf8"), config, f)
        .map((m) => `${f.split(path.sep).join("/")}:${m.line} ${m.message}`),
    );
    expect(tooLong).toEqual([]);
  });
});
