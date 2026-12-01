import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { parseArmyList } from "../army.js";
import { renderCombatWeaponsContext } from "../context/combat-weapons.js";
import { getAllSubPhases } from "../phases.js";

describe("Troll Vomit (discussion #22)", () => {
  it("is one bonus attack that hits automatically, beside the Troll's own", () => {
    const army = parseArmyList(
      JSON.parse(fs.readFileSync("src/test/fixtures/trolls.owb.json", "utf8")),
    );
    const d = document.createElement("div");
    d.innerHTML = renderCombatWeaponsContext(army);
    const card = [...d.querySelectorAll(".bg-wh-card")].find((c) =>
      /Stone Troll/.test(c.textContent),
    );
    const rows = [...card.querySelectorAll("tbody")].map((t) =>
      t.textContent.replace(/\s+/g, " ").trim(),
    );
    expect(rows.some((r) => /^I\d A3 WS3 .*Hand Weapon/.test(r))).toBe(true);
    expect(rows.some((r) => /^I\d A1 Auto S3 AP-2 Troll Vomit/.test(r))).toBe(
      true,
    );
  });
});

describe("Compulsory Moves (discussion #20)", () => {
  it("a unit still fleeing continues along its path, straight ahead", () => {
    const step = getAllSubPhases().find(
      (s) => s.subPhase.id === "compulsory-moves",
    ).subPhase;
    expect(step.pinnedRule).toMatch(/straight ahead/);
    expect(step.pinnedRule).toMatch(/previous path/);
    expect(step.pinnedRule).not.toMatch(/^Fleeing units move/);
  });
});
