import { defined } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import { parseArmyList } from "../army.js";
import { renderSpecialRulesContext } from "../context/special-rules-context.js";
import { findRule } from "../data/special-rules.js";
import { MAGIC_ITEMS } from "../data/magic-items.js";
import { startGame } from "./helpers.js";

beforeEach(() => localStorage.clear());

describe("rules an item says its holder gains", () => {
  it("every gainsRules entry is a known rule", () => {
    const unknown = MAGIC_ITEMS.flatMap((i) =>
      (i.gainsRules || [])
        .filter((r) => !findRule(r))
        .map((r) => `${i.name}: ${r}`),
    );
    expect(unknown).toEqual([]);
  });

  it("Antlers of the Great Hunt: Move Through Cover at Remaining Moves", () => {
    // an item added by hand: the list as untyped JSON
    const list = /** @type {any} */ (structuredClone(exiles));
    list.characters[0].items[0].selected.push({
      name_en: "Antlers of the Great Hunt",
      type: "enchanted-item",
      points: 25,
    });
    const army = parseArmyList(list);
    startGame(army);
    const html = renderSpecialRulesContext(army, {
      id: "remaining-moves",
    });
    expect(html).toContain("Move Through Cover");
    expect(html).toContain("Baron");
  });
});

describe("Feigned Flight", () => {
  it("is a charge reaction: not on your Declare Charges step", () => {
    expect(defined(findRule("feigned flight")).opponentOnly).toBe(true);
  });
});
