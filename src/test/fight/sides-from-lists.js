/** Sides built from the test lists, for the fight's tests */
import fs from "node:fs";
import { convertArmyFile, parseArmyList } from "../../army.js";
import { ownGame } from "../../fight/rules/own-game.js";
import { sideOf } from "../../fight/rules/side.js";

const FIXTURES = "src/test/fixtures";

export const listNames = () =>
  fs.readdirSync(FIXTURES).filter((f) => f.endsWith(".json"));

/** @param {string} file */
export const armyFrom = async (file) =>
  parseArmyList(
    await convertArmyFile(
      JSON.parse(fs.readFileSync(`${FIXTURES}/${file}`, "utf8")),
    ),
    ownGame({}),
  );

/** @param {import("../../types").Army} army @param {string} name */
export function unitNamed(army, name) {
  const unit = army.units.find((u) => u.name === name);
  if (!unit) throw new Error(`no ${name}`);
  return unit;
}

/**
 * A unit's side, choosing nothing but what's given
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {Partial<import("../../fight/types").Choice>} [choice]
 * @param {Partial<import("../../fight/types").Situation>} [situation]
 */
export const built = (army, unit, choice = {}, situation = {}) =>
  sideOf(
    army,
    {
      unitId: unit.id,
      charIds: [],
      weapon: null,
      mode: null,
      charWeapons: {},
      width: null,
      contact: null,
      duellist: null,
      retired: null,
      bsbNear: false,
      generalNear: false,
      ...choice,
    },
    { charged: 0, wasCharged: false, enemy: unit, ...situation },
  );
