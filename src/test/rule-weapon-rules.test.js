/**
 * A rule that gives some of the unit's weapons a rule of their own:
 * Flaming Arrows gives an Empire Archers unit's warbows Flaming Attacks
 */
import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { defined } from "./typed.js";
import list from "./fixtures/knightly-order-morr.owb.json";

/** @param {boolean} flaming */
const archers = (flaming) => {
  const json = /** @type {any} */ (structuredClone(list));
  const raw = json.core.find((/** @type {any} */ u) =>
    u.id.startsWith("empire-archers"),
  );
  if (flaming)
    raw.options.push({
      name_en: "Flaming Arrows",
      points: 0.5,
      perModel: true,
      active: true,
      id: 9,
    });
  return defined(parseArmyList(json).units.find((u) => u.id === raw.id));
};

describe("Flaming Arrows", () => {
  it("gives the warbows Flaming Attacks", () => {
    const warbow = defined(
      archers(true).shootingWeapons?.find((w) => w.name === "Warbow"),
    );
    expect(warbow.rules).toEqual(["Volley Fire", "Flaming Attacks"]);
  });

  it("without it, the warbows are plain", () => {
    const warbow = defined(
      archers(false).shootingWeapons?.find((w) => w.name === "Warbow"),
    );
    expect(warbow.rules).toEqual(["Volley Fire"]);
  });
});
