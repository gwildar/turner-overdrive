import { describe, it, expect, afterEach } from "vitest";
import { loadArmy, startGame } from "./helpers.js";
import { openArmyList } from "../tools/army-list-sheet.js";
import { importArmy } from "../army.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";

describe("army list sheet", () => {
  afterEach(() => {
    document.getElementById("army-list")?.remove();
  });

  it("shows a mount's special rules on its rider's card", () => {
    startGame(loadArmy("de-renegade-draft"));
    openArmyList();
    const hag = document.querySelector('[data-army-list-unit^="death hag"]');
    const mountRules = hag?.querySelector("[data-mount-rules]");
    expect(mountRules?.textContent).toContain("Cauldron of Blood");
    expect(mountRules?.textContent).toMatch(/Impact Hits/);
    // the rider's own row names the rider, so each set is clearly whose
    expect(hag?.textContent).toContain("Death Hag rules");
  });

  /**
   * @param {string} name
   * @param {string} gear
   */
  const cardFor = (name, gear) => {
    const json = structuredClone(/** @type {any} */ (exiles));
    json.rare = [
      ...(json.rare ?? []),
      {
        name_en: name,
        id: "weapon-line.test",
        points: 100,
        command: [],
        equipment: [{ name_en: gear, active: true, id: 0 }],
        armor: [],
        options: [],
        specialRules: { name_en: "Levies" },
      },
    ];
    startGame(importArmy(json));
    openArmyList();
    return document.querySelector(
      `[data-army-list-unit^="${name.toLowerCase()}"]`,
    );
  };

  it("shows a Bombard's range, S, AP and rule chips", () => {
    const line = cardFor("Bombard", "Bombard, Hand weapons")?.querySelector(
      "[data-weapon-line]",
    );
    expect(line?.textContent).toContain('48"');
    expect(line?.textContent).toContain("S 8");
    expect(line?.textContent).toContain("AP -3");
    expect(line?.textContent).toContain("Cumbersome");
    expect(line?.querySelector("[data-info]")).not.toBeNull();
  });

  it("shows a Field Trebuchet's profile without its long description", () => {
    const line = cardFor(
      "Field Trebuchet",
      "Field Trebuchet, Hand weapons",
    )?.querySelector("[data-weapon-line]");
    expect(line?.textContent).toContain("S 5(10)");
    expect(line?.textContent).toContain("Bombardment");
    expect(line?.textContent).not.toContain("shoots like a stone thrower");
  });

  it("shows an ordinary shooting unit's weapon line too", () => {
    startGame(loadArmy("dark-elves"));
    openArmyList();
    const card = document.querySelector('[data-army-list-unit*="crossbow"]');
    const line = card?.querySelector("[data-weapon-line]");
    expect(line?.textContent).toMatch(/Crossbow|Handbow/);
    expect(line?.textContent).toMatch(/S \d/);
  });
});
