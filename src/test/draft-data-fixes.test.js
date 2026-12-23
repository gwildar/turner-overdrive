/** Draft rules as their drafts have them (checked against the documents) */
import { describe, it, expect } from "vitest";
import { importArmy } from "../army.js";
import { saveSupplementVersion } from "../state/device.js";
import { findRule } from "../data/special-rules.js";

const text = (/** @type {string} */ name, /** @type {string} */ version) =>
  findRule(name, version)?.description;

describe("draft rules", () => {
  it("Chaos Dwarfs: a Skullcracker gives the Iron Daemon Armour Bane (1)", () => {
    localStorage.clear();
    saveSupplementVersion("cd-renegade", "v1.5.2.2");
    const rulesWith = (/** @type {string[]} */ rules) =>
      importArmy({
        format: "list",
        name: "test",
        army: "chaos-dwarfs",
        composition: "cd-renegade",
        points: 100,
        units: [
          {
            id: "iron-daemon.1",
            name: "Iron Daemon",
            category: "rare",
            strength: 1,
            points: 100,
            equipment: [],
            armour: [],
            options: rules,
            rules: [],
            items: [],
            mount: null,
            command: [],
            lores: [],
            activeLore: null,
            wizardLevel: null,
            detachments: [],
          },
        ],
      }).units[0].specialRules.map((r) => r.displayName);
    expect(rulesWith([])).not.toContain("Armour Bane (1)");
    expect(rulesWith(["Skullcracker"])).toContain("Armour Bane (1)");
  });

  it("Daemons: Scintillating Sorcery's Power Level comes from the command group", () => {
    const rule = text("Scintillating Sorcery", "doc-renegade v1.5.2.1");
    expect(rule).toMatch(/Power Level 0.*1.*2/);
    expect(rule).not.toContain("Rank Bonus");
  });

  it("Daemons: Daemonic no longer gives Immune to Psychology", () => {
    const rule = text("Daemonic", "doc-renegade v1.5.2.1");
    expect(rule).not.toContain("Immune to Psychology");
  });

  it('Skaven: Eshin Infiltration keeps 6" from the enemy', () => {
    const rule = text("Eshin Infiltration", "sk-renegade v1.5.2.2");
    expect(rule).toContain('not within 6"');
  });
});
