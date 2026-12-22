/**
 * One way to compare rule names (ruleKey) and one to tell which unit a list
 * means (isUnit): no module compares them its own way
 */
import { describe, it, expect } from "vitest";
import { ruleKey } from "../utils/rules.js";
import { unitKey, isUnit } from "../utils/unit-key.js";
import { appCode } from "./code-files.js";

describe("ruleKey", () => {
  it.each([
    ["Armour Bane (2)", "armour bane"],
    ["*Giant Attacks", "giant attacks"],
    ["Terror", "terror"],
    [undefined, ""],
    [null, ""],
  ])("%s is %s", (name, key) => {
    expect(ruleKey(name)).toBe(key);
  });
});

describe("isUnit", () => {
  const unit = (/** @type {string} */ id) => ({ id });

  it("unitKey is the id without what makes it unique", () => {
    expect(unitKey(unit("gor-herd.abc123"))).toBe("gor-herd");
  });

  it.each([
    ["gor-herd.a1", "gor-herd"],
    ["gor-herds.a1", "gor-herd"], // Battle Builder's plural
    ["witch-elf.a1", "witch-elf"],
    ["clanrats-renegade.a1", "clanrats"],
    ["clanrats-renegade.a1", "clanrats-renegade"],
  ])("%s is %s", (id, key) => {
    expect(isUnit(unit(id), key)).toBe(true);
  });

  it("not a unit whose id only starts the same", () => {
    expect(isUnit(unit("gor-herd-chief.a1"), "gor-herd")).toBe(false);
  });
});

describe("no module has its own", () => {
  /** @param {RegExp} re */
  const filesWith = (re) =>
    appCode()
      .filter(({ text }) => re.test(text))
      .map(({ file }) => file);

  it("a rule's name is made a key only in utils/rules.js", () => {
    expect(
      filesWith(/normaliseRuleName\((?:[^()]|\([^()]*\))*\)\s*\.toLowerCase/),
    ).toEqual(["src/utils/rules.js"]);
  });

  it("a unit's key is taken from its id only in utils/unit-key.js", () => {
    expect(filesWith(/\bid\.split\("\."\)\[0\]/)).toEqual([
      "src/utils/unit-key.js",
    ]);
  });
});
