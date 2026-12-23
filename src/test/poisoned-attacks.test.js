import { partial, defined, findAll } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { computePoisonedAttacks } from "../parsers/weapons.js";
import { byId } from "../dom.js";
import { renderGameScreen } from "../screens/game.js";
import { plainChip } from "../core/rules/step-chips.js";
import { installInfoModal } from "../tools/info-sheet.js";
import { SPECIAL_RULES } from "../data/special-rules.js";
import { getAllSubPhases } from "../phases.js";
import { savePhaseIndex, saveCharacterAssignments } from "../state.js";
import { getApp, loadArmy, startGame } from "./helpers.js";

installInfoModal();

const poisoned = (qualifier) =>
  computePoisonedAttacks([
    partial({
      displayName: `Poisoned Attacks${qualifier ? ` (${qualifier})` : ""}`,
    }),
  ]);

describe("computePoisonedAttacks", () => {
  it("counts an unqualified rule", () => {
    expect(poisoned("")).toBe(true);
  });

  it.each(["javelins only", "Javelins only", "javelins and shortbows only"])(
    "ignores a rule for ranged weapons only (%s)",
    (q) => expect(poisoned(q)).toBe(false),
  );

  it.each([
    "Steed of Slaanesh only",
    "Necroserpent only",
    "Doomfire Warlocks and Master only",
    "venomous tail only",
  ])("counts a rule for models or combat weapons (%s)", (q) =>
    expect(poisoned(q)).toBe(true),
  );

  it("is false without the rule", () => {
    expect(computePoisonedAttacks([partial({ displayName: "Hatred" })])).toBe(
      false,
    );
  });
});

describe("Poisoned Attacks under a weapon the unit has it only through", () => {
  beforeEach(() => {
    localStorage.clear();
    saveCharacterAssignments({});
    const army = loadArmy("tsn-june");
    startGame(army);
    savePhaseIndex(
      getAllSubPhases().findIndex((s) => s.subPhase.id === "choose-fight"),
    );
    renderGameScreen(army);
  });

  it("the Kharibdyss's link opens the rule, saying it is the weapon's", () => {
    const card = defined(
      findAll(getApp(), "main [data-card]").find((el) =>
        el
          .querySelector(".font-semibold")
          ?.textContent?.startsWith("Kharibdyss"),
      ),
    );
    const row = defined(
      findAll(card, "[data-weapon]").find((r) =>
        r.textContent.includes("Writhing Tentacles"),
      ),
    );
    defined(
      findAll(row, "[data-info]").find((b) =>
        b.textContent.includes("Poisoned Attacks"),
      ),
    ).click();
    const text = byId("info-sheet").textContent;
    expect(text).toContain("From Writhing Tentacles:");
    expect(text).toContain("Natural 6 To Hit");
  });
});

describe("plainChip", () => {
  it("never opens a rule that has phase text with an empty body", () => {
    for (const rule of SPECIAL_RULES) {
      const chip = plainChip(rule.displayName ?? rule.id, { version: null });
      if (chip?.kind === "rule" && !chip.text) {
        const phased = rule.phases?.some(
          (p) => typeof p === "object" && p.description,
        );
        expect(phased, rule.id).toBe(false);
      }
    }
  });

  it("notes the weapon a rule comes from", () => {
    expect(
      plainChip("Poisoned Attacks", { weapon: "Claws", version: null })?.text,
    ).toMatch(/^From Claws: Natural 6/);
    expect(
      plainChip("Poisoned Attacks", { version: null })?.text,
    ).not.toContain("From");
  });
});
