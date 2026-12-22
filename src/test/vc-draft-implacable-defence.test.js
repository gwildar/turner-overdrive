/**
 * The Vampire Counts Renegade draft (v1.5.3.1): Grave Guard and Skeleton
 * Warriors may take Implacable Defence as an upgrade
 */
import { describe, it, expect } from "vitest";
import { getRuleset, resolveStats } from "../parsers/resolve.js";

const draft = getRuleset("vc-renegade", "v1.5.3.1");

/** @param {string} id */
const optional = (id) =>
  resolveStats(id, undefined, draft)[0]?.optionalRules ?? [];

describe("Implacable Defence: the Vampire Counts draft's upgrade", () => {
  for (const id of ["grave-guard-renegade", "skeleton-warriors-renegade"])
    it(`${id} may take it`, () => {
      expect(optional(id)).toContain("Implacable Defence");
    });
});
