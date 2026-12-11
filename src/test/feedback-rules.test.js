import { describe, it, expect } from "vitest";
import { checkFeedback } from "../feedback-rules.js";

const ok = "The Green Knight's rule shows twice.";

describe("feedback text rules", () => {
  it("accepts plain text", () =>
    expect(checkFeedback({ message: ok })).toBeNull());

  it("refuses under 10 characters, after trimming", () =>
    expect(checkFeedback({ message: "  too short  " })).toBe(
      "Please write at least 10 characters.",
    ));

  it("refuses over 2000", () =>
    expect(checkFeedback({ message: "a".repeat(2001) })).toBe(
      "Please keep it under 2000 characters.",
    ));

  it.each([
    "see http://x.io please",
    "https://x.io is cool",
    "go to www.example.com now",
  ])("refuses a link: %s", (message) =>
    expect(checkFeedback({ message })).toBe(
      "Links aren't allowed: please remove them.",
    ),
  );

  it("refuses HTML", () =>
    expect(checkFeedback({ message: "hello <b>there</b> friend" })).toBe(
      "Text only, please: no HTML.",
    ));

  it("stat talk with < and > isn't HTML", () =>
    expect(
      checkFeedback({ message: "if S<T and T>S it should wound on 5s" }),
    ).toBeNull());

  it("a < that isn't a tag is fine", () =>
    expect(
      checkFeedback({ message: "Strength < 4 units are wrong" }),
    ).toBeNull());

  it("refuses a bad email, accepts a good one or none", () => {
    expect(checkFeedback({ message: ok, email: "nope" })).toBe(
      "That email doesn't look right.",
    );
    expect(checkFeedback({ message: ok, email: "a@b.co" })).toBeNull();
    expect(checkFeedback({ message: ok, email: "" })).toBeNull();
    expect(
      checkFeedback({ message: ok, email: `${"a".repeat(250)}@b.co` }),
    ).toBe("That email doesn't look right.");
  });

  it("refuses non-text input", () =>
    expect(checkFeedback({ message: /** @type {any} */ (42) })).toBe(
      "Please write at least 10 characters.",
    ));
});
