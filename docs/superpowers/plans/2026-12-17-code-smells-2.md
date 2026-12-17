# Code Smells, Round 2 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the nine smells found in the 2026-12-17 review (Fowler, _Refactoring_, 2nd ed.), each pinned by a guard test so it can't come back.

**Architecture:** One task per smell, cheapest first, Global Data last. Each task starts with a guard test that measures the smell (with `espree`, already a dev dependency through eslint) and fails, then refactors until it passes. Behaviour never changes: the step snapshots pass without `-u` after every task.

**Tech Stack:** Plain JS ES modules with JSDoc, `tsc` strict, Vitest + jsdom, Playwright e2e, `espree` for the code measurements.

**Spec:** none written. The review was given in conversation on 2026-12-17; its findings and evidence are restated in each task. It follows `docs/superpowers/specs/2026-12-16-code-smells-review.md` (round 1, merged in #454).

## Global Constraints

- Nothing a player sees changes: `npx vitest run src/test/step-snapshots.test.js` passes **without** `-u` after every task.
- No change to what is saved in the browser (no `STORAGE_VERSION` bump needed).
- No re-export shims: when something moves, importers are repointed.
- `main` is protected: each PR needs its checks, then merge. Before each PR: `npx tsc -p . && npx tsc -p tsconfig.tests.json && npx eslint src && npx vitest run && npm run build && npm run test:e2e` (27 e2e).
- `npx prettier --write src` before committing.
- Guard tests go in `src/test/smells.test.js` (created in Task 1), sharing helpers in `src/test/code-files.js`.

## Review Focus

1. **A test that only passes vacuously.** Each guard measures with a parser or a glob. If the glob finds no files, the guard passes. Each guard asserts that it read some files.
2. **Load order after moves.** Moving types and functions between modules can create an import cycle that only shows when the app boots. Pinned by the e2e run before each PR.
3. **A rules function called without the game** (Task 9). Once defaults are gone, a missed caller passes `undefined` and fails at runtime, possibly only on one step. `tsc` catches missing arguments, and the step snapshots run every step for 10 armies.
4. **Type moves that silently widen to `any`.** A JSDoc `import("…").Name` whose path is wrong makes `tsc` fail with "has no exported member" in strict mode, unless the import resolves to a file that `tsc` doesn't check. Pinned by Task 4's check that every new `types.d.ts` is in `tsconfig.json`'s include and the `--listFilesOnly` count.
5. **Screen state that must persist between renders** (Task 8). Some module-level variables in screens deliberately outlive a render, such as an upload in progress. Moving them must keep that lifetime. Pinned by the existing library and feedback screen tests.

---

## PR 1: quick wins

### Task 1: Dead code and needless exports

**Files:** create `src/test/smells.test.js`; modify `src/test/code-files.js`, `src/widgets/blocks.js`, `src/army.js`, `src/combat/rules/blessing.js`, `src/combat/views/card-context.js`, `src/screens/game-header.js`, and the tests importing `getShootingUnits`.

**Interfaces:** produces `parse(text): import("estree").Program` in `code-files.js` (espree, `ecmaVersion: "latest"`, `sourceType: "module"`, `loc: true`), used by every later guard.

- [ ] **Step 1:** Write the test in `smells.test.js`, `describe("dead code")`: `textOf` appears nowhere in `src/widgets/blocks.js`. `getShootingUnits` appears in no file under `src/` (tests included). None of `isExiles`, `isBlessed`, `prayedForBlessing`, `HELM` or `PHASE_BG` is exported (`/export (const|function) NAME\b/` doesn't match its file).
- [ ] **Step 2:** Run `npx vitest run src/test/smells.test.js`. Expected: FAIL.
- [ ] **Step 3:**
  - Delete `textOf`.
  - Delete `getShootingUnits`; its tests use `army.units.filter(canShoot)` (`utils/rules.js`).
  - Un-export the five names.
- [ ] **Step 4:** Run tsc, eslint and the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: dead code and needless exports go".

### Task 2: Duplicated code

**Files:** `src/screens/unit-assignment.js`, `src/steps/views/formation-controls.js`, `src/screens/setup-header.js`, `src/screens/game-header.js`, `src/screens/spell-selection.js`; new `src/widgets/header.js` if the header frame is shared.

**Interfaces:** produces `bindFormationModeButtons(rerender: () => void)`, in the module that owns formation mode (`src/core/views/formation-mode.js`). Both callers use it.

- [ ] **Step 1:** Tests in `smells.test.js`, `describe("duplicated code")`:
  - `[data-formation-mode]` is queried in exactly one file under `src/`.
  - The header frame markup `<header class="bg-wh-surface border-b border-wh-border p-3">` appears in exactly one file.
  - In `spell-selection.js`, the spell row markup (`spell-type-${`) appears once.
- [ ] **Step 2:** Run. Expected: FAIL on all three.
- [ ] **Step 3:** Extract Function for each:
  - The formation-mode binder goes into `formation-mode.js`.
  - `widgets/header.js` gets `headerFrame({ left, right, below })`, used by both headers.
  - Spell selection gets one row function and one section function.
- [ ] **Step 4:** Run the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: one formation-mode binder, one header frame, one spell row".

### Task 3: Long parameter lists

**Files:** `src/combat/rules/weapon-rows.js` (`buildWeaponRow`, 7 params; `row`, 5), `src/combat/views/combat-card.js` (`rulesBands` 7, `part` 6, `line` 5), `src/parsers/defences.js` (`computeArmourSave` 6), `src/parsers/from-battle-builder.js` (`bbUnit` 6, `withOption` 5, `withTraits` 5), `src/screens/spell-selection.js` (`renderSpellCheckbox` 6), `src/steps/views/effects-panels.js` (`abilityRow` 6, `abilitiesView` 5), `src/combat/rules/combat-data.js` (`joinedCharacterProfile` 5), `src/core/views/rule-link.js` (`ruleLinkFor` 5), `src/parsers/army-from-list.js` (`castingOf` 5).

- [ ] **Step 1:** Test `describe("long parameter lists")`: no function under `src/` (tests and data excluded) has more than 4 parameters, measured with `parse`. The failure message lists `name file:line count`.
- [ ] **Step 2:** Run. Expected: FAIL, listing the 15 functions above.
- [ ] **Step 3:** For each function, Introduce Parameter Object (one options object with named fields), or Preserve Whole Object where the arguments are fields of one object the caller already has. Update the callers.
- [ ] **Step 4:** Run tsc and the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: no function takes more than four parameters". Then build, run e2e, and open **PR 1** (Tasks 1–3). Merge it once the checks pass.

## PR 2: types live with their domain

### Task 4: Divergent Change in `types.d.ts`

`src/types.d.ts` (1,799 lines, 101 types) changed in 57 of the last 183 feature and fix commits.

**Files:** create `src/data/types.d.ts`, `src/parsers/types.d.ts`, `src/state/types.d.ts`, `src/widgets/types.d.ts`, and `src/<domain>/types.d.ts` for each domain that owns types. Modify `src/types.d.ts` and every JSDoc `import("…types").Name` that names a moved type. Modify `tsconfig.json` and `tsconfig.tests.json` if their includes don't already cover the new files.

**Where each section goes:**

| Section of `src/types.d.ts`                                                                | Home                                                                                                                                             |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Special rules, Magic items, Weapons, Unit profiles, Spells, Army compositions, Supplements | `src/data/types.d.ts`                                                                                                                            |
| Old World Builder export                                                                   | `src/parsers/types.d.ts`                                                                                                                         |
| Saved in the browser                                                                       | `src/state/types.d.ts`                                                                                                                           |
| Shared blocks (what a panel shows)                                                         | `src/widgets/types.d.ts`                                                                                                                         |
| Combat and step panels                                                                     | each type to the domain whose `rules/` or `views/` builds it (`combat/`, `magic/`, `shooting/`, `movement/`, `scoring/`, `steps/`), else `core/` |
| Phases, Shared value formats, Parsed army (`Unit`, `Army` and their parts), The turn       | stay in `src/types.d.ts`                                                                                                                         |

- [ ] **Step 1:** Test `describe("types live with their domain")`:
  - `src/types.d.ts` is under 650 lines.
  - Each of `src/data/types.d.ts`, `src/parsers/types.d.ts`, `src/state/types.d.ts` and `src/widgets/types.d.ts` exists.
  - No JSDoc `import("…").Name` in `src/` (tests excluded) names a type its target file doesn't declare. Parse the `.d.ts` files for `export (interface|type) Name`; this stops a moved type silently resolving to nothing.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Move the declarations with a one-off script (scratchpad, not committed). It builds a map from each type name to its new file, moves each declaration with its doc comment, adds `import type` lines between the `.d.ts` files where one references another's types, and rewrites every `import("<relative>/types").Name` to the relative path of `Name`'s new home.
- [ ] **Step 4:**
  - `npx tsc -p . && npx tsc -p tsconfig.tests.json`: clean.
  - `npx tsc -p . --listFilesOnly | grep -c 'types.d.ts'` equals the number of `types.d.ts` files under `src/`.
  - The full suite passes, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: types live with the domain that owns them". Then build, run e2e, and open **PR 2**. Merge it once the checks pass.

## PR 3: unit profiles, long functions, large modules, screen state

### Task 5: Message Chains on a unit's profile

`unit.stats[0]` is reached into 48 times across 15 files: `troopType` 12 times (although `troopTypeOf` exists in `core/rules/ranks.js`), `equipment` 5, `Ld` 3, and others.

**Files:** create `src/core/rules/profile.js`; modify each file that reaches into `stats[0]` outside `src/parsers/` and `src/data/`.

**Interfaces:** produces, in `core/rules/profile.js`:

- `mainProfile(unit): UnitStats | undefined`, the unit's first profile;
- `troopTypeOf(unit): string[]`, moved here from `ranks.js`, with its callers repointed.

- [ ] **Step 1:** Test `describe("message chains")`: no file under `src/` outside `src/parsers/`, `src/data/` and `src/core/rules/profile.js` contains `stats[0]` or `stats?.[0]`, and none reads `.troopType` from `stats` directly (`/stats\??\.?\[\d\]\??\.troopType/`).
- [ ] **Step 2:** Run. Expected: FAIL, listing about 15 files.
- [ ] **Step 3:** Hide Delegate. Every reach-in uses `mainProfile(unit)` or `troopTypeOf(unit)`. Where three or more files read the same field through `mainProfile`, add a named accessor (for example `leadershipOf(unit)`) in `profile.js`.
- [ ] **Step 4:** Run the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: one place reads a unit's main profile".

### Task 6: Long functions

**Files:** the functions over 70 lines, longest first: `renderGameScreen`, `renderAboutScreen`, `bindFormationControls`, `findMount`, `computeArmourSave`, `joinBlockers`, `unitFromList`, `casualtyBand`, `renderFeedbackScreen`, `abilityRow`, `fightersOf`, `casualtiesOf`, `renderScoreTable`, `cardBasics`, `renderScenarioSetupScreen`, `defensiveView`, `collectInfo`, plus any others the test lists.

- [ ] **Step 1:** In `src/test/function-length.test.js`, set `MAX_LINES = 70`.
- [ ] **Step 2:** Run it. Expected: FAIL, listing each function over 70 lines.
- [ ] **Step 3:** Extract Function: each block with a comment that explains it becomes a function named after the comment.
  - `bindFormationControls` splits by control family (casualties, disrupted, blessing, losses folds, effects), and calls each binder.
  - `renderAboutScreen` is mostly copy. Its sections become functions, one per section.
- [ ] **Step 4:** Run the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: no function over 70 lines".

### Task 7: Large module: `army-from-list.js`

`army-from-list.js` has grown to 1,072 lines.

**Files:** split `src/parsers/army-from-list.js` into `src/parsers/list/` stage modules. Split Phase, one module per stage of building a unit: kit, magic items, weapons, special rules, saves, casting. `army-from-list.js` keeps `armyFromList` and the order of the stages.

- [ ] **Step 1:** Test `describe("large modules")`: no file under `src/` (tests and data excluded) is over 700 lines.
- [ ] **Step 2:** Run. Expected: FAIL on `parsers/army-from-list.js` only.
- [ ] **Step 3:** Move Function by stage. Importers are repointed, with no re-exports.
- [ ] **Step 4:** Run the full suite. Expected: all pass, snapshots unchanged.
- [ ] **Step 5:** Commit "refactor: the army-list parser, one module per stage".

### Task 8: Mutable Data in screens

**Files:** `src/screens/library.js` (`uploading`, `problem`, `busy`), `src/screens/feedback.js` (`widgetId`, `failed`, `connectionListener`), `src/screens/setup.js` (`currentWarnings`).

**Interfaces:** each screen keeps its state in one object, owned by its module: `const ui = { uploading: false, problem: null, busy: false }`. Functions read and write `ui.x`, and the screen's render resets the fields it must reset.

- [ ] **Step 1:** Test `describe("mutable data")`: no file under `src/screens/` has a module-level `let` (measured with `parse`; a module-level `const` object is allowed). The test lists the names.
- [ ] **Step 2:** Run. Expected: FAIL, listing the 7 names.
- [ ] **Step 3:** Encapsulate Variable into the module's state object. Keep each variable's lifetime: what survived a render still does, and what reset on render still resets.
- [ ] **Step 4:** Run the full suite (library and feedback tests included). Expected: all pass.
- [ ] **Step 5:** Commit "refactor: screen state in one object per screen". Then build, run e2e, and open **PR 3** (Tasks 5–8). Merge it once the checks pass.

## PR 4: rules take the game

### Task 9: Global Data: finish Replace Query with Parameter

16 rules modules default `game = currentGame()` (40 defaults in 24 files), and `core/rules/effects.js` writes `saveActiveEffects`.

**Files:** every `src/*/rules/*.js` with a `currentGame()` default or a `state` import. Their callers in `src/*/views/`, `src/screens/` and `src/parsers/`. The tests that call rules functions.

**Interfaces:**

- Rules functions take `game: Game` (the type `currentGame()` returns), required, with no default.
- `views/` and `screens/` get the game once at their entry point (`const game = currentGame()`) and pass it down.
- The effect functions in `core/rules/effects.js` (`addEffect`, `endEffect`) return the new list, and the binder in `steps/views/effects-panels.js` saves it.
- Tests that call rules directly pass `currentGame()` (after their storage setup) or a plain object.

- [ ] **Step 1:** Test `describe("global data")`: no file under `src/*/rules/` imports from `state` (any path ending in `state.js` or under `state/`) or contains `currentGame`. The test lists the files.
- [ ] **Step 2:** Run. Expected: FAIL, listing the 16 modules.
- [ ] **Step 3:** One rules module per commit, leaves first (`casualties`, `ranks`, `formations`, `characters`, then the modules that call them):
  1. Remove the default.
  2. `tsc` lists the callers.
  3. Each caller passes the game it was given, or, at a views or screen entry point, `currentGame()`.
  4. Run the suite after each module.
  5. Move the `saveActiveEffects` write out of `effects.js` into its binder.
- [ ] **Step 4:**
  - tsc is clean.
  - The full suite passes, with the snapshots unchanged.
  - `grep -rn "currentGame" src/*/rules` returns nothing.
- [ ] **Step 5:** Then build, run e2e, and open **PR 4**. Merge it once the checks pass.
