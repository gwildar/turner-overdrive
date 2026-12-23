/** Draft rules as their drafts have them (checked against the documents) */
import { describe, it, expect } from "vitest";
import { findRule } from "../data/special-rules.js";

const text = (/** @type {string} */ name, /** @type {string} */ version) =>
  findRule(name, version)?.description;

describe("draft rules", () => {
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
