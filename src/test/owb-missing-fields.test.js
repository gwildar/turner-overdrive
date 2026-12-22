import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";

/** An Orc Mob, with whatever the test adds */
const orcMob = (extra = {}) => ({
  id: "orc-mob.test",
  name_en: "Orc Mob",
  points: 5,
  strength: 10,
  lores: [],
  specialRules: { name_en: "Close Order" },
  equipment: [],
  armor: [],
  options: [],
  mounts: [],
  items: [],
  command: [],
  ...extra,
});

// A list from another tool, or edited by hand, may leave out fields Old
// World Builder always writes: those are read as empty, not as undefined
describe("an OWB list with fields missing", () => {
  it("reads a list without a name or points", () => {
    const army = parseArmyList({ core: [orcMob()] });
    expect(army.name).toBe("Unknown Army");
    expect(army.points).toBe(0);
    expect(army.units).toHaveLength(1);
  });

  it("leaves out an item or option without a name", () => {
    const army = parseArmyList({
      core: [
        orcMob({
          options: [{ active: true }, { name_en: "Shields", active: true }],
          items: [
            {
              selected: [
                { type: "enchanted-item" },
                { name_en: "Da Thinkin' Orc's 'At", type: "enchanted-item" },
              ],
            },
          ],
        }),
      ],
    });
    const [mob] = army.units;
    expect(mob.magicItems.map((i) => i.name)).toEqual([
      "Da Thinkin' Orc's 'At",
    ]);
    expect(mob.magicItems.every((i) => typeof i.name === "string")).toBe(true);
  });
});
