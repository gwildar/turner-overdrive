/**
 * What each panel describes (PanelView), read as data: the renderer is
 * tested in widgets.test.js
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { loadArmy } from "./helpers.js";
import { saveCharacterAssignments } from "../state.js";
import { setStepInfo, stepInfo, resetCoverage } from "../context/chips.js";
import { leadershipView } from "../context/combat-weapons.js";
import { movementStatsView, reserveMoveView } from "../context/movement.js";

beforeEach(() => localStorage.clear());
afterEach(() => setStepInfo(null));

/**
 * A step's view of the Exiles
 * @param {string} step
 * @param {import("../types").PhaseId} phase
 * @param {(army: import("../types").Army) => import("../types").PanelView | null} viewOf
 */
function exiles(step, phase, viewOf) {
  const army = loadArmy("bretonnian-exiles");
  resetCoverage();
  setStepInfo(stepInfo(army, step, phase));
  const view = viewOf(army);
  if (!view) throw new Error("no view");
  return view;
}

/** @param {import("../types").PanelView} view @param {string} name */
const rowNamed = (view, name) => {
  const row = view.rows.find((r) => r.name === name);
  if (!row) throw new Error(`no row ${name}: ${view.rows.map((r) => r.name)}`);
  return row;
};

describe("Rally Leadership", () => {
  const view = () =>
    exiles("rally", "strategy", (a) =>
      leadershipView(a, "Rally Leadership", { rally: true }),
    );

  it("shows the musician's +1 as a change to Ld", () => {
    const row = rowNamed(view(), "Yeomen Guard");
    expect(row.count).toBe("x33");
    expect(row.pills[0]).toMatchObject({ label: "Ld", value: "7", was: "6" });
    expect(row.icons).toContain("🎺");
  });

  it("gives the BSB its icon and its aid as a chip", () => {
    const row = rowNamed(view(), "Paladin");
    expect(row.icons).toContain("🚩");
    expect(row.chips.map((c) => c.name)).toContain("Hold Your Ground");
  });
});

describe("Rally Leadership, with the General and BSB joined", () => {
  it("names them after the unit, with their aids", () => {
    const army = loadArmy("bretonnian-exiles");
    const id = (/** @type {(u: import("../types").Unit) => boolean} */ f) =>
      army.units.find(f)?.id ?? "";
    const knights = id((u) => /^Pegasus Knight/.test(u.name));
    saveCharacterAssignments({
      [id((u) => Boolean(u.isGeneral))]: knights,
      [id((u) => Boolean(u.isBSB))]: knights,
    });
    resetCoverage();
    setStepInfo(stepInfo(army, "rally", "strategy"));
    const view = leadershipView(army, "Rally Leadership", { rally: true });
    const row = view?.rows.find((r) => r.unitId === knights);
    expect(row?.joined.map((j) => [j.name, j.chips.map((c) => c.key)])).toEqual(
      [
        ["Baron", ["aid:inspiring-presence"]],
        ["Paladin", ["aid:hold-your-ground"]],
      ],
    );
  });
});

describe("Movement", () => {
  const view = () =>
    exiles("remaining-moves", "movement", (a) => movementStatsView(a));

  it("puts fly, Movement and march in one pill", () => {
    expect(rowNamed(view(), "Pegasus Knights").pills).toEqual([
      expect.objectContaining({
        label: "Move",
        value: 'Fly 10" / 7" · March 14"',
      }),
    ]);
    expect(rowNamed(view(), "Yeomen Guard").pills[0].value).toBe(
      '4" · March 8"',
    );
  });
});

describe("Reserve Move", () => {
  it("lists who may make one, and how far", () => {
    const v = exiles("reserve-moves", "shooting", (a) => reserveMoveView(a));
    expect(v.rows.map((r) => `${r.name} ${r.count}`)).toEqual([
      "Mounted Yeomen x6",
    ]);
    expect(v.rows[0].pills[0]).toMatchObject({ label: "Move", value: '8"' });
    expect(v.intro).toContain("basic move (no march)");
  });
});
