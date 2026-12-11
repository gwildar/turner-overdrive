import { find } from "../../dom.js";
import { WHATS_NEW, WHATS_NEW_FIXES } from "../../data/whats-new.js";
import { describe, it, expect, afterEach, vi } from "vitest";
import { renderLibraryScreen, handleUpload } from "../../screens/library.js";
import { getApp } from "../helpers.js";
import * as Nav from "../../navigate.js";
import { version } from "../../../package.json";
import {
  getActiveLibraryId,
  saveFirstTurn,
  getFirstTurn,
} from "../../state.js";
import { loadStoredArmy } from "../../army.js";
import {
  listEntries,
  addArmy,
  addFolder,
  moveArmy,
  toggleFolder,
} from "../../library.js";
import { playArmy } from "../../screens/library.js";
import cathay from "../fixtures/grand-cathay.bb.json";
import lizardmen from "../fixtures/lizardmen.owb.json";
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

  describe("saved armies", () => {
    /** Two saved armies, the first being played */
    async function twoArmies() {
      const a = await addArmy(woodElves);
      const b = await addArmy(lizardmen);
      await playArmy(a);
      return { a, b };
    }
    /** @param {string} id */
    const row = (id) => find(getApp(), `[data-army-id="${id}"]`);
    /** @param {string} id */
    const play = (id) =>
      /** @type {HTMLElement} */ (row(id).querySelector("[data-play]")).click();
    /** Let the click's async work finish */
    const settle = () => new Promise((r) => setTimeout(r, 50));

    it("lists them in order, with army and points; the one in play is marked", async () => {
      const { a, b } = await twoArmies();
      await renderLibraryScreen();
      const rows = [...getApp().querySelectorAll("[data-army-id]")];
      expect(rows.map((r) => r.getAttribute("data-army-id"))).toEqual([
        a.id,
        b.id,
      ]);
      expect(row(a.id).textContent).toContain("SBC Wild Hunt");
      expect(row(a.id).textContent).toContain("Wood Elf Realms");
      expect(row(a.id).textContent).toContain("2400");
      expect(row(a.id).textContent).toContain("in play");
      expect(row(b.id).textContent).not.toContain("in play");
    });

    it("tapping the army in play opens it, without a warning", async () => {
      const { a } = await twoArmies();
      saveFirstTurn("you");
      const ask = vi.spyOn(window, "confirm");
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      play(a.id);
      await settle();
      expect(ask).not.toHaveBeenCalled();
      expect(Nav.navigate).toHaveBeenCalledWith("/army");
    });

    it("with a game in progress, tapping another army warns; OK plays it", async () => {
      const { b } = await twoArmies();
      saveFirstTurn("you");
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      play(b.id);
      await settle();
      expect(ask).toHaveBeenCalledWith(
        "This ends your current game with SBC Wild Hunt.",
      );
      expect(getActiveLibraryId()).toBe(b.id);
      expect(getFirstTurn()).toBeNull();
      expect(Nav.navigate).toHaveBeenCalledWith("/army");
    });

    it("cancelling the warning changes nothing", async () => {
      const { a, b } = await twoArmies();
      saveFirstTurn("you");
      vi.spyOn(window, "confirm").mockReturnValue(false);
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      play(b.id);
      await settle();
      expect(getActiveLibraryId()).toBe(a.id);
      expect(getFirstTurn()).toBe("you");
      expect(loadStoredArmy()?.name).toBe("SBC Wild Hunt");
      expect(Nav.navigate).not.toHaveBeenCalled();
    });

    it("with no game in progress, tapping another army plays it at once", async () => {
      const { b } = await twoArmies();
      const ask = vi.spyOn(window, "confirm");
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      play(b.id);
      await settle();
      expect(ask).not.toHaveBeenCalled();
      expect(getActiveLibraryId()).toBe(b.id);
    });

    it("a game in progress shows with its army, and Resume opens it", async () => {
      await twoArmies();
      await renderLibraryScreen();
      expect(getApp().querySelector("#game-in-progress")).toBeNull();
      saveFirstTurn("you");
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      const card = find(getApp(), "#game-in-progress");
      expect(card.textContent).toContain("SBC Wild Hunt");
      find(getApp(), "#resume-btn").click();
      expect(Nav.navigate).toHaveBeenCalledWith("/army");
    });

    it("a saved Battle Builder list plays like an upload", async () => {
      const c = await addArmy(cathay);
      await playArmy(c);
      expect(loadStoredArmy()?.faction).toMatch(/Cathay/);
      expect(getActiveLibraryId()).toBe(c.id);
    });

    it("a closed folder hides its armies; opening it shows them", async () => {
      const { a } = await twoArmies();
      const f = await addFolder("Club night");
      await moveArmy(a.id, f.id);
      await toggleFolder(f.id);
      await renderLibraryScreen();
      expect(getApp().querySelector(`[data-army-id="${a.id}"]`)).toBeNull();
      find(getApp(), `[data-folder-id="${f.id}"] [data-toggle-folder]`).click();
      await settle();
      expect(getApp().querySelector(`[data-army-id="${a.id}"]`)).toBeTruthy();
    });

    it("names are shown as text, not HTML", async () => {
      await addArmy({ ...woodElves, id: "x", name: "<b>Bold</b>" });
      await renderLibraryScreen();
      expect(getApp().querySelector("main b")).toBeNull();
      expect(getApp().textContent).toContain("<b>Bold</b>");
    });

    it("the upload box is tucked behind Add army", async () => {
      await twoArmies();
      await renderLibraryScreen();
      const section = find(getApp(), "#upload-section");
      expect(section.classList.contains("hidden")).toBe(true);
      find(getApp(), "#add-army-btn").click();
      expect(section.classList.contains("hidden")).toBe(false);
    });
  });
});
