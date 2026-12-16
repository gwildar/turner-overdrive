/**
 * A list writes marks on its names: an army tag ("Lance {bretonnia}"), a
 * footnote ("Rune of Fury*"), a rule's parameter ("Armour Bane (1)"). One
 * module takes each mark off: no other code has its own regex for it
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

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

/** Files whose code has `pattern`, but not `home` (the one that may) */
const usersOf = (/** @type {RegExp} */ pattern, /** @type {string} */ home) =>
  filesIn("src")
    .map((f) => f.split(path.sep).join("/"))
    .filter((f) => f !== home)
    .filter((f) => pattern.test(fs.readFileSync(f, "utf8")));

describe("one place takes each mark off a name", () => {
  it("an army tag {…}: utils/kit.js", () =>
    expect(usersOf(/\\\{\[\^\}\]\*\\\}/, "src/utils/kit.js")).toEqual([]));

  it("a footnote *: utils/kit.js", () =>
    expect(
      usersOf(/\\\*\+?\$|\^\\\*\+/, "src/utils/kit.js").filter(
        (f) => f !== "src/utils/rules.js",
      ),
    ).toEqual([]));

  it("a rule's parameter (…): utils/rules.js", () =>
    expect(
      usersOf(/\\\(\.\*\??\\\)\\s\*\$|\\\(\.\*\\\)\$/, "src/utils/rules.js"),
    ).toEqual([]));
});
