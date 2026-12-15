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
import { chargeView } from "../context/charge.js";
import { fleeView } from "../context/flee.js";
import { randomMoverView } from "../context/random-mover.js";
import { parseArmyList } from "../army.js";
import squigs from "./fixtures/orc-and-goblin-squigs.owb.json";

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

describe("Max Declarable Charge", () => {
  const view = () =>
    exiles("declare-charges", "movement", (a) => chargeView(a));

  it("puts the charge in a pill, and what changes it in chips", () => {
    const row = rowNamed(view(), "Paladin");
    expect(row.pills).toEqual([
      expect.objectContaining({ label: "Charge", value: 'Fly 22" / 19"' }),
    ]);
    const names = row.chips.map((c) => c.name);
    expect(names).toContain("Swiftstride");
    expect(names).toContain("Impetuous");
    // its must-not-miss text goes with the chip, in the unit's own band
    expect(row.chips.find((c) => c.name === "Impetuous")?.inline).toBe(true);
  });

  it("explains the Fear test, and says who doesn't take it", () => {
    const v = view();
    expect(v.intro).toContain("takes a Leadership test first");
    expect(rowNamed(v, "The Green Knight").lines).toContainEqual(
      expect.objectContaining({ text: "No Fear test (Immune to Psychology)" }),
    );
  });

  it("lists a unit's characters as joined, not as a line", () => {
    const army = loadArmy("bretonnian-exiles");
    const baron = army.units.find((u) => u.name === "Baron")?.id ?? "";
    const knights =
      army.units.find((u) => u.name === "Knight of the Realm")?.id ?? "";
    saveCharacterAssignments({ [baron]: knights });
    resetCoverage();
    setStepInfo(stepInfo(army, "declare-charges", "movement"));
    const row = chargeView(army)?.rows.find((r) => r.unitId === knights);
    expect(row?.joined.map((j) => j.name)).toEqual(["Baron"]);
    expect(row?.lines.map((l) => l.text).join(" ")).not.toContain("Baron");
  });

  it("folds on the opponent's turn, its changes as lines", () => {
    const army = loadArmy("bretonnian-exiles");
    resetCoverage();
    const v = chargeView(army, { folded: true });
    expect(v?.fold).toBeTruthy();
    expect(v?.intro).toBeUndefined();
    const paladin = v?.rows.find((r) => r.name === "Paladin");
    expect(paladin?.chips).toEqual([]);
    expect(paladin?.lines.map((l) => l.text)).toContain('Swift +3"');
  });
});

describe("Flee Rolls", () => {
  it("one row per kind of roll: its dice, and who makes it", () => {
    const v = exiles("compulsory-moves", "movement", (a) => fleeView(a));
    expect(v.rows).toHaveLength(1);
    expect(v.rows[0].name).toBe("Swiftstride");
    expect(v.rows[0].pills[0]).toMatchObject({
      label: "Flee",
      value: "2D6 + D6 optional",
    });
    expect(v.rows[0].lines.map((l) => l.text).join(" | ")).toContain(
      "Baron, Paladin, Outcast Wizard, Mounted Yeomen x6, Pegasus Knights x6",
    );
  });
});

describe("Random Movers", () => {
  it("each mover's dice in a pill", () => {
    const army = parseArmyList(/** @type {any} */ (squigs));
    resetCoverage();
    const v = randomMoverView(army);
    expect(
      v?.rows.map((r) => [
        `${r.name}${r.count ? ` ${r.count}` : ""}`,
        r.pills[0]?.value,
      ]),
    ).toContainEqual(["Squig Hoppers x5", '3D6"']);
  });
});
