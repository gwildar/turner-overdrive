import { describe, it, expect, beforeEach } from "vitest";
import { partial, testArmy } from "./typed.js";
import { movementStatsView } from "../movement/views/movement.js";
import { saveCharacterAssignments } from "../state.js";

/**
 * @param {string} id
 * @param {string} Ld
 * @param {Partial<import("../types").Unit>} [over]
 * @returns {import("../types").Unit}
 */
const unit = (id, Ld, over = {}) =>
  partial({
    id,
    name: id,
    category: "core",
    strength: 10,
    stats: [partial({ Name: id, M: "4", Ld, troopType: ["RI"] })],
    specialRules: [],
    magicItems: [],
    ...over,
  });

/** @param {import("../types").Unit[]} units */
const ldOf = (...units) =>
  movementStatsView(testArmy({ units }))
    ?.rows.find((r) => r.unitId === "unit")
    ?.pills.filter((p) => p.label === "Ld")
    .map((p) => [p.was, p.value]);

const rule = (/** @type {string} */ displayName) => partial({ displayName });

describe("the Ld to march near an enemy", () => {
  beforeEach(() => saveCharacterAssignments({}));

  it("is the unit's own", () => {
    expect(ldOf(unit("unit", "7"))).toEqual([[undefined, "7"]]);
  });

  it("is a joined character's when better", () => {
    saveCharacterAssignments({ lord: "unit" });
    const lord = unit("lord", "9", { category: "characters", strength: 1 });
    expect(ldOf(unit("unit", "7"), lord)).toEqual([[undefined, "9"]]);
  });

  it("has a musician's +1, up to 10", () => {
    expect(ldOf(unit("unit", "7", { hasMusician: true }))).toEqual([
      ["7", "8"],
    ]);
    expect(ldOf(unit("unit", "10", { hasMusician: true }))).toEqual([
      [undefined, "10"],
    ]);
  });

  it("needs no test for a Drilled unit or a Virtue of Discipline", () => {
    const free = [[undefined, "no test"]];
    expect(
      ldOf(unit("unit", "7", { specialRules: [rule("Drilled")] })),
    ).toEqual(free);
    saveCharacterAssignments({ lord: "unit" });
    const lord = unit("lord", "9", {
      category: "characters",
      strength: 1,
      magicItems: [
        partial({ name: "Virtue of Discipline", marchesFreely: true }),
      ],
    });
    expect(ldOf(unit("unit", "7"), lord)).toEqual(free);
  });
});
