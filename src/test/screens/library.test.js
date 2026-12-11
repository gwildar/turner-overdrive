import { find } from "../../dom.js";
import { WHATS_NEW, WHATS_NEW_FIXES } from "../../data/whats-new.js";
import { describe, it, expect, afterEach, vi } from "vitest";
import { renderLibraryScreen, handleUpload } from "../../screens/library.js";
import { getApp } from "../helpers.js";
import * as Nav from "../../navigate.js";
import { version } from "../../../package.json";
import { getActiveLibraryId } from "../../state.js";
import { loadStoredArmy } from "../../army.js";
import { listEntries } from "../../library.js";
import woodElves from "../fixtures/wood-elves.owb.json";

afterEach(() => vi.restoreAllMocks());

describe("Army library screen", () => {
  describe("an empty library", () => {
    it("the title has no version number (it's on the About page)", async () => {
      await renderLibraryScreen();
      expect(find(getApp(), "h1").textContent.trim()).toBe("Turner Overdrive");
    });

    it("the title sits on the left of the header", async () => {
      await renderLibraryScreen();
      const h1 = find(getApp(), "h1");
      expect(h1.previousElementSibling).toBeNull();
      expect(h1.className).toContain("text-left");
    });

    it("labels What's New with the full current version", async () => {
      await renderLibraryScreen();
      expect(getApp().textContent).toContain(`What's New — v${version}`);
    });

    it("shows this release's notes from data/whats-new.js", async () => {
      await renderLibraryScreen();
      const notes = find(getApp(), "details").textContent;
      for (const { title } of WHATS_NEW) expect(notes).toContain(title);
      if (WHATS_NEW_FIXES.length) expect(notes).toContain("Fixes");
    });

    it("links to report an issue, without the testers call-out", async () => {
      await renderLibraryScreen();
      const app = getApp();
      expect(app.textContent).not.toContain("Help improve coverage");
      const link = app.querySelector('a[href$="/turner-overdrive/issues"]');
      expect(link?.textContent).toContain("Report an issue");
    });

    it("links to Old World Builder at its real address", async () => {
      await renderLibraryScreen();
      const app = getApp();
      expect(app.textContent).not.toContain("oldworldbuilder.com");
      expect(
        app.querySelector('a[href="https://old-world-builder.com"]'),
      ).toBeTruthy();
    });

    it("shows upload section", async () => {
      await renderLibraryScreen();
      const app = getApp();
      expect(app.querySelector("#drop-zone")).toBeTruthy();
      expect(app.querySelector("#file-input")).toBeTruthy();
      expect(app.querySelector("#browse-btn")).toBeTruthy();
    });

    it("shows instructions", async () => {
      await renderLibraryScreen();
      expect(getApp().textContent).toContain("Old World Builder");
      expect(getApp().textContent).toContain(".owb.json");
    });

    it("shows app title", async () => {
      await renderLibraryScreen();
      expect(getApp().textContent).toContain("Turner Overdrive");
    });
  });
  describe("uploading", () => {
    it("saves the army to the library, plays it and opens it", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      const all = await listEntries();
      expect(all).toHaveLength(1);
      expect(getActiveLibraryId()).toBe(all[0].id);
      expect(loadStoredArmy()?.name).toBe("SBC Wild Hunt");
      expect(Nav.navigate).toHaveBeenCalledWith("/army");
    });

    it("a file that isn't an army list is refused and not saved", async () => {
      await expect(handleUpload({ hello: "world" })).rejects.toThrow(
        "Unrecognised army list format",
      );
      expect(await listEntries()).toEqual([]);
    });
  });
});
