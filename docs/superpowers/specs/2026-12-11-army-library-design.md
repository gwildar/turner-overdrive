# Army library: saved armies on the first screen

## Intent

Today the app keeps one army. To play a different one you go back to Old
World Builder or Battle Builder, find the exported file and upload it
again. gwildar wants the armies they've uploaded kept on the device, so
the first screen lists them and playing one takes a tap.

## Goals

1. Save every army uploaded, on the device, in a library.
2. The first screen lists the saved armies and lets you add more.
3. With no saved armies, the first screen works as it does now: the
   upload box and its "How to get your army file" help.
4. Delete a saved army.
5. Folders, the way Old World Builder (OWB) has them: one level deep,
   renamable, collapsible.

## Non-goals

- Dropbox or any cloud sync. Saving on the device is enough (gwildar's
  call). OWB saves to Dropbox in an app folder (`Apps/Old World Builder`),
  which other apps can't read anyway.
- Reading lists from Old World Rankings / Battle Builder directly. Lists
  live on their servers behind their login, there's no API or share
  link, and their terms forbid programmatic access. A `.bb.json` export,
  uploaded as now, stays the way in.
- More than one game in progress. There is one active game at a time
  (gwildar's call).
- Editing armies. The library stores files as exported; editing stays
  in the builders.

## Anti-goals

- Losing the game in progress without warning. Anything that ends it
  (playing another army, deleting the one being played) asks first.
- A library that fills the browser's ~5 MB local storage and makes game
  saves fail mid-game. This is why the library isn't in localStorage.
- Changing how the game screens read the army. They keep reading the
  one active army as now.

## Constraints

- Plain JS + Vite, no framework; screens render HTML strings (see
  `src/screens/setup.js`). Tests are Vitest with jsdom; e2e is
  Playwright.
- Army files are 4–105 KB, about 40 KB on average (the fixtures).
- The active army stays where it is: `tow-army-source` (and
  `tow-army-source-converted` for Battle Builder lists) in localStorage,
  read again from the file on every load (`loadStoredArmy`,
  `prepareStoredArmy` in `src/army.js`). The game screens and their
  state are untouched.
- Both formats have an `id` and a `name` at the top level. OWB
  (`.owb.json`): `army`, `points`, `armyComposition`. Battle Builder
  (`.bb.json`): `factionId`, `pointsLimit`, `forceTemplateId`.
- The project doesn't keep old-save fallbacks: when saved state changes
  shape, `STORAGE_VERSION` is bumped and old saves are wiped.

## Approaches

1. **Library in IndexedDB, the active army copied into localStorage
   (picked).** Plenty of room (hundreds of armies). Only the first
   screen touches the database; picking an army copies its file into
   the slot the app uses now, so nothing else changes. Costs some async
   code on that one screen.
2. **Library in localStorage.** Simplest, the storage the app already
   uses, but it shares ~5 MB with the game: roughly 50–100 armies, then
   saving fails without warning, possibly mid-game.
3. **Keep a handle to each file on the device, not a copy.** Browsers
   can't reliably reopen a file from a stored handle, phones least of
   all, so you'd be picking the file again: the step this removes.

gwildar picked 1.

## Design

### Storage

An IndexedDB database `turner-overdrive`, version 1, with one object
store `library`, keyPath `id`. Each record is an **army** or a
**folder**:

```js
// army
{ id: "army-<random>", type: "army", name, customName: string | null,
  faction, points,
  format: "owb" | "bb", sourceId, file /* the uploaded JSON as parsed */,
  folderId: "folder-…" | null, order, addedAt, updatedAt }
// folder
{ id: "folder-<random>", type: "folder", name, open: true, order }
```

- `name`, `faction` and `points` are read from the file at upload, for
  the list (`name`; `army` or `factionId`; `points` or `pointsLimit`).
  `faction` is shown with the app's existing army name for that id
  where it has one.
- `sourceId` is the file's own `id`, used to spot a re-upload.
- Renaming sets `customName`; the list shows `customName ?? name`. The
  file isn't changed, so the game screens show the file's name
  (builder's call: "stores files as exported").
- Membership is a `folderId` on the army, not position (unlike OWB's
  positional folders): it survives sorting and needs no recompute.
  Folders hold armies only, one level.
- `order` keeps the user's order within the top level and within each
  folder.

A small module (`src/library.js`) wraps the database: list all, add,
replace, delete, rename, move, toggle folder. It is the only code that
touches IndexedDB. Tests use `fake-indexeddb`.

The active army also records which library entry it came from (a new
localStorage key, `tow-active-library-id`), so the library can mark it
"in play".

### The first screen

With saved armies:

```
Turner Overdrive                         [About]
┌ What's New ─────────────────────────────────┐
└─────────────────────────────────────────────┘
┌ Game in progress ───────────────────────────┐
│ SBC Wild Hunt · Wood Elves · 2400  [Resume] │
└─────────────────────────────────────────────┘
Your armies                [+ Add army] [+ Folder]
▾ Club night                                 ⋯
    SBC Wild Hunt     Wood Elves 2400  in play ⋯
    Cathay Like Me    Grand Cathay 2000        ⋯
▸ Tournaments (3)                            ⋯
  Green Knight list   Bretonnia 2000           ⋯
```

- Tapping an army plays it: it becomes the active army and its summary
  opens (the current army screen, with its warnings, rules-version
  picker and Start Game). "Replace army" becomes "Back to armies".
  There's no preview: you can't look at another army during a game
  without ending it (gwildar's call), so the summary always shows the
  active army, as it does today.
- "Game in progress" shows only while a game is under way. Resume
  goes where Start Game goes today for a game in progress.
- **+ Add army** opens the upload box (drop zone, file picker, the help
  text). A successful upload saves the army to the library and opens
  its summary, as uploading does today.
- Each army's `⋯` menu: Move to folder (a picker of folders, plus "No
  folder"), Rename, Delete.
- Each folder's `⋯` menu: Rename, Delete. Tapping the folder row
  opens or closes it. Deleting a folder asks whether to delete its
  armies too or keep them (they move to the top level), as OWB does.

With no saved armies the screen is as it is now: the upload box and
its help. The first upload saves to the library.

### Routes

- `/` is the library (or, with no saved armies, the upload box).
- `/army` is the active army's summary (today's `/` with an army):
  warnings, rules-version picker, Start Game / Continue Game.
- Everything that goes to `/` today (game-over's New game, the
  header's reset, `guardArmy` and `notFound` with no army) still goes
  to `/`, now the library. The phone's Back goes from `/army` to `/`.
  (Builder's call.)

### One active game

- A game is **in progress** from the moment the active army has any
  game setup saved (spells, character assignments, formations,
  scenario) or a first turn: anything `resetGame`/`clearArmy` would
  throw away. Resume goes to `/army`, whose Start/Continue button
  already leads to the right step. (Builder's call.)
- Setup belongs to the game, not the army: switching armies starts the
  new one's setup from scratch, and switching back doesn't restore the
  old one's. This follows from one active game. (Builder's call.)

- Tapping an army that isn't the active one while a game is in
  progress asks: "This ends your current game with ‹name›." Yes clears
  the game (as `resetGame` does) and makes the new army active.
- Deleting the active army asks the same, then clears the army and
  the game. Deleting any other army just asks "Delete ‹name›?".
- With no game in progress, picking an army simply makes it active.

### Re-uploading a list

If an uploaded file's `id` matches a saved army's `sourceId`, the app
asks: "You already have ‹name›. Replace it, or keep both?" Replace
keeps its place, folder and name (if renamed); keep both adds a new
entry. If the replaced army is the active one with a game in progress,
the game ends after the same warning.

### Upgrading, and wiping saves

`STORAGE_VERSION` is bumped. Per the project's no-fallback rule,
existing saves are wiped once, and the next upload goes into the
library.

The library is not game state: `clearAll()` (a `STORAGE_VERSION` change,
the error overlay's "Clear data & restart") leaves it alone, or every
future bump would delete everyone's armies. The library has its own
version, the IndexedDB database version, changed only when its records
change shape; per the no-fallback rule, changing it wipes the library
(gwildar agreed: "that'll be a wipe", unlikely now). A file that crashes the app does so as the active army,
which `clearAll()` does clear; the library only reads a file's
`name`/`id`/faction/points. (Builder's call.)

## Left to the builder

- Sorting beyond the user's order (OWB's by-name/by-faction sort) is
  not needed; adding a sort is fine if it's cheap.
- Drag and drop to reorder is not required: Move to folder covers
  membership. Reordering, if any, can be simple up/down or none.
- The visual style follows the existing screens (Tailwind classes in
  `setup.js`, `panel()` in `src/context/panel.js`).
- How the IndexedDB wrapper is structured, and whether it uses a tiny
  helper library (e.g. `idb`) or raw IndexedDB.
- e2e coverage: at least upload two armies, switch between them with a
  game in progress (the warning), folders, delete.
