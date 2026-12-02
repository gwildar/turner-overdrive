import { describe, it, expect, beforeEach } from "vitest";
import { byId, find, dataOf } from "../dom.js";

describe("dom lookups", () => {
  beforeEach(() => {
    byId("app").innerHTML =
      `<div id="root"><button id="go" data-unit-id="u1">Go</button></div>`;
  });

  it("byId finds an element, and throws for one that isn't there", () => {
    expect(byId("go").textContent).toBe("Go");
    expect(() => byId("missing")).toThrow("No #missing on the page");
  });

  it("find looks inside an element, and throws when nothing matches", () => {
    expect(find(byId("root"), "#go").id).toBe("go");
    expect(() => find(byId("root"), ".nope")).toThrow("No .nope on the page");
  });

  it("dataOf reads a data attribute, and throws when it's missing", () => {
    expect(dataOf(byId("go"), "unitId")).toBe("u1");
    expect(() => dataOf(byId("go"), "spellKey")).toThrow(
      "No data-spellKey on the element",
    );
  });
});
