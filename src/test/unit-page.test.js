/**
 * A unit's page as the rules snapshot keeps it. Made-up data.
 */
import { describe, it, expect } from "vitest";
import { idsIn } from "../../scripts/crawl/site-index.mjs";
import { trimUnitPage } from "../../scripts/crawl/unit-page.mjs";

const entry = (/** @type {string} */ id, /** @type {any} */ fields) => ({
  sys: { type: "Entry", id },
  fields,
});
const page = {
  pageProps: {
    entry: entry("unit1", {
      name: "Pikemen",
      baseSize: "25 x 25 mm",
      unitSize: "10+",
      specialRules: entry("rule1", { name: "Close Order", body: "text" }),
      troopType: [
        entry("tt1", { name: "Infantry", slug: "infantry", body: "long" }),
      ],
    }),
    crossReference: [{ any: "thing" }],
  },
};

describe("trimUnitPage", () => {
  const trimmed = trimUnitPage(page);
  const { fields } = trimmed.pageProps.entry;

  it("keeps the unit's own fields, its base size with them", () => {
    expect(fields).toMatchObject({
      name: "Pikemen",
      baseSize: "25 x 25 mm",
      unitSize: "10+",
      specialRules: page.pageProps.entry.fields.specialRules,
    });
  });

  it("keeps its troop type as a named link, without its text", () => {
    expect(fields.troopType[0].fields).toEqual({
      name: "Infantry",
      slug: "infantry",
    });
    expect(JSON.stringify(trimmed)).not.toContain("long");
  });

  it("the crawl still sees that it lacks the troop type's own page", () => {
    expect(idsIn(trimmed)).toEqual(new Set(["unit1", "rule1"]));
  });
});
