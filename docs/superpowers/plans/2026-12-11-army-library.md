# Army Library Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save every uploaded army on the device in a library with folders, and make the first screen that library.

**Architecture:** A small IndexedDB module (`src/library.js`) stores army files and folders. The `/` screen (`src/screens/library.js`) lists them and uploads new ones. Playing an army copies its file into the existing localStorage slot through `importArmy`, so the game screens are untouched. Today's army screen moves to `/army`.

**Tech Stack:** Plain JS (ES modules, JSDoc types checked by `tsc`), Vite, Tailwind, Vitest + jsdom, Playwright, raw IndexedDB (`fake-indexeddb` in unit tests).

**Spec:** `docs/superpowers/specs/2026-12-11-army-library-design.md`

## Global Constraints

- The library lives in IndexedDB: database `turner-overdrive`, version 1, object store `library`, keyPath `id`. Nothing else touches IndexedDB.
- Record shapes, verbatim from the spec:
  - army: `{ id: "army-<random>", type: "army", name, customName: string | null, faction, points, format: "owb" | "bb", sourceId, file, folderId: "folder-…" | null, order, addedAt, updatedAt }`
  - folder: `{ id: "folder-<random>", type: "folder", name, open: true, order }`
- The active army stays in `tow-army-source` / `tow-army-source-converted`. Game screens and their state don't change.
- New localStorage key: `tow-active-library-id`.
- `STORAGE_VERSION` goes from `"12"` to `"13"`. `clearAll()` doesn't touch IndexedDB.
- Routes: `/` is the library (with no saved armies, the upload box as today). `/army` is the active army's summary.
- Copy, verbatim: "This ends your current game with ‹name›.", "Delete ‹name›?", "You already have ‹name›. Replace it, or keep both?", "Back to armies".
- Confirmations and names use `window.confirm` / `window.prompt`, as `confirmNewGame` in `src/screens/game-header.js` does.
- Folders are one level deep and hold armies only.
- No release: no version bump in `package.json`, no `whats-new.js` changes.

## Review Focus

1. **A file that isn't an army list.** Upload shows "Unrecognised army list format" (as now) and saves nothing to the library. _Test in Task 3._
2. **Deleting the army being played with a game in progress.** It warns, then clears the army and the game. Afterwards `/army` and the game routes send you to `/`. _Test in Task 5._
3. **Cancelling a warning.** Nothing changes: the active army, the game and the library are as they were. _Tests in Tasks 4 and 6._
4. **A Battle Builder list played from the library.** It converts and plays like an upload (async conversion). _Test in Task 4._
5. **A version bump** (`STORAGE_VERSION`). It wipes the army and game in localStorage but leaves the library, and `/` still lists the saved armies. _Test in Task 2._

---

## File Structure

- Create `src/library.js`: IndexedDB data layer and `armyMeta`.
- Create `src/screens/library.js`: the `/` screen (list, folders, menus, playing an army).
- Create `src/screens/upload.js`: the upload box and file handling, moved out of `setup.js`.
- Modify `src/screens/setup.js`: becomes the `/army` summary only, and exports the shared header/What's New shell.
- Modify `src/state.js`: `tow-active-library-id`, `hasGameInProgress()`, `STORAGE_VERSION`.
- Modify `src/main.js`: routes.
- Modify `src/test/setup.js`: `fake-indexeddb`, with a fresh database per test.
- Tests: `src/test/library.test.js`, `src/test/screens/library.test.js`, `src/test/screens/setup.test.js` (updated), `e2e/library.spec.js`, `e2e/helpers.js` (updated).

---

### Task 1: Library data layer

**Files:**

- Create: `src/library.js`
- Modify: `src/test/setup.js`, `package.json` (devDependency `fake-indexeddb`, latest)
- Test: `src/test/library.test.js`

**Interfaces:**

- Produces (all async, from `src/library.js`):
  - `armyMeta(file: any): { name: string, faction: string, points: number | null, format: "owb" | "bb", sourceId: string | null }`. This one is sync. OWB: `name`, `formatSlug(army)`, `points`. Battle Builder (`isBattleBuilderList` in `src/army.js`): `name`, `formatSlug` of the last `/` segment of `factionId`, `pointsLimit`. `sourceId` is the file's `id`.
  - `listEntries(): Promise<LibraryEntry[]>`, sorted by `order`.
  - `getEntry(id: string): Promise<LibraryEntry | null>`
  - `findBySourceId(sourceId: string): Promise<ArmyEntry | null>`
  - `addArmy(file: any): Promise<ArmyEntry>`: appended (order = max + 1), `folderId: null`, `customName: null`.
  - `replaceArmy(id: string, file: any): Promise<ArmyEntry>`: new `file`, `name`, `faction`, `points`, `format`, `sourceId`, `updatedAt`. Keeps `id`, `customName`, `folderId` and `order`.
  - `deleteEntry(id: string): Promise<void>`
  - `renameEntry(id: string, name: string): Promise<void>`: sets `customName` on an army, `name` on a folder.
  - `moveArmy(id: string, folderId: string | null): Promise<void>`: the army goes last in its new place.
  - `addFolder(name: string): Promise<FolderEntry>`
  - `deleteFolder(id: string, { deleteArmies }: { deleteArmies: boolean }): Promise<void>`: when kept, the folder's armies get `folderId: null`.
  - `toggleFolder(id: string): Promise<void>`
  - `displayName(entry: ArmyEntry): string`, sync: `customName ?? name`.
  - Types `ArmyEntry`, `FolderEntry`, `LibraryEntry` (JSDoc typedefs or in `src/types.d.ts`).

- [ ] **Step 1:** `npm i -D fake-indexeddb@latest`. In `src/test/setup.js`, `import "fake-indexeddb/auto"`, and in its `beforeEach` give each test a fresh database: `globalThis.indexedDB = new IDBFactory()` (`IDBFactory` from `fake-indexeddb`).
- [ ] **Step 2: Write the failing tests** in `src/test/library.test.js`, using the fixtures `wood-elves.owb.json` and `grand-cathay.bb.json` (read them with `loadFixture` or `import`):
  - `armyMeta`: OWB gives `{ name: "SBC Wild Hunt", faction: "Wood Elf Realms", points: 2400, format: "owb", sourceId: "rkxvulwid" }`. BB gives `name: "I Don't Like Cathay (But Cathay Like Me)", faction: "Grand Cathay", points: 2000, format: "bb", sourceId: "36dff65f-86d4-4c9b-a42e-95e44ad0f7f2"`.
  - Adding two armies lists both in order. `findBySourceId("rkxvulwid")` finds the first.
  - `replaceArmy` keeps `id`, `customName`, `folderId` and `order`, and changes `file` and `points`.
  - Rename, then `displayName` returns the new name, and `name` is unchanged.
  - Folders: add, move an army in (its `folderId` changes), toggle (`open` flips), delete keeping armies (their `folderId` becomes `null`), delete with armies (they're gone).
  - `deleteEntry` removes an army.
- [ ] **Step 3:** Run `npx vitest run src/test/library.test.js`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement `src/library.js` with raw IndexedDB: a promise helper around a request or transaction. Open the database per call (no cached connection), so each test's fresh factory works. Make ids with `crypto.randomUUID()`.
- [ ] **Step 5:** Run the same command. Expected: PASS. `npm run typecheck` and `npm run lint` are clean.
- [ ] **Step 6:** Commit: `feat(library): IndexedDB store for saved armies and folders`.

### Task 2: Active library entry, game in progress, version bump

**Files:**

- Modify: `src/state.js`
- Test: `src/test/army-storage.test.js` (append)

**Interfaces:**

- Produces: `getActiveLibraryId(): string | null`, `saveActiveLibraryId(id: string | null): void` (key `tow-active-library-id`), and `hasGameInProgress(): boolean`. The last is true when `getFirstTurn()` is set, scenario options are saved, any character assignment, formation width or formation mode is set, or any caster has a spell selected (a non-empty value in `getSpellSelections()`).

- [ ] **Step 1: Write the failing tests:**
  - `hasGameInProgress()` is false right after `loadArmy("dark-elves")` (spell selections are `{ [id]: {} }`).
  - It becomes true after each of: `saveFirstTurn("you")`, `saveCharacterAssignments({ a: "b" })`, `saveFormationWidth("u", 5)`, `saveScenarioOptions({})`, and a selected spell.
  - `saveActiveLibraryId("army-1")` round-trips, and `clearAll()` clears it.
  - `STORAGE_VERSION === "13"`.
  - A library entry survives `clearAll()`: `addArmy(...)`, then `clearAll()`, then `listEntries()` still has it.
- [ ] **Step 2:** Run `npx vitest run src/test/army-storage.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement in `src/state.js`. Add `activeLibraryId: "tow-active-library-id"` to `KEYS`, and bump `STORAGE_VERSION` to `"13"`. In the comment above it, add one line saying the library (IndexedDB) isn't affected.
- [ ] **Step 4:** Run the same command, then `npm run test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(state): active library entry and game-in-progress check`.

### Task 3: Routes, the `/army` screen, and uploading into the library

**Files:**

- Create: `src/screens/upload.js` (move `renderUploadSection`, `bindUpload` and `handleFile` out of `setup.js`)
- Create: `src/screens/library.js`
- Modify: `src/screens/setup.js`, `src/main.js`
- Test: `src/test/screens/setup.test.js` (move the "without army" block to `src/test/screens/library.test.js` and `await renderLibraryScreen()` there)

**Interfaces:**

- Consumes: Task 1 (`addArmy`, `listEntries`, `getEntry`, `armyMeta`) and Task 2 (`saveActiveLibraryId`, `hasGameInProgress`).
- Produces:
  - `renderLibraryScreen(): Promise<void>` (`src/screens/library.js`): the `/` screen.
  - `playArmy(entry: ArmyEntry): Promise<void>` (`src/screens/library.js`). It does what `handleFile` does today after reading the file: `convertArmyFile(entry.file)`, `importArmy(json, entry.file)`, `setCurrentWarnings(validateArmy(json, army))`, empty spell selections per caster, `resetGame()`, `saveFirstTurn(null)`, then `saveActiveLibraryId(entry.id)`. It doesn't confirm (callers do) or navigate.
  - `renderUploadSection(): string` and `bindUpload(onFile: (original: any) => Promise<void>): void` (`src/screens/upload.js`). `bindUpload` reads and JSON-parses the file, calls `onFile`, and shows any thrown error in `#upload-error` as today ("Failed to parse file: …").
  - `homeShell(main: string): string` (`src/screens/setup.js`): the header (title, About) and What's New around `main`, shared by both screens.
  - `renderSetupScreen()` stays the `/army` summary. Without a stored army it does `navigate("/")`. The Replace button becomes `#back-to-armies-btn`, "Back to armies", which navigates to `/`.

- [ ] **Step 1: Write the failing tests** in `src/test/screens/library.test.js`:
  - With an empty library, `await renderLibraryScreen()` shows the upload section: everything the old "without army" tests checked (title, What's New, report link, OWB link).
  - Uploading `wood-elves.owb.json`: call the upload handler (export it as `handleUpload(original: any): Promise<void>` from `library.js`). Afterwards the library has one army, `getActiveLibraryId()` is its id, `loadStoredArmy()?.name === "SBC Wild Hunt"`, and `navigate` was called with `"/army"`.
  - **Review Focus 1:** `handleUpload({ hello: "world" })` rejects with "Unrecognised army list format", and the library stays empty.
  - In `setup.test.js`, the with-army tests still pass against `renderSetupScreen()`. `#back-to-armies-btn` navigates to `/`. `renderSetupScreen()` without an army navigates to `/`.
- [ ] **Step 2:** Run `npx vitest run src/test/screens`. Expected: FAIL.
- [ ] **Step 3:** Implement. Routes in `src/main.js`: `/` goes to `renderLibraryScreen`, and `/army` to `renderSetupScreen`. Fallbacks stay on `/`. The recovered-army message (`tow-recovered`) shows on the `/` screen. `handleUpload(original)`: `convertArmyFile`, then `parseArmyList` (from the parser `importArmy` uses) to validate, then `addArmy(original)`. Then, if `hasGameInProgress()` and the user cancels the confirm "This ends your current game with ‹active name›.", re-render the library. Otherwise `playArmy` and `navigate("/army")`. Re-uploads are Task 6.
- [ ] **Step 4:** Run `npm run test`, `npm run lint` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Run `npx playwright test e2e/import.spec.js e2e/routing.spec.js`. Expected: PASS. In the routing spec, `page.goto("/")` then `#start-game-btn` becomes `page.goto("/army")`.
- [ ] **Step 6:** Commit: `feat(library): / is the library, the army moves to /army, uploads are saved`.

### Task 4: Listing and playing saved armies

**Files:**

- Modify: `src/screens/library.js`
- Test: `src/test/screens/library.test.js`

**Interfaces:**

- Consumes: Task 3 (`playArmy`, `renderLibraryScreen`).
- Produces: the list markup the later tasks extend. Each army row is `[data-army-id="<id>"]`, its name a button `[data-play]`. Each folder row is `[data-folder-id="<id>"]` with a toggle button `[data-toggle-folder]`. Buttons `#add-army-btn` (shows the upload section, `#upload-section`, collapsed by default when there are armies) and `#add-folder-btn`. A `#game-in-progress` card with `#resume-btn`.

- [ ] **Step 1: Write the failing tests:**
  - With two saved armies, the screen lists both by `displayName`, with faction and points, in `order`. The active one shows "in play".
  - Tapping the active army's `[data-play]` navigates to `/army` without a confirm.
  - With a game in progress (`saveFirstTurn("you")`), tapping the other army confirms "This ends your current game with SBC Wild Hunt.". On OK, the other army is active and `getFirstTurn()` is null. **Review Focus 3:** on Cancel, the active id, `getFirstTurn()` and the stored army are unchanged.
  - With no game in progress, tapping another army plays it with no confirm (`confirm` isn't called).
  - `#game-in-progress` shows only when `hasGameInProgress()`, with the active army's name. `#resume-btn` navigates to `/army`.
  - **Review Focus 4:** playing a saved `grand-cathay.bb.json` makes `loadStoredArmy()` that army (Grand Cathay units present).
  - Armies in a closed folder aren't shown. Toggling it shows them.
- [ ] **Step 2:** Run `npx vitest run src/test/screens/library.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement the list per the spec's sketch (top level by `order`: folders and loose armies; armies under their folder, indented). Use the existing Tailwind classes from `setup.js`. Bind the clicks.
- [ ] **Step 4:** Run the same command and `npm run test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(library): list saved armies and play one, warning before ending a game`.

### Task 5: Menus: rename, delete, folders

**Files:**

- Modify: `src/screens/library.js`
- Test: `src/test/screens/library.test.js`

**Interfaces:**

- Consumes: Task 1's `renameEntry`, `deleteEntry`, `moveArmy`, `addFolder`, `deleteFolder` and `toggleFolder`, and Task 4's row markup.
- Produces: in each row, a `⋯` menu as a `<details data-menu>`. Army: `[data-move-to="<folderId|''>"]` (one per folder, plus "No folder"), `[data-rename]`, `[data-delete]`. Folder: `[data-rename]`, `[data-delete]`.

- [ ] **Step 1: Write the failing tests** (stub `confirm`/`prompt` with `vi.spyOn(window, …)`):
  - `#add-folder-btn` prompts for a name, and the folder appears.
  - Move to folder puts the army under that folder. "No folder" takes it back out.
  - Rename on an army prompts (prefilled with `displayName`) and shows the new name. On a folder, it renames the folder. A cancelled or blank prompt changes nothing.
  - Delete on an inactive army confirms "Delete ‹name›?" and removes it.
  - **Review Focus 2:** delete on the active army with a game in progress confirms "This ends your current game with ‹name›.", removes it, clears the stored army (`loadStoredArmy()` is null), sets `getFirstTurn()` to null and the active id to null, and `renderSetupScreen()` then navigates to `/`.
  - Deleting a folder: confirm "Delete ‹folder›?", then a second confirm "Also delete its ‹n› armies? Cancel keeps them." OK deletes them. Cancel moves them to the top level. If one of them is active with a game in progress, the game warning comes first.
  - Deleting the last army leaves the empty state (the upload box).
- [ ] **Step 2:** Run `npx vitest run src/test/screens/library.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement. Clearing the active army is `clearArmy()`, `resetGame()`, `saveFirstTurn(null)` and `saveActiveLibraryId(null)`.
- [ ] **Step 4:** Run the same command and `npm run test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(library): rename, delete, and folders`.

### Task 6: Re-uploading a saved list

**Files:**

- Modify: `src/screens/library.js` (`handleUpload`)
- Test: `src/test/screens/library.test.js`

**Interfaces:**

- Consumes: Task 1 (`findBySourceId`, `replaceArmy`) and Task 3 (`handleUpload`).

- [ ] **Step 1: Write the failing tests:**
  - Uploading `wood-elves.owb.json` twice confirms "You already have SBC Wild Hunt. Replace it, or keep both?". OK replaces: still one army, same id, folder and custom name kept. Cancel keeps both: two armies.
  - Replacing the active army with a game in progress gives the game warning next. **Review Focus 3:** Cancel there leaves the library and game unchanged.
- [ ] **Step 2:** Run `npx vitest run src/test/screens/library.test.js`. Expected: FAIL.
- [ ] **Step 3:** Implement in `handleUpload`: after validation, `findBySourceId(armyMeta(original).sourceId)`, then the confirms, then `replaceArmy` or `addArmy`, then play as in Task 3.
- [ ] **Step 4:** Run the same command and `npm run test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(library): re-uploading a list replaces it or keeps both`.

### Task 7: End-to-end

**Files:**

- Create: `e2e/library.spec.js`
- Modify: `e2e/helpers.js` (`importList` still works from an empty library. Add `importAnother(page, file)`, which clicks `#add-army-btn` and then sets `#file-input`.)

- [ ] **Step 1: Write the spec:**
  - Upload two fixtures. Both are listed on `/` after a reload (the data persists in IndexedDB).
  - Start a game with the first (`startGameDirectly`). Go to `/`, which shows "Game in progress". Tap the second, accept the confirm (`page.once("dialog", d => d.accept())`): `/army` shows the second army, with Start Game, not Continue.
  - Make a folder, move an army into it, collapse it.
  - Delete an army, and it's gone after a reload.
- [ ] **Step 2:** Run `npx playwright test`. Expected: the whole suite passes.
- [ ] **Step 3:** Run `npm run test`, `npm run lint` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 4:** Commit: `test(e2e): army library`.
