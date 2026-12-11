import { describe, it, expect } from "vitest";
import woodElves from "./fixtures/wood-elves.owb.json";
import cathay from "./fixtures/grand-cathay.bb.json";
import {
  armyMeta,
  listEntries,
  getEntry,
  findBySourceId,
  addArmy,
  replaceArmy,
  deleteEntry,
  renameEntry,
  moveArmy,
  addFolder,
  deleteFolder,
  toggleFolder,
  displayName,
} from "../library.js";

/** @param {string} id */
const armyAt = async (id) =>
  /** @type {import("../library.js").ArmyEntry | null} */ (await getEntry(id));
/** @param {string} id */
const folderAt = async (id) =>
  /** @type {import("../library.js").FolderEntry | null} */ (
    await getEntry(id)
  );

describe("armyMeta", () => {
  it("reads an Old World Builder list", () => {
    expect(armyMeta(woodElves)).toEqual({
      name: "SBC Wild Hunt",
      faction: "Wood Elf Realms",
      points: 2400,
      format: "owb",
      sourceId: "rkxvulwid",
    });
  });

  it("reads a Battle Builder list", () => {
    expect(armyMeta(cathay)).toEqual({
      name: "I Don't Like Cathay (But Cathay Like Me)",
      faction: "Grand Cathay",
      points: 2000,
      format: "bb",
      sourceId: "36dff65f-86d4-4c9b-a42e-95e44ad0f7f2",
    });
  });
});

describe("an odd file's name", () => {
  it("a name that isn't text is Unnamed army", () => {
    expect(armyMeta({ ...woodElves, name: 123 }).name).toBe("Unnamed army");
  });
});

describe("the library", () => {
  it("lists armies in the order they were added", async () => {
    const a = await addArmy(woodElves);
    const b = await addArmy(cathay);
    const all = await listEntries();
    expect(all.map((e) => e.id)).toEqual([a.id, b.id]);
    expect(a).toMatchObject({
      type: "army",
      name: "SBC Wild Hunt",
      customName: null,
      folderId: null,
      format: "owb",
    });
    expect((await armyAt(a.id))?.file).toEqual(woodElves);
  });

  it("finds an army by its file's id", async () => {
    const a = await addArmy(woodElves);
    await addArmy(cathay);
    expect((await findBySourceId("rkxvulwid"))?.id).toBe(a.id);
    expect(await findBySourceId("nope")).toBeNull();
  });

  it("replacing an army keeps its id, name, folder and place", async () => {
    await addArmy(cathay);
    const a = await addArmy(woodElves);
    const f = await addFolder("Club night");
    await moveArmy(a.id, f.id);
    await renameEntry(a.id, "Hunt");
    const before = await getEntry(a.id);
    const r = await replaceArmy(a.id, { ...woodElves, points: 2000 });
    expect(r).toMatchObject({
      id: a.id,
      customName: "Hunt",
      folderId: f.id,
      order: before?.order,
      points: 2000,
    });
    expect((await armyAt(a.id))?.file.points).toBe(2000);
    expect(await listEntries()).toHaveLength(3);
  });

  it("renaming an army keeps the file's name", async () => {
    const a = await addArmy(woodElves);
    await renameEntry(a.id, "Hunt");
    const e = await getEntry(a.id);
    expect(e?.type === "army" && displayName(e)).toBe("Hunt");
    expect(e?.name).toBe("SBC Wild Hunt");
  });

  it("folders: add, move into, toggle, rename", async () => {
    const a = await addArmy(woodElves);
    const f = await addFolder("Club night");
    expect(f).toMatchObject({ type: "folder", name: "Club night", open: true });
    await moveArmy(a.id, f.id);
    expect((await armyAt(a.id))?.folderId).toBe(f.id);
    await toggleFolder(f.id);
    expect((await folderAt(f.id))?.open).toBe(false);
    await renameEntry(f.id, "Events");
    expect((await getEntry(f.id))?.name).toBe("Events");
    await moveArmy(a.id, null);
    expect((await armyAt(a.id))?.folderId).toBeNull();
  });

  it("deleting a folder can keep its armies, at the top level", async () => {
    const a = await addArmy(woodElves);
    const f = await addFolder("Club night");
    await moveArmy(a.id, f.id);
    await deleteFolder(f.id, { deleteArmies: false });
    expect(await getEntry(f.id)).toBeNull();
    expect((await armyAt(a.id))?.folderId).toBeNull();
  });

  it("deleting a folder can delete its armies too", async () => {
    const a = await addArmy(woodElves);
    const b = await addArmy(cathay);
    const f = await addFolder("Club night");
    await moveArmy(a.id, f.id);
    await deleteFolder(f.id, { deleteArmies: true });
    expect((await listEntries()).map((e) => e.id)).toEqual([b.id]);
  });

  it("deletes an army", async () => {
    const a = await addArmy(woodElves);
    await deleteEntry(a.id);
    expect(await listEntries()).toEqual([]);
  });
});
