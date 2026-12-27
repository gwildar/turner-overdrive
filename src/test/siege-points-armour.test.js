import { describe, it, expect } from "vitest";
import { convertArmyFile, parseArmyList } from "../army.js";
import { validateArmy } from "../army-validation.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
import darkElvesFinal from "./fixtures/dark-elves-final.bb.json";
import pegasusBaron from "./fixtures/pegasus-baron-2plus.owb.json";

/** @param {any} json */
const yeomenGuard = (json) =>
  parseArmyList(json).units.find((u) => u.name === "Yeoman Guard");

describe("a command model's options count towards points", () => {
  it("the Grail Monk's Blessed Triptych adds its 25 pts", () => {
    /** @param {boolean} triptych */
    const withTriptych = (triptych) => {
      const json = structuredClone(/** @type {any} */ (exiles));
      const guard = json.core.find(
        (/** @type {any} */ u) => u.name_en === "Yeomen Guard",
      );
      const monk = guard.command.find(
        (/** @type {any} */ c) => c.name_en === "Grail Monk",
      );
      monk.active = true;
      monk.options[0].active = triptych;
      return { json, cost: monk.options[0].points };
    };
    const without = withTriptych(false);
    const withIt = withTriptych(true);
    expect(withIt.cost).toBe(25);
    expect(
      (yeomenGuard(withIt.json)?.points ?? 0) -
        (yeomenGuard(without.json)?.points ?? 0),
    ).toBe(25);
  });
});

describe("a mount with no armour save of its own", () => {
  it("a Baron's own 2+ on a Barded Pegasus isn't the mount's, and isn't warned about", () => {
    const army = parseArmyList(pegasusBaron);
    const baron = army.units[0];
    expect(baron.mount?.name).toBe("Barded Pegasus");
    expect(baron.armourSave).toBe("2+");
    expect(baron.armourSaveFromMount).toBe(false);
    expect(
      validateArmy(pegasusBaron, army).filter((w) =>
        w.message.includes("natural save"),
      ),
    ).toEqual([]);
  });
});

describe("a rider's armour no better than a Black Dragon's", () => {
  /** @param {any} list */
  const wasted = (list) =>
    validateArmy(list, parseArmyList(list)).filter((w) =>
      w.message.includes("natural save"),
    );
  /** Old World Builder's Dreadlord @param {string} armour @param {number} points */
  const dreadlord = (armour, points) => ({
    game: "the-old-world",
    army: "dark-elves",
    characters: [
      {
        id: "dark-elf-dreadlord.1",
        name_en: "Dark Elf Dreadlord",
        armor: [{ name_en: armour, active: true, points }],
        mounts: [{ name_en: "Black Dragon", active: true }],
      },
    ],
  });
  /** Battle Builder's, with this armour option too @param {string} [optionId] */
  const battleBuilder = async (optionId) => {
    const file = structuredClone(/** @type {any} */ (darkElvesFinal));
    const lord = file.units.find((/** @type {any} */ u) =>
      u.unitEntryId.endsWith("/dark-elf-dreadlord"),
    );
    lord.traitIds = []; // no magic armour
    if (optionId)
      lord.selectedOptions.push({
        groupId: `dark-elf-dreadlord-${optionId}`,
        optionId,
      });
    return convertArmyFile(file);
  };

  it("isn't warned about when it's the free armour he always has", async () => {
    expect(wasted(dreadlord("Light armour", 0))).toEqual([]);
    expect(wasted(await battleBuilder())).toEqual([]);
  });

  it("is when he paid for it", async () => {
    expect(wasted(dreadlord("Heavy armour", 3))).toHaveLength(1);
    expect(wasted(await battleBuilder("shield"))).toHaveLength(1);
  });
});
