import { describe, it, expect, afterEach } from "vitest";
import { loadArmy, startGame } from "./helpers.js";
import { openArmyList } from "../tools/army-list-sheet.js";
import { importArmy } from "../army.js";
import { saveChaosRewards } from "../state.js";
import { chipInfo } from "../widgets/chip.js";
import heralds from "./fixtures/heralds-of-darkness.owb.json";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import seaGuard from "./fixtures/sea-guard-garrison.owb.json";
import cathay from "./fixtures/grand-cathay.owb.json";
import darkElves from "./fixtures/dark-elves.owb.json";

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

  it("shows the kit the list took, not the profile's default", () => {
    startGame(importArmy(seaGuard));
    openArmyList();
    const kit = document
      .querySelector(`[data-army-list-unit^="ship's companies"]`)
      ?.querySelector("[data-kit]")?.textContent;
    // spears and shields chosen over warbows, light armour bought
    expect(kit).toMatch(/Thrusting spears/i);
    expect(kit).toMatch(/Shields/i);
    expect(kit).toMatch(/Light armour/i);
    // an option that isn't kit isn't listed as kit
    expect(kit).not.toMatch(/Veteran/);
  });

  it("a weapon's AP has the Chaos Reward its bearer took", () => {
    const json = structuredClone(/** @type {any} */ (heralds));
    const champion = json.characters.find((/** @type {any} */ u) =>
      u.id.startsWith("champion-of-ruin"),
    );
    for (const e of champion.equipment) e.active = e.name_en === "Great weapon";
    const textWith = (/** @type {{ roll: number, d3: number }[]} */ taken) => {
      startGame(importArmy(json));
      saveChaosRewards(champion.id, taken);
      document.getElementById("army-list")?.remove();
      openArmyList();
      return chipInfo("equipment:Great Weapon")?.body;
    };
    expect(textWith([])).toContain("AP -2.");
    expect(textWith([{ roll: 4, d3: 2 }])).toContain("AP -4.");
  });

  /**
   * A unit's kit line on the sheet
   * @param {any} json
   * @param {string} unit - its card's name, lower case
   */
  const kitOn = (json, unit) => {
    startGame(importArmy(json));
    openArmyList();
    return document
      .querySelector(`[data-army-list-unit^="${unit}"]`)
      ?.querySelector("[data-kit]")?.textContent;
  };

  it("shows a ridden monster's own kit: a Longma's Crown of horns", () => {
    expect(kitOn(cathay, "shugengan lord")).toMatch(
      /Great Spirit Longma: Crown of horns/,
    );
  });

  it("shows a mount's own kit, not its ranged weapon (on its line)", () => {
    const kit = kitOn(darkElves, "dark elf dreadlord");
    expect(kit).toMatch(/Black Dragon: Wicked claws, Serrated maw/i);
    expect(kit).not.toMatch(/noxious breath/i);
  });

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

  it("shows a Field Trebuchet's profile and its notes", () => {
    const line = cardFor(
      "Field Trebuchet",
      "Field Trebuchet, Hand weapons",
    )?.querySelector("[data-weapon-line]");
    expect(line?.textContent).toContain("S 5(10)");
    expect(line?.textContent).toContain("Bombardment");
    expect(line?.textContent).toContain("Stone Thrower Misfire table");
    expect(line?.textContent).toContain("only the model under the centre hole");
  });

  it("shows an ordinary shooting unit's weapon line too", () => {
    startGame(loadArmy("dark-elves"));
    openArmyList();
    const card = document.querySelector('[data-army-list-unit*="crossbow"]');
    const line = card?.querySelector("[data-weapon-line]");
    expect(line?.textContent).toMatch(/Crossbow|Handbow/);
    expect(line?.textContent).toMatch(/S \d/);
  });

  /**
   * The kit line's chip for an item, and what its sheet says
   * @param {Element | null | undefined} card
   * @param {RegExp} name
   */
  const kitChip = (card, name) => {
    const chip = [
      ...(card?.querySelectorAll("[data-kit] [data-info]") ?? []),
    ].find((c) => name.test(c.textContent ?? ""));
    const info = chip
      ? chipInfo(chip.getAttribute("data-info") ?? "")
      : undefined;
    return { chip, info };
  };

  it("links a unit's weapons and armour to their rules", () => {
    startGame(importArmy(structuredClone(/** @type {any} */ (exiles))));
    openArmyList();
    const card = document.querySelector(
      '[data-army-list-unit^="pegasus knights"]',
    );
    const lance = kitChip(card, /lance/i);
    expect(lance.info?.kind).toBe("equipment");
    expect(lance.info?.body).toContain("S+2");
    expect(lance.info?.body).toContain("AP -2");
    expect(lance.info?.body).toContain("Armour Bane (1)");
    expect(kitChip(card, /heavy armour/i).info?.body).toContain("5+");
    expect(kitChip(card, /shield/i).info?.body).toMatch(/by 1/);
    expect(kitChip(card, /barding/i).info?.body).toMatch(/by 1/);
  });

  it("lists each piece of kit once", () => {
    startGame(importArmy(structuredClone(/** @type {any} */ (exiles))));
    openArmyList();
    document.querySelectorAll("[data-kit]").forEach((kit) => {
      const keys = [...kit.querySelectorAll("[data-info]")].map((c) =>
        c.getAttribute("data-info"),
      );
      expect(keys).toEqual([...new Set(keys)]);
    });
  });

  it("leaves a weapon with its own line out of the kit (a Bombard's name once)", () => {
    const card = cardFor("Bombard", "Bombard, Hand weapons");
    // its name and its weapon line (its profile table aside): not a third
    // time in its kit
    const text = /** @type {Element} */ (card?.cloneNode(true));
    text.querySelector("table")?.remove();
    expect(text.textContent?.match(/bombard/gi)).toHaveLength(2);
    expect(card?.querySelector("[data-weapon-line]")?.textContent).toContain(
      "Bombard",
    );
  });
});
