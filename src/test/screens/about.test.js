import { find } from "../../dom.js";
import { describe, it, expect } from "vitest";
import { renderAboutScreen } from "../../screens/about.js";
import { getApp } from "../helpers.js";
import { version } from "../../../package.json";

describe("About Screen", () => {
  it("shows About heading", () => {
    renderAboutScreen();
    expect(getApp().textContent).toContain("About");
  });

  it("shows disclaimer", () => {
    renderAboutScreen();
    expect(getApp().textContent).toContain("completely unofficial");
    expect(getApp().textContent).toContain("Games Workshop");
  });

  it("shows acknowledgements", () => {
    renderAboutScreen();
    expect(getApp().textContent).toContain("Old World Builder");
    expect(getApp().textContent).toContain(
      "Warhammer: The Old World Online Rules Index",
    );
  });

  it("shows the app version", () => {
    renderAboutScreen();
    expect(find(getApp(), "#app-version").textContent).toBe(
      `Version ${version}`,
    );
  });

  it("shows back button", () => {
    renderAboutScreen();
    expect(getApp().querySelector("#back-btn")).toBeTruthy();
  });
});
