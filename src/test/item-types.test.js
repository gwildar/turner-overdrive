import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { ITEM_TYPES, itemTypeEntry } from "../data/item-types.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";

/** @param {(t: import("../data/item-types.js").ItemTypeEntry) => boolean} f */
const typesWhere = (f) =>
  Object.entries(ITEM_TYPES)
    .filter(([, t]) => f(t))
    .map(([k]) => k)
    .sort();

describe("the item-type table", () => {
  it("each type's icon, as chips showed them", () => {
    expect(
      Object.fromEntries(
        Object.entries(ITEM_TYPES).map(([k, t]) => [k, t.icon]),
      ),
    ).toEqual({
      weapon: "⚔️",
      armour: "\u{1F6E1}️",
      talisman: "\u{1F9FF}",
      "arcane-item": "\u{1F52E}",
      "enchanted-item": "\u{1F48D}",
      banner: "\u{1F3F3}\u{FE0F}",
      standard: "\u{1F3F3}\u{FE0F}",
      virtue: "⚜️",
      pledge: "\u{1F4DC}",
    });
  });

  it("arcane items are listed with their Wizard's spells", () => {
    expect(typesWhere((t) => Boolean(t.withSpells))).toEqual(["arcane-item"]);
  });

  it("chosen in a list, these are also looked up as rules (as before)", () => {
    expect(typesWhere((t) => Boolean(t.readAsRule))).toEqual(
      ["arcane-item", "pledge"].sort(),
    );
    // a type the table doesn't know (a Gift of Khaine) is a rule
    expect(itemTypeEntry("gift")).toBeNull();
  });

  it("an item is singleUse exactly when its effect says so", () => {
    const disagree = MAGIC_ITEMS.filter(
      (i) => Boolean(i.singleUse) !== /single use/i.test(i.effect ?? ""),
    ).map((i) => i.name);
    expect(disagree).toEqual([]);
  });

  it("code outside src/data names no item type", () => {
    const dir = (/** @type {string} */ d) =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
        const p = `${d}/${e.name}`;
        if (e.isDirectory())
          return ["src/data", "src/test", "src/tools"].includes(p)
            ? []
            : dir(p);
        return p.endsWith(".js") ? [p] : [];
      });
    const found = dir("src").flatMap((file) =>
      [
        ...fs
          .readFileSync(file, "utf8")
          .matchAll(/"(arcane-item|enchanted-item|talisman)"/g),
      ].map((m) => `${file}: ${m[1]}`),
    );
    expect(found).toEqual([]);
  });
});
