/**
 * The rules site's own index (an id → page map in one of its scripts), and
 * the pages the snapshot lacks from it. Made-up ids and paths.
 */
import { describe, it, expect } from "vitest";
import {
  findIndex,
  idsIn,
  indexShrank,
  missingEntries,
  rawFileFor,
  MIN_INDEX_ENTRIES,
} from "../../scripts/crawl/site-index.mjs";

/** A script with n id → path pairs */
const script = (/** @type {number} */ n) =>
  `e.s({${Array.from({ length: n }, (_, i) => `"AAAAAAAAAAAAAAA${i}":"/unit/u${i}"`).join(",")}})`;

describe("findIndex", () => {
  it("takes the script with the most pairs", () => {
    const small = `{"BBBBBBBBBBBBBBB1":"/faq","BBBBBBBBBBBBBBB2":"/errata"}`;
    const index = findIndex([small, script(1200)]);
    expect(index?.size).toBe(1200);
    expect(index?.get("AAAAAAAAAAAAAAA0")).toBe("/unit/u0");
  });

  it("none with enough pairs: no index", () => {
    expect(MIN_INDEX_ENTRIES).toBe(1000);
    expect(findIndex([script(999)])).toBeNull();
  });
});

describe("idsIn", () => {
  it("every entry, nested ones too", () => {
    expect(
      idsIn({
        sys: { id: "a", type: "Entry" },
        fields: { units: [{ sys: { id: "b", type: "Entry" } }] },
      }),
    ).toEqual(new Set(["a", "b"]));
  });

  it("not an entry a page only links to, nor its content type", () => {
    expect(
      idsIn({
        sys: {
          id: "a",
          type: "Entry",
          contentType: {
            sys: { type: "Link", linkType: "ContentType", id: "rule" },
          },
        },
        fields: {
          related: [{ sys: { type: "Link", linkType: "Entry", id: "c" } }],
        },
      }),
    ).toEqual(new Set(["a"]));
  });
});

describe("missingEntries", () => {
  it("those whose id the snapshot hasn't, by path", () => {
    const index = new Map([
      ["x", "/army/b"],
      ["y", "/unit/a"],
      ["z", "/faq"],
    ]);
    expect(missingEntries(index, new Set(["y"]))).toEqual([
      { id: "x", path: "/army/b" },
      { id: "z", path: "/faq" },
    ]);
  });
});

describe("rawFileFor", () => {
  const named = (/** @type {string} */ s) => `${s}.json`;
  it("a section's entry in its folder; a page of its own beside them", () => {
    expect(rawFileFor("/army/full-tilt", named)).toBe("army/full-tilt.json");
    expect(rawFileFor("/faq", named)).toBe("faq.json");
  });

  it("the file name the crawl gives a slug (a long one shortened)", () => {
    expect(rawFileFor("/unit/a-long-slug", () => "short.json")).toBe(
      "unit/short.json",
    );
  });
});

describe("indexShrank", () => {
  it("more than a tenth fewer entries than last time: part of it may be elsewhere", () => {
    expect(indexShrank(3100, 3503)).toBe(true);
    expect(indexShrank(3200, 3503)).toBe(false);
    expect(indexShrank(3600, 3503)).toBe(false);
  });

  it("no count from last time: nothing to compare", () => {
    expect(indexShrank(1500, undefined)).toBe(false);
  });
});
