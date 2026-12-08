import { describe, it, expect } from "vitest";
import { flattenDifferences } from "../../scripts/rules-gate/flatten.mjs";
import { newDifferences } from "../../scripts/rules-gate/new-differences.mjs";
import {
  findCopies,
  normalise,
  stringsOf,
} from "../../scripts/rules-gate/check-verbatim.mjs";

// A comparison.json as compare-tow-data.mjs writes it, cut down to one of each
const result = {
  units: {
    units: [{ key: "k", changes: [{ kind: "stat", what: "M 4→5" }] }],
    missing: [{ slug: "s", name: "N" }],
    troopMap: { x: {} },
  },
  spells: { diffs: ["a"], missing: ["b"] },
  weapons: { diffs: ["c"], missing: ["d"] },
  items: { diffs: ["e"] },
  rules: {
    unknown: [{ rule: "R", count: 1, units: [] }],
    edited: [{ name: "x" }],
    created: [{ name: "y" }],
  },
};

describe("flattenDifferences", () => {
  it("flattens every app-dependent difference to a stable key", () => {
    expect(flattenDifferences(result).sort()).toEqual([
      "item:e",
      "rule-unknown:R",
      "spell-missing:b",
      "spell:a",
      "unit-missing:s",
      "unit:k:stat:M 4→5",
      "weapon-missing:d",
      "weapon:c",
    ]);
  });

  it("ignores rules edited/created on the site and the troop map", () => {
    expect(
      flattenDifferences(result).some(
        (k) => k.includes("x") || k.includes("y"),
      ),
    ).toBe(false);
  });
});

describe("newDifferences", () => {
  it("only differences the head adds count", () => {
    const base = { ...result, items: { diffs: ["e"] } };
    const head = { ...result, items: { diffs: ["e", "f"] } };
    expect(newDifferences(base, head)).toEqual(["item:f"]);
  });

  it("fixing a difference is not a new one", () => {
    const head = { ...result, items: { diffs: [] } };
    expect(newDifferences(result, head)).toEqual([]);
  });
});

describe("findCopies", () => {
  // Made-up rules-like text: tests never hold snapshot text
  const snap = [
    "Models with this special rule may reroll any failed To Hit roll when charging into combat this turn",
  ];
  const copied =
    "models with this special rule may reroll any failed to hit roll when charging";

  it("an added line that copies 12+ snapshot words is caught", () => {
    const added = [
      { file: "src/data/rules.js", line: 9, text: `text: "${copied}",` },
    ];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
    ).toEqual([{ file: "src/data/rules.js", line: 9 }]);
  });

  it("a passage copied into two places is caught at both", () => {
    const added = [
      { file: "src/data/a.js", line: 3, text: copied },
      { file: "src/data/b.js", line: 7, text: copied },
    ];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
    ).toEqual([
      { file: "src/data/a.js", line: 3 },
      { file: "src/data/b.js", line: 7 },
    ]);
  });

  it("11 words is not a copy", () => {
    const added = [
      {
        file: "f",
        line: 1,
        text: "models with this special rule may reroll any failed to hit",
      },
    ];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
    ).toEqual([]);
  });

  it("a passage already in main's copy of the file is not a new copy", () => {
    const added = [{ file: "f", line: 1, text: copied }];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => copied }),
    ).toEqual([]);
  });

  it("one hit per added line, however many windows match", () => {
    const added = [{ file: "f", line: 2, text: snap[0] }];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
    ).toEqual([{ file: "f", line: 2 }]);
  });

  it("a copy split over consecutive added lines is caught at its first line", () => {
    const added = [
      { file: "f", line: 4, text: "models with this special rule may" },
      { file: "f", line: 5, text: "reroll any failed to hit roll when" },
    ];
    expect(
      findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
    ).toEqual([{ file: "f", line: 4 }]);
  });

  it("punctuation and case don't hide a copy", () => {
    expect(normalise("Models, with THIS (special) rule")).toEqual([
      "models",
      "with",
      "this",
      "special",
      "rule",
    ]);
  });
});

describe("stringsOf", () => {
  it("joins a rich-text node's pieces, so text split by bold or italic marks is whole", () => {
    const node = {
      nodeType: "paragraph",
      content: [
        { nodeType: "text", value: "Models with this special rule may " },
        { nodeType: "text", value: "reroll", marks: [{ type: "bold" }] },
        { nodeType: "text", value: " any failed To Hit roll when charging" },
      ],
    };
    expect([...stringsOf(node)]).toContain(
      "Models with this special rule may reroll any failed To Hit roll when charging",
    );
  });

  it("still yields long plain strings", () => {
    const s = "one two three four five six seven eight nine ten eleven twelve";
    expect([...stringsOf({ a: [s] })]).toContain(s);
  });
});
