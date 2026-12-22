/**
 * The Lizardmen draft v1.5.2.2: what it changes from the v1.5 and legacy
 * profiles, checked against the draft's unit entries.
 */
import { describe, it, expect } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";

const draft = getRuleset("lm-renegade", "v1.5.2.2");
/** @param {string} id */
const unit = (id) => resolveStats(id, undefined, draft);
/** @param {string} id */
const rulesOf = (id) => unit(id)[0]?.rules;

describe("Lizardmen draft v1.5.2.2", () => {
  it("Saurus heroes: Predatory Fighter and Armoured Hide, no Furious Charge", () => {
    expect(rulesOf("saurus-oldblood")).toEqual(
      expect.arrayContaining(["Predatory Fighter", "Armoured Hide (2)"]),
    );
    expect(rulesOf("saurus-scar-veteran")).toEqual(
      expect.arrayContaining(["Predatory Fighter", "Armoured Hide (1)"]),
    );
    expect(rulesOf("saurus-oldblood")).not.toContain("Furious Charge");
    expect(rulesOf("saurus-scar-veteran")).not.toContain("Furious Charge");
  });

  it("Skink heroes: Armoured Hide (1)", () => {
    expect(rulesOf("skink-chief")).toContain("Armoured Hide (1)");
    expect(rulesOf("skink-priest")).toContain("Armoured Hide (1)");
  });

  it("Cold One Riders: Armoured Hide (3), Counter Charge, Predatory Fighter", () => {
    const rules = rulesOf("cold-one-riders");
    expect(rules).toContain("Armoured Hide (3)");
    expect(rules).not.toContain("Armoured Hide (1)");
    expect(rules).toEqual(
      expect.arrayContaining([
        "Counter Charge",
        "Predatory Fighter (Rider and Pack Leader only)",
      ]),
    );
  });

  it("a character's Cold One: Counter Charge", () => {
    expect(rulesOf("cold-one-lizardmen")).toContain("Counter Charge");
  });

  it("Razordons: BS 3", () => {
    const razordon = unit("razordon-pack").find((p) => p.Name === "Razordon");
    expect(razordon?.BS).toBe("3");
  });
});
