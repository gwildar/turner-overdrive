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
  saveArmySource,
} from "../../state.js";
import { loadStoredArmy } from "../../army.js";
import {
  listEntries,
  addArmy,
  addFolder,
  moveArmy,
  toggleFolder,
  getEntry,
  deleteEntry,
} from "../../library.js";
import { playArmy } from "../../screens/library.js";
import { renderSetupScreen } from "../../screens/setup.js";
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

    it("links to send feedback, without the testers call-out", async () => {
      await renderLibraryScreen();
      const app = getApp();
      expect(app.textContent).not.toContain("Help improve coverage");
      const link = app.querySelector('a[href="/feedback"]');
      expect(link?.textContent).toContain("Send feedback");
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
      // the folder opens once IndexedDB has saved it: wait for that, not a
      // fixed time (a busy machine takes longer)
      await vi.waitFor(() =>
        expect(getApp().querySelector(`[data-army-id="${a.id}"]`)).toBeTruthy(),
      );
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

  describe("menus", () => {
    const settle = () => new Promise((r) => setTimeout(r, 50));
    /**
     * Click a menu item in a row
     * @param {string} rowSel
     * @param {string} itemSel
     */
    const menu = async (rowSel, itemSel) => {
      find(getApp(), `${rowSel} [data-menu] ${itemSel}`).click();
      await settle();
    };
    /** @param {string} id */
    const armySel = (id) => `[data-army-id="${id}"]`;
    /** @param {string} id */
    const folderSel = (id) => `[data-folder-id="${id}"]`;

    it("+ Folder asks for a name and adds the folder", async () => {
      await addArmy(woodElves);
      vi.spyOn(window, "prompt").mockReturnValue("Club night");
      await renderLibraryScreen();
      find(getApp(), "#add-folder-btn").click();
      await settle();
      expect(getApp().textContent).toContain("Club night");
      expect((await listEntries()).some((e) => e.type === "folder")).toBe(true);
    });

    it("Move to folder puts an army in a folder, and No folder takes it out", async () => {
      const a = await addArmy(woodElves);
      const f = await addFolder("Club night");
      await renderLibraryScreen();
      await menu(armySel(a.id), `[data-move-to="${f.id}"]`);
      expect(/** @type {any} */ (await getEntry(a.id))?.folderId === f.id).toBe(
        true,
      );
      await menu(armySel(a.id), `[data-move-to=""]`);
      expect(/** @type {any} */ (await getEntry(a.id))?.folderId).toBeNull();
    });

    it("Rename an army: asks, prefilled, and shows the new name", async () => {
      const a = await addArmy(woodElves);
      const ask = vi.spyOn(window, "prompt").mockReturnValue("Hunt");
      await renderLibraryScreen();
      await menu(armySel(a.id), "[data-rename]");
      expect(ask).toHaveBeenCalledWith("Rename", "SBC Wild Hunt");
      expect(find(getApp(), armySel(a.id)).textContent).toContain("Hunt");
    });

    it("Rename a folder", async () => {
      const f = await addFolder("Club night");
      vi.spyOn(window, "prompt").mockReturnValue("Events");
      await renderLibraryScreen();
      await menu(folderSel(f.id), "[data-rename]");
      expect((await getEntry(f.id))?.name).toBe("Events");
    });

    it.each([null, "  "])(
      "a rename cancelled or blank (%j) changes nothing",
      async (answer) => {
        const a = await addArmy(woodElves);
        vi.spyOn(window, "prompt").mockReturnValue(answer);
        await renderLibraryScreen();
        await menu(armySel(a.id), "[data-rename]");
        expect(
          /** @type {any} */ (await getEntry(a.id))?.customName,
        ).toBeNull();
      },
    );

    it("Delete an army that isn't in play: asks, then removes it", async () => {
      const a = await addArmy(woodElves);
      const b = await addArmy(lizardmen);
      await playArmy(b);
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      await renderLibraryScreen();
      await menu(armySel(a.id), "[data-delete]");
      expect(ask).toHaveBeenCalledWith("Delete SBC Wild Hunt?");
      expect(await getEntry(a.id)).toBeNull();
    });

    it("Delete the army in play mid-game: the game warning, then the army and game are cleared", async () => {
      const a = await addArmy(woodElves);
      await playArmy(a);
      saveFirstTurn("you");
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      await menu(armySel(a.id), "[data-delete]");
      expect(ask).toHaveBeenCalledOnce();
      expect(ask).toHaveBeenCalledWith(
        "Delete SBC Wild Hunt? This ends your current game.",
      );
      expect(await getEntry(a.id)).toBeNull();
      expect(loadStoredArmy()).toBeNull();
      expect(getFirstTurn()).toBeNull();
      expect(getActiveLibraryId()).toBeNull();
      renderSetupScreen();
      expect(Nav.navigate).toHaveBeenCalledWith("/");
    });

    it("cancelling a delete keeps the army", async () => {
      const a = await addArmy(woodElves);
      vi.spyOn(window, "confirm").mockReturnValue(false);
      await renderLibraryScreen();
      await menu(armySel(a.id), "[data-delete]");
      expect(await getEntry(a.id)).toBeTruthy();
    });

    it("Delete a folder and its armies", async () => {
      const a = await addArmy(woodElves);
      const f = await addFolder("Club night");
      await moveArmy(a.id, f.id);
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      await renderLibraryScreen();
      await menu(folderSel(f.id), "[data-delete]");
      expect(ask).toHaveBeenNthCalledWith(1, "Delete Club night?");
      expect(ask).toHaveBeenNthCalledWith(
        2,
        "Also delete its 1 army? Cancel keeps them.",
      );
      expect(await listEntries()).toEqual([]);
    });

    it("Delete a folder, keeping its armies at the top level", async () => {
      const a = await addArmy(woodElves);
      const f = await addFolder("Club night");
      await moveArmy(a.id, f.id);
      vi.spyOn(window, "confirm")
        .mockReturnValueOnce(true)
        .mockReturnValueOnce(false);
      await renderLibraryScreen();
      await menu(folderSel(f.id), "[data-delete]");
      expect(await getEntry(f.id)).toBeNull();
      expect(/** @type {any} */ (await getEntry(a.id))?.folderId).toBeNull();
    });

    it("deleting a folder with the army in play mid-game warns about the game first", async () => {
      const a = await addArmy(woodElves);
      await playArmy(a);
      saveFirstTurn("you");
      const f = await addFolder("Club night");
      await moveArmy(a.id, f.id);
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      await renderLibraryScreen();
      await menu(folderSel(f.id), "[data-delete]");
      expect(ask).toHaveBeenNthCalledWith(
        3,
        "This ends your current game with SBC Wild Hunt.",
      );
      expect(getFirstTurn()).toBeNull();
      expect(loadStoredArmy()).toBeNull();
    });

    it("deleting the last army leaves the upload box", async () => {
      const a = await addArmy(woodElves);
      vi.spyOn(window, "confirm").mockReturnValue(true);
      await renderLibraryScreen();
      await menu(armySel(a.id), "[data-delete]");
      const section = find(getApp(), "#upload-section");
      expect(section.classList.contains("hidden")).toBe(false);
      expect(getApp().querySelector("#add-army-btn")).toBeNull();
    });
  });

  describe("uploading a list you already have", () => {
    const ASK = "You already have SBC Wild Hunt. Replace it with this list?";

    it("Replace: one army, same place, folder and name", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      const [first] = await listEntries();
      const f = await addFolder("Club night");
      await moveArmy(first.id, f.id);
      const { renameEntry } = await import("../../library.js");
      await renameEntry(first.id, "Hunt");
      const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
      await handleUpload({ ...woodElves, points: 2000 });
      expect(ask).toHaveBeenCalledWith(ASK.replace("SBC Wild Hunt", "Hunt"));
      const armies = (await listEntries()).filter((e) => e.type === "army");
      expect(armies).toHaveLength(1);
      expect(armies[0]).toMatchObject({
        id: first.id,
        folderId: f.id,
        customName: "Hunt",
        points: 2000,
      });
    });

    it("Keep both: two armies", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      const ask = vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true);
      await handleUpload(woodElves);
      expect(ask).toHaveBeenNthCalledWith(2, "Keep both, as two armies?");
      expect(await listEntries()).toHaveLength(2);
    });

    it("Cancel twice backs out: nothing added, nothing played", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      const first = getActiveLibraryId();
      vi.spyOn(Nav, "navigate").mockClear();
      vi.spyOn(window, "confirm").mockReturnValue(false);
      await handleUpload({ ...woodElves, points: 2000 });
      const armies = /** @type {any[]} */ (await listEntries());
      expect(armies).toHaveLength(1);
      expect(armies[0].points).toBe(2400);
      expect(getActiveLibraryId()).toBe(first);
      expect(Nav.navigate).not.toHaveBeenCalled();
    });

    it("replacing the army in play mid-game warns; cancelling leaves everything", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      saveFirstTurn("you");
      const ask = vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(true)
        .mockReturnValueOnce(false);
      await handleUpload({ ...woodElves, points: 2000 });
      expect(ask).toHaveBeenNthCalledWith(
        2,
        "This ends your current game with SBC Wild Hunt.",
      );
      const armies = /** @type {any[]} */ (await listEntries());
      expect(armies).toHaveLength(1);
      expect(armies[0].points).toBe(2400);
      expect(getFirstTurn()).toBe("you");
    });
  });

  describe("when something fails", () => {
    const settle = () => new Promise((r) => setTimeout(r, 50));

    it("a saved army that can't be loaded says so on the screen; nothing changes", async () => {
      const a = await addArmy(woodElves);
      await playArmy(a);
      const bad = await addArmy({ hello: "world" });
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      find(getApp(), `[data-army-id="${bad.id}"] [data-play]`).click();
      await settle();
      expect(find(getApp(), "#library-error").textContent).toContain(
        "couldn't be loaded",
      );
      expect(getActiveLibraryId()).toBe(a.id);
      expect(Nav.navigate).not.toHaveBeenCalled();
    });

    it("offline, a saved army that can't be loaded says to try with a connection", async () => {
      const bad = await addArmy({ hello: "world" });
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      await renderLibraryScreen();
      find(getApp(), `[data-army-id="${bad.id}"] [data-play]`).click();
      await settle();
      expect(find(getApp(), "#library-error").textContent).toContain(
        "Try again with a connection",
      );
    });

    it("a menu action that fails says so on the screen", async () => {
      const a = await addArmy(woodElves);
      vi.spyOn(window, "prompt").mockReturnValue("Hunt");
      await renderLibraryScreen();
      await deleteEntry(a.id); // gone behind the screen's back
      find(
        getApp(),
        `[data-army-id="${a.id}"] [data-menu] [data-rename]`,
      ).click();
      await settle();
      expect(getApp().querySelector("#library-error")).toBeTruthy();
    });

    it("without the browser database, the upload box still shows and uploads still play", async () => {
      vi.spyOn(indexedDB, "open").mockImplementation(() => {
        throw new Error("IndexedDB unavailable");
      });
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await renderLibraryScreen();
      expect(getApp().querySelector("#drop-zone")).toBeTruthy();
      expect(find(getApp(), "#library-error").textContent).toContain(
        "can't be saved",
      );
      await handleUpload(woodElves);
      expect(loadStoredArmy()?.name).toBe("SBC Wild Hunt");
      expect(getActiveLibraryId()).toBeNull();
      expect(Nav.navigate).toHaveBeenCalledWith("/army");
    });

    it("a saved army with an odd name doesn't break the screen", async () => {
      await addArmy({ ...woodElves, name: 123 });
      await renderLibraryScreen();
      expect(getApp().textContent).toContain("Unnamed army");
    });
  });

  describe("polish", () => {
    const settle = () => new Promise((r) => setTimeout(r, 50));

    it("a double tap on a menu item asks once", async () => {
      const a = await addArmy(woodElves);
      const ask = vi.spyOn(window, "prompt").mockReturnValue("Hunt");
      await renderLibraryScreen();
      const item = find(
        getApp(),
        `[data-army-id="${a.id}"] [data-menu] [data-rename]`,
      );
      item.click();
      item.click();
      await settle();
      expect(ask).toHaveBeenCalledOnce();
    });

    it("the same file dropped twice quickly is saved once", async () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await Promise.all([handleUpload(woodElves), handleUpload(woodElves)]);
      expect(await listEntries()).toHaveLength(1);
    });

    it("a library render that finishes after you've left / doesn't paint over the new screen", async () => {
      await addArmy(woodElves);
      const rendering = renderLibraryScreen();
      history.pushState(null, "", "/army");
      getApp().innerHTML = "<p>army screen</p>";
      await rendering;
      history.pushState(null, "", "/");
      expect(getApp().textContent).toBe("army screen");
    });

    it("+ Add army scrolls the upload box into view", async () => {
      await addArmy(woodElves);
      const scroll = vi.fn();
      Element.prototype.scrollIntoView = scroll;
      await renderLibraryScreen();
      find(getApp(), "#add-army-btn").click();
      expect(scroll).toHaveBeenCalled();
      expect(/** @type {any} */ (scroll.mock.contexts[0]).id).toBe(
        "upload-section",
      );
      // @ts-ignore - jsdom has none
      delete Element.prototype.scrollIntoView;
    });

    it("saving an army asks the browser to keep the library", async () => {
      const persist = vi.fn(async () => true);
      Object.defineProperty(navigator, "storage", {
        value: { persist },
        configurable: true,
      });
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      await handleUpload(woodElves);
      expect(persist).toHaveBeenCalled();
      // @ts-ignore - jsdom has none
      delete navigator.storage;
    });

    it("an army in play that no longer loads isn't shown in play", async () => {
      const a = await addArmy(woodElves);
      await playArmy(a);
      saveFirstTurn("you");
      saveArmySource({ hello: "world" });
      await renderLibraryScreen();
      expect(getApp().querySelector("#game-in-progress")).toBeNull();
      expect(getApp().textContent).not.toContain("in play");
      expect(getApp().textContent).toContain("couldn't be loaded");
    });
  });
});
