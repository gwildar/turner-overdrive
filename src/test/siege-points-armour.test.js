import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { validateArmy } from "../army-validation.js";
import exiles from "./fixtures/bretonnian-exiles.owb.json";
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
