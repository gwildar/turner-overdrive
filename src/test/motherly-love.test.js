import { describe, it, expect, beforeEach } from "vitest";
import { findAll } from "./typed.js";
import { parseArmyList } from "../army.js";
import { findAnyRule } from "../data/special-rules.js";
import { renderGameScreen } from "../screens/game.js";
import { getAllSubPhases } from "../phases.js";
import { savePhaseIndex, saveCharacterAssignments } from "../state.js";
import { getApp, startGame } from "./helpers.js";
import trolls from "./fixtures/trolls.owb.json";

const all = getAllSubPhases();

/** The trolls list without Ogdruz (who lends his Ld anyway) */
function trollsList(/** @type {string | null} */ composition) {
  const json = structuredClone(/** @type {any} */ (trolls));
  json.characters = json.characters.filter(
    (/** @type {any} */ c) => c.name_en === "Troll Hag",
  );
  json.armyComposition = composition;
  return parseArmyList(json);
}

/** The Rally step's "use this Ld" links for Troll units */
function trollLdLinks(/** @type {import("../types").Army} */ army) {
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "rally"));
  renderGameScreen(army);
  return findAll(getApp(), '[data-info="aid:troll"]');
}

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("the Troll Hag (rulebook p.38-39)", () => {
  it("Motherly Love is her attack: Smother, Mother or Mither on a D6", () => {
    const rule = findAnyRule("motherly love");
    const fight = /** @type {any[]} */ (rule?.phases ?? []).find(
      (p) => typeof p === "object" && p.subPhaseId === "choose-fight",
    );
    expect(
      fight?.table?.rows.map((/** @type {any} */ r) => [r.roll, r.result]),
    ).toEqual([
      ["1-2", "Smother"],
      ["3-4", "Mother"],
      ["5-6", "Mither"],
    ]);
    expect(rule && "lendsLdTo" in rule).toBe(false);
  });

  it("her table can be opened from the Choose & Fight step", async () => {
    const { installInfoModal } = await import("../tools/info-sheet.js");
    installInfoModal();
    const army = trollsList("troll-horde");
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army);
    const chip = findAll(getApp(), "[data-info]").find((b) =>
      /Motherly Love/.test(b.textContent ?? ""),
    );
    expect(chip).toBeDefined();
    chip?.click();
    const sheet = document.getElementById("info-sheet")?.textContent ?? "";
    expect(sheet).toContain("Smother");
    expect(sheet).toContain("Mither");
  });

  it("in a Troll Horde, Trolls may use her Leadership (Oi! Dis Way!)", () => {
    expect(trollLdLinks(trollsList("troll-horde"))).toHaveLength(1);
  });

  it("outside a Troll Horde, they may not", () => {
    expect(trollLdLinks(trollsList(null))).toHaveLength(0);
  });
});
