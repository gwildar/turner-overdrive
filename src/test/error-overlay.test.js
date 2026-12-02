import { defined } from "./typed.js";
import { find } from "../dom.js";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { showErrorOverlay, isAppError } from "../error-overlay.js";
import * as state from "../state.js";

function getOverlay() {
  return document.getElementById("error-overlay");
}

describe("showErrorOverlay", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    vi.spyOn(state, "clearAll").mockImplementation(() => {});
  });

  it("inserts an overlay into the document", () => {
    showErrorOverlay(new Error("something went wrong"));
    expect(getOverlay()).toBeTruthy();
  });

  it("shows the error message", () => {
    showErrorOverlay(new Error("something went wrong"));
    expect(defined(getOverlay()).textContent).toContain("something went wrong");
  });

  it("has a restart button", () => {
    showErrorOverlay(new Error("any error"));
    expect(
      defined(getOverlay()).querySelector("[data-action='restart']"),
    ).toBeTruthy();
  });

  it("calls clearAll when restart is clicked", () => {
    showErrorOverlay(new Error("any error"));
    find(defined(getOverlay()), "[data-action='restart']").click();
    expect(state.clearAll).toHaveBeenCalled();
  });

  it("removes existing overlay before adding a new one", () => {
    showErrorOverlay(new Error("first"));
    showErrorOverlay(new Error("second"));
    expect(document.querySelectorAll("#error-overlay").length).toBe(1);
  });
});
const ORIGIN = "https://turner-overdrive.example";
const appError = () => {
  const e = new TypeError("x is undefined");
  e.stack = `TypeError: x is undefined\n    at render (${ORIGIN}/assets/index-abc.js:1:200)`;
  return e;
};

describe("isAppError: only the app's own errors show the overlay", () => {
  it("an error thrown in the app's scripts", () => {
    expect(
      isAppError(appError(), `${ORIGIN}/assets/index-abc.js`, ORIGIN),
    ).toBe(true);
    expect(isAppError(appError(), undefined, ORIGIN)).toBe(true); // a rejection
  });

  it('not "Script error." (no error object), as from iOS share or extensions', () => {
    expect(isAppError(null, "", ORIGIN)).toBe(false);
  });

  it("not an error from another script file", () => {
    const e = new Error("boom");
    e.stack = "Error: boom\n    at safari-extension://abc/inject.js:3:4";
    expect(isAppError(e, "safari-extension://abc/inject.js", ORIGIN)).toBe(
      false,
    );
  });

  it("not a rejection whose stack never touches the app (browser internals)", () => {
    const e = new Error("The operation was aborted.");
    e.stack = "";
    expect(isAppError(e, undefined, ORIGIN)).toBe(false);
    expect(isAppError("NotAllowedError", undefined, ORIGIN)).toBe(false);
  });
});
