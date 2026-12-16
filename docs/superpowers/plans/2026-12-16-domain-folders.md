# Domain Folders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Organise `src/` by what the game does (core, combat, magic, movement, shooting, scoring, steps) instead of by layer, with the rules/views split kept inside each domain and a test that enforces which domains may import which.

**Architecture:** Martin Fowler's _PresentationDomainDataLayering_: domain modules at the top, layers inside them. The rules/views split (`docs/superpowers/plans/2026-12-15-rules-views-split.md`, merged in #440–#442) becomes `src/<domain>/rules/` and `src/<domain>/views/`. Two functions are split out of their files first, so that every import between domains is one-way. Then every file moves in a single `git mv` commit with its importers repointed.

**Tech Stack:** Plain JS ES modules with JSDoc, `tsc` strict, Vitest + jsdom, Playwright e2e.

**Spec:** none written. The design was agreed in conversation on 2026-12-16 and is in the Design section below, which is the authority.

## Global Constraints

- Nothing on screen changes: `npx vitest run src/test/step-snapshots.test.js` passes **without** `-u` after every task.
- No re-export shims or compatibility paths. Importers are repointed and old paths are gone.
- `main` is protected: each PR needs its 4 checks (test, e2e, rules, Workers Builds). Merge when they pass.
- `npm run build && npm run test:e2e` (27 tests) passes before each PR. It is the only check that boots the real app, so it catches import cycles.
- Run `npx prettier --write src` before committing: the pre-commit hook rejects unformatted files.
- `screens/`, `widgets/`, `tools/`, `data/` and `parsers/` stay where they are. File names stay the same unless the table below gives a new one.

## Design

### Domains and what each may import

| Domain      | Holds                                                                                                                                              | May import, besides `data/`, `parsers/`, `utils/`, `widgets/`, `tools/launchers.js`, `state.js`, `phases.js`, `dom.js` and `core/` |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `core/`     | units and characters, ranks and formations, casualties, effects in play, which chips apply and which are shown, which rules apply at a step, items | nothing else                                                                                                                       |
| `combat/`   | combat data, leadership, the combat card and its rows, the Your Units panel                                                                        | `magic/` (a caster's spells on the card)                                                                                           |
| `magic/`    | casters, combat spells, wizardry text, the Magic panel, miscast, the Cast control                                                                  | nothing else                                                                                                                       |
| `movement/` | charge, flee, random movers, the Movement panels                                                                                                   | nothing else                                                                                                                       |
| `shooting/` | the Shooting panel                                                                                                                                 | nothing else                                                                                                                       |
| `scoring/`  | victory points, Losses and Army Status, scoring table, pledges                                                                                     | nothing else                                                                                                                       |
| `steps/`    | which panels a step shows, and the binder for every control a step draws                                                                           | any domain                                                                                                                         |

`screens/` may import anything. No domain may import `steps/` or `screens/`.

Within each domain the layer rules from the last plan still hold:

- `*/rules/` imports only `data/`, `parsers/`, `utils/`, `state.js`, `phases.js` and other `*/rules/` files. It writes no markup and touches no DOM.
- `*/views/` never imports `screens/`.
- `widgets/` imports only `data/`, `utils/`, `widgets/` and `tools/launchers.js`.

### Where every file goes

The two splits (Task 2) create `core/views/casualty-band.js` and `magic/views/cast-control.js`.

| Now                                                                                                                            | Goes to           |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| `rules/casualties`, `rules/formation`, `rules/effects`, `rules/step-chips`, `rules/rules-at-step`, `rules/items`               | `core/rules/`     |
| `utils/characters`, `utils/ranks`, `utils/formations`                                                                          | `core/rules/`     |
| `views/row-view`, `views/chip-coverage`, `views/rule-icon`, `views/casualty-band` (new)                                        | `core/views/`     |
| `rules/combat-data`, `rules/leadership-data`, `rules/your-units-data`, `rules/blessing`, `utils/defence`, `utils/look-out-sir` | `combat/rules/`   |
| `views/combat-card`, `views/combat-weapon-rows`, `views/card-context`, `views/leadership-panel`, `views/your-units`            | `combat/views/`   |
| `rules/caster`, `rules/combat-spells`, `utils/wizardry`                                                                        | `magic/rules/`    |
| `views/magic`, `views/miscast`, `views/cast-control` (new)                                                                     | `magic/views/`    |
| `rules/charge`, `rules/flee`, `utils/movement`                                                                                 | `movement/rules/` |
| `views/charge`, `views/flee`, `views/movement`, `views/random-mover`                                                           | `movement/views/` |
| `views/shooting`                                                                                                               | `shooting/views/` |
| `rules/victory-points`                                                                                                         | `scoring/rules/`  |
| `views/losses`, `views/scoring`, `views/scoring-table`, `views/pledges`                                                        | `scoring/views/`  |
| `views/panels`, `views/units-panel`, `views/effects-panels`, `views/formation-controls`                                        | `steps/views/`    |

`utils/` keeps only generic helpers: `format`, `present`, `rules`, `rule-params`, `merge-duplicates`, `unit-name` and `roles`. `src/rules/` and `src/views/` end up empty and are removed.

`views/formation-controls.js` goes to `steps/`, not `combat/`. Its `bindFormationControls` binds every control a step draws (losses, effects, blessings), so it is wiring, not a combat view.

## Review Focus

1. **An import cycle that only shows when the app boots.** Moving `characters`, `ranks` and `formations` (which already import each other) into `core/rules/` keeps their existing cycle, and must not create a new one. Unit tests can pass while the browser gets an `undefined` binding. Pinned by the e2e run in Tasks 2 and 4.
2. **Dynamic imports and `vi.mock` paths in tests.** `await import("../views/x.js")` is only resolved when the test runs. Pinned by Task 4's grep step and the full suite.
3. **Tests that read source by path** (`rule-fields.test.js:110` and `:158` read `src/views/shooting.js`, `src/rules/step-chips.js` and `src/widgets/chip.js`). After a move, `readFileSync` throws. Pinned by Task 4's grep step.
4. **Folders `tsc` doesn't check.** `tsconfig.json` lists `src/rules/**` and `src/views/**`. Unless the new globs cover the domain folders, files nothing imports go unchecked. Pinned by a Task 4 step that compares `tsc --listFilesOnly` counts with file counts.
5. **A guard that passes vacuously.** If the domain test lists no files (wrong glob), it passes. Pinned by Task 3's non-empty assertion.

---

### Task 1: Harden the guards and clear the deferred minors

The four minors deferred from the last plan's review.

**Files:**

- Modify: `src/test/code-files.js`, `src/test/layers.test.js`, `src/views/chip-coverage.js`, `src/views/units-panel.js`, `src/views/rule-icon.js`, `src/tools/info-sheet.js`

**Interfaces:**

- Produces: `isCovered(hostId: string): boolean` in `views/chip-coverage.js`. The `covered` Set stops being exported.

- [ ] **Step 1: Write the failing tests** in `layers.test.js`:
  - `it("importsOf sees a dynamic import with .then")`: write a temp dir under `os.tmpdir()` holding `a.js` with `import("./b.js").then((m) => m);` and `/** @type {import("./c.js").T} */`. Expect `importsOf(dir).map(i => path.basename(i.to))` to equal `["b.js"]`.
  - `it("rules/ imports only data/, parsers/, utils/, state.js, phases.js and rules/")`: filter `importsOf("src/rules")` by `to` not matching `/^src\/(data|parsers|utils|rules)\/|^src\/(state|phases)\.js$|^src\/types/`, and expect `[]`.
  - `it("chip coverage keeps its sets private")`: `import * as cov from "../views/chip-coverage.js"`, then expect `"covered" in cov` to be `false` and `typeof cov.isCovered` to be `"function"`.
- [ ] **Step 2: Run** `npx vitest run src/test/layers.test.js`. Expected: the `.then` test and the private-sets test FAIL. The rules allowlist test passes already, which is fine: it guards against future imports.
- [ ] **Step 3: Implement.**
  - In `code-files.js`, the lookahead becomes `(?!\)\.[A-Z])`, so only a JSDoc type reference (`import("…").TypeName`) is skipped.
  - In `chip-coverage.js`, add `export const isCovered = (hostId) => covered.has(hostId)` and un-export `covered`. `units-panel.js` uses `isCovered`.
  - Delete the copied `chips.js` doc block (the one about `stepInfo`, `unitChips` and `renderUnitsPanel`) from `chip-coverage.js`, `units-panel.js`, `rule-icon.js` and `info-sheet.js`. Keep each file's own one-line header.
- [ ] **Step 4: Run** `npx vitest run src/test/layers.test.js && npx tsc -p . && npx eslint src`. Expected: all pass.
- [ ] **Step 5: Commit:** "test: tighter layer guards; chip coverage keeps its sets private".

### Task 2: Make every cross-domain import one-way

**Files:**

- Create: `src/views/casualty-band.js`, `src/views/cast-control.js`
- Modify: `src/views/losses.js`, `src/views/effects-panels.js`, `src/views/combat-card.js`, `src/views/your-units.js`, `src/views/magic.js`

**Interfaces:**

- Produces:
  - `casualtyBand(unitId, c, { character, context })`, moved unchanged from `views/losses.js` to `views/casualty-band.js`;
  - `spellCastControl(army, caster, spell, until)`, moved unchanged from `views/effects-panels.js` to `views/cast-control.js`.
- Any helper only these functions use moves with them. A helper shared with the rest of their old file stays there and is exported.

- [ ] **Step 1: Write the failing test** in `layers.test.js`: `it("combat views don't import the Losses panel, and magic doesn't import step wiring")`. Expect no import from `src/views/combat-card.js` or `src/views/your-units.js` to `src/views/losses.js`, and none from `src/views/magic.js` to `src/views/effects-panels.js`.
- [ ] **Step 2: Run it.** Expected: FAIL, listing the three imports.
- [ ] **Step 3: Move the two functions** and repoint their importers (`combat-card`, `your-units`, the Losses panel's own use of `casualtyBand`, and `magic`).
- [ ] **Step 4: Run** `npx vitest run`, then `npx vitest run src/test/step-snapshots.test.js` (no `-u`), then `npm run build && npm run test:e2e`. Expected: all pass, 27 e2e.
- [ ] **Step 5: Commit** ("refactor: the casualty row and the Cast control get their own files"), then open **PR 1** (Tasks 1–2) and merge it once the checks pass.

### Task 3: The domain rule, as a failing test

**Files:**

- Modify: `src/test/layers.test.js`

**Interfaces:**

- Produces: `DOMAINS = ["core", "combat", "magic", "movement", "shooting", "scoring", "steps"]`, and `MAY_IMPORT = { core: [], combat: ["magic"], magic: [], movement: [], shooting: [], scoring: [], steps: DOMAINS }` (every domain may import `core`).

- [ ] **Step 1: Write the tests.**
  - `it("each domain imports only core and the domains it may")`: for each domain `d`, take `importsOf("src/" + d)`. Keep the imports whose `to` starts with `src/<other>/`, where `<other>` is in `DOMAINS`, isn't `d`, isn't `core`, and isn't in `MAY_IMPORT[d]`. Expect `[]`.
  - `it("every domain has code")`: `filesIn("src/" + d).length > 0` for each domain.
  - `it("the layer folders are gone from the top")`: `fs.existsSync("src/rules")` and `fs.existsSync("src/views")` are both `false`.
  - Rewrite the earlier layer tests to cover every domain: `filesIn("src/rules")` becomes the files under `src/*/rules/`, and `importsOf("src/views")` becomes the imports from `src/*/views/`. The allowlist from Task 1 becomes `/^src\/(data|parsers|utils)\/|^src\/[a-z]+\/rules\/|^src\/(state|phases)\.js$|^src\/types/`.
- [ ] **Step 2: Run** `npx vitest run src/test/layers.test.js`. Expected: "every domain has code" and "the layer folders are gone" FAIL. Commit with Task 4, not on its own.

### Task 4: Move every file to its domain

**Files:**

- Move: every file in the Design table (`git mv`)
- Modify: all importers (static, dynamic and `vi.mock`); `tsconfig.json`; `src/test/rule-fields.test.js`; `src/test/code-files.js` (its doc example path); `src/types.d.ts` (path comments); `README.md` (the layers paragraph)

**Interfaces:**

- Consumes: Task 2's two new files, and Task 3's tests.

- [ ] **Step 1: Move the files** with `git mv`, exactly as the Design table says. Repoint every relative import in `src/` (app and tests), including the moved files' own imports. Do it with a script that resolves each specifier against the file's old location and rewrites it relative to the new one. The last plan's `repoint.py` (in the session scratchpad) does this for `old=new` pairs. Remove the empty `src/rules/` and `src/views/`.
- [ ] **Step 2: Update `tsconfig.json`.** Replace the `src/rules/**/*.js` and `src/views/**/*.js` include lines with `"src/core/**/*.js"`, `"src/combat/**/*.js"`, `"src/magic/**/*.js"`, `"src/movement/**/*.js"`, `"src/shooting/**/*.js"`, `"src/scoring/**/*.js"` and `"src/steps/**/*.js"`.
- [ ] **Step 3: Fix the paths tests read** (`rule-fields.test.js` lines 110 and 158). Update the path comments in `types.d.ts` and the example in `code-files.js`.
- [ ] **Step 4: Rewrite the README's layers paragraph** to describe the domains and the layers inside them: what each domain holds, that `steps/` wires them together, and that `layers.test.js` enforces both rules.
- [ ] **Step 5: Verify.**
  - `npx tsc -p . && npx tsc -p tsconfig.tests.json && npx eslint src`: clean.
  - `for d in core combat magic movement shooting scoring steps; do echo $d $(npx tsc -p . --listFilesOnly | grep -c "src/$d/") $(find src/$d -name '*.js' | wc -l); done`: the two counts match on every line.
  - `grep -rnE '"(\.\./)+(rules|views)/|src/(rules|views)/' src README.md`: no matches.
  - `npx vitest run`: all pass, `layers.test.js` included.
  - `npx vitest run src/test/step-snapshots.test.js`, without `-u`: passes.
  - `npm run build && npm run test:e2e`: 27 passed.
- [ ] **Step 6: Commit** Tasks 3–4 together ("refactor: src/ by domain: core, combat, magic, movement, shooting, scoring, steps"). Open **PR 2** and merge it once the checks pass.
