/**
 * A combat card's weapons, each fact once: models with the same weapons
 * listed first (I, A, WS), then the weapons they share (S, AP, rules); a
 * weapon with a choice of profiles under its name, its note said once
 */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { currentGame } from "../state.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { collectWeaponRows } from "../combat/rules/weapon-rows.js";
import { weaponLinesOf } from "../combat/views/weapon-lines.js";
import { bandBody } from "../widgets/blocks.js";
import { defined } from "./typed.js";
import menAtArms from "./fixtures/bretonnia-men-at-arms.owb.json";

const CHOOSE = "Choose a profile when the combat is chosen.";

/** @param {(rows: import("../combat/rules/weapon-rows.js").WeaponRow[]) => any} [change] */
function men(change = (rows) => rows) {
  localStorage.clear();
  const army = importArmy(/** @type {any} */ (menAtArms));
  const card = defined(
    buildCombatEntries(army, currentGame()).find((c) =>
      collectWeaponRows(c).some((r) => r.name.startsWith("Polearm")),
    ),
  );
  const rows = change(collectWeaponRows(card));
  const lines = weaponLinesOf(rows, card.unitId ?? "", card.unitName, null);
  const el = document.createElement("div");
  el.innerHTML = bandBody({ kind: "weapons", weapons: lines });
  return { rows, lines, el, text: el.textContent ?? "" };
}
const cells = (/** @type {import("../widgets/types").WeaponLine} */ l) =>
  l.cells.map((c) => c.text).join(" ");
/** @param {string} html */
function plain(html) {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el.textContent ?? "";
}
const count = (/** @type {string} */ text, /** @type {string} */ part) =>
  text.split(part).length - 1;

describe("models with the same weapons", () => {
  it("are listed first, each with its I, A and WS", () => {
    const { rows, lines } = men();
    const labels = [...new Set(rows.map((r) => r.label))];
    expect(labels.length).toBeGreaterThan(1);
    const models = lines.filter((l) => l.role === "model");
    expect(models.map((l) => plain(l.name))).toEqual(labels);
    for (const m of models) {
      const row = defined(rows.find((r) => r.label === plain(m.name)));
      expect(cells(m)).toBe(`I${row.i} A${row.displayA} WS${row.ws}`);
    }
    expect(lines.slice(0, models.length)).toEqual(models);
  });

  it("have their weapons once, with S and AP", () => {
    const { lines } = men();
    const weapons = lines.filter((l) => !l.role || l.role === "profile");
    expect(weapons.map((l) => [plain(l.name), cells(l)])).toEqual([
      ["Hand Weapon", "S3 -"],
      ["Single-handed", "S3 -"],
      ["Double-handed", "S4 AP-1"],
    ]);
  });
});

describe("a mount under shared weapons", () => {
  it("is ruled off from them, with its own full profile", () => {
    const { lines } = men((rows) => [
      ...rows,
      { ...rows[0], label: null, name: "Bretonnian Warhorse" },
    ]);
    const mount = defined(lines.at(-1));
    expect(mount.cells).toHaveLength(5);
    expect(lines.at(-2)?.divide).toBe(true);
  });

  it("leaves no line under the last weapon without one", () => {
    expect(men().lines.at(-1)?.divide).toBeUndefined();
  });
});

describe("a weapon with a choice of profiles", () => {
  it("is named once, over its profiles, with its note said once", () => {
    const { lines, text } = men();
    const choice = lines.filter((l) => l.role === "choice");
    expect(choice.map((l) => plain(l.name))).toEqual(["Polearm"]);
    expect(count(text, "Polearm")).toBe(1);
    expect(count(text, CHOOSE)).toBe(1);
  });

  it("keeps each profile's own rules on it", () => {
    const { lines } = men();
    const rulesOn = (/** @type {string} */ name) => {
      const l = defined(lines.find((x) => plain(x.name) === name));
      return [
        ...l.chips.map((c) => c.name),
        ...(l.notes ?? []).map((n) => n.text),
      ].join();
    };
    expect(rulesOn("Single-handed")).toBe("Fight in Extra Rank");
    expect(rulesOn("Double-handed")).toBe("Requires Two Hands");
  });

  it("for a lone model, keeps the full profile on each line", () => {
    const { lines } = men((rows) =>
      rows
        .filter((r) => r.label === rows[0].label)
        .map((r) => ({ ...r, label: null })),
    );
    expect(lines.filter((l) => l.role === "model")).toEqual([]);
    const profile = defined(lines.find((l) => l.role === "profile"));
    expect(cells(profile)).toMatch(/^I\d A\d WS\d S3 -$/);
  });
});

describe("models that fight differently keep a block of their own", () => {
  /** @param {object} change - to the first champion's rows */
  const firstChanged = (change) =>
    men((rows) =>
      rows.map((r) => (r.label === rows[0].label ? { ...r, ...change } : r)),
    );

  it.each([
    ["Strength", { displayS: "4" }],
    ["AP", { ap: "-2" }],
    ["attack rules", { tags: { markers: [], rules: ["Magical Attacks"] } }],
    ["weapon rules", { rules: ["Armour Bane (1)"] }],
  ])("another %s", (_what, change) => {
    const { rows, lines } = firstChanged(change);
    const first = lines[0];
    expect(first.label).toBe(rows[0].label);
    expect(first.cells).toHaveLength(5);
    const models = lines.filter((l) => l.role === "model");
    expect(models.map((l) => plain(l.name))).not.toContain(rows[0].label);
  });

  it("a weapon with Attacks of its own", () => {
    const { rows, lines } = men((all) =>
      all.map((r) =>
        r.label === all[0].label && r.name === "Hand Weapon"
          ? { ...r, displayA: "9" }
          : r,
      ),
    );
    expect(lines[0].label).toBe(rows[0].label);
    expect(cells(lines[0])).toContain("A9");
  });
});
