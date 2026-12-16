# Rules / Views Split Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `src/context/` with `src/rules/` (what applies), `src/views/` (view objects per panel) and drawing in `src/widgets/`, with nothing on screen changing.

**Architecture:** Three stages, one PR each. Stage 1 moves pure drawing into `widgets/`. Stage 2 splits the seven files that mix rules and views, writing each half straight into `rules/` or `views/`. Stage 3 moves the rest and deletes `context/`. A guard test (`src/test/layers.test.js`) pins each layer's imports as it lands.

**Tech Stack:** Plain JS ES modules, JSDoc checked by tsc, Vitest + jsdom, Playwright.

**Spec:** No design doc. The outline was agreed in conversation on 2026-12-15 and is restated under Design.

## Design

The layers:

- **`rules/`** decides what applies at a step: Ld, defences, casualties, effects, chips, formation and so on. It returns data, writes no markup and touches no DOM.
- **`views/`** turns rules into view objects (`PanelView`, `RowView`, bands), one file per panel. A view's `bind*` event handlers live beside it, and may write state.
- **`widgets/`** turns view objects into HTML, and holds the chip registry that the info sheet reads.

Allowed imports:

- `rules/` may import `data/`, `parsers/`, `utils/`, `state.js`, `phases.js` and `rules/`.
- `widgets/` may import `data/`, `utils/`, `widgets/` and `tools/launchers.js`.
- `views/` may import anything except `screens/`.

### Where each `context/` file goes

| From `context/`                                                                                                                                                                                           | To                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `panel.js`                                                                                                                                                                                                | `widgets/panel.js`                                                                                                                  |
| `rules-table.js`                                                                                                                                                                                          | `widgets/rules-table.js`                                                                                                            |
| `scenario-context.js`                                                                                                                                                                                     | `widgets/special-features-table.js`                                                                                                 |
| `miscast.js`                                                                                                                                                                                              | `renderMiscastTable` → `widgets/miscast-table.js`; `miscastBand` → `views/miscast.js`                                               |
| `chips.js`: drawing (`renderChip`, `chipsHtml`, `inlineLine`, `CHIP_CLASS`, `ruleIcon`, `escapeAttr`, `ruleIdOf`, `registry`, `registerChip`)                                                             | `widgets/chip.js`, plus a new `chipInfo(key)` getter for the sheet                                                                  |
| `chips.js`: the info sheet (`installInfoModal`, `openSheet`, `closeSheet`)                                                                                                                                | `tools/info-sheet.js`                                                                                                               |
| `chips.js`: matching (`stepInfo`, `opponentPhaseInfo`, `collectInfo`, `nameOnUnit`, `valueOf`, `plainChip`, `chipsForNames`, `splitRules`)                                                                | `rules/step-chips.js`                                                                                                               |
| `chips.js`: per-render coverage (`current`, `setStepInfo`, `getStepInfo`, `covered`, `cover`, `shownChips`, `markShown`, `claimChip`, `remainingChips`, `resetCoverage`, `unitChipList`, `takeUnitChips`) | `views/chip-coverage.js`                                                                                                            |
| `chips.js`: `unitsView`, `renderUnitsPanel`                                                                                                                                                               | `views/units-panel.js`                                                                                                              |
| `effects.js`: `effectLines`                                                                                                                                                                               | `widgets/effect-lines.js`                                                                                                           |
| `effects.js`: `UNTIL`, `isMonsterType`, `isMonster`, `isActive`, `activeEffects`, `addEffect`, `endEffect`, `effectsOn`, `unitEffects`, `movesUnit`                                                       | `rules/effects.js` (if `effectLines` needs `UNTIL`'s labels, they go to `widgets/effect-lines.js` and `rules/` keeps only the keys) |
| `effects.js`: the rest, including `bindEffectControls`                                                                                                                                                    | `views/effects-panels.js`                                                                                                           |
| `formation.js`                                                                                                                                                                                            | `formationOf` → `rules/formation.js`; `bindFormationControls` → `views/formation-controls.js`                                       |
| `flee.js`                                                                                                                                                                                                 | `fleeRoll` → `rules/flee.js`; the rest → `views/flee.js`                                                                            |
| `charge.js`                                                                                                                                                                                               | `CHARGE_MOD_RULES`, `detectChargeMods`, `chargeFlags`, `fearImmunity` → `rules/charge.js`; the rest → `views/charge.js`             |
| `items.js`                                                                                                                                                                                                | `itemShownAt`, `relevantToShooting` → `rules/items.js`; `pledgesView`, `renderPledgesContext` → `views/pledges.js`                  |
| `losses.js`                                                                                                                                                                                               | `STRATEGIC_LOCATION_VP`, `locationsHeld` → `rules/victory-points.js`; the rest, including `bindLossFolds` → `views/losses.js`       |
| `defence.js` (a re-export)                                                                                                                                                                                | deleted: importers use `defenceOf` from `rules/combat-data.js`                                                                      |
| `blessing`, `caster`, `casualties`, `combat-data`, `combat-spells`, `leadership-data`, `your-units-data`                                                                                                  | `rules/<same name>.js`                                                                                                              |
| `special-rules-context.js`                                                                                                                                                                                | `rules/rules-at-step.js`                                                                                                            |
| `combat-card`, `combat-weapon-rows`, `card-context`, `leadership-panel`, `your-units`, `magic`, `movement`, `random-mover`, `row-view`, `panels`, `shooting`                                              | `views/<same name>.js`                                                                                                              |

## Global Constraints

- **Nothing on screen changes.** `npx vitest run src/test/step-snapshots.test.js` passes **without `-u`** at the end of every task.
- **Code moves; it isn't rewritten.** No exported function is renamed except where the table says so. Each task's only edits are moves, import paths, and the `chipInfo` getter.
- **Checks.** Every task ends green on `npx tsc -p .`, `npx tsc -p tsconfig.tests.json`, `npx eslint src` and `npx vitest run`. The last task of each stage also runs `npm run build && npm run test:e2e` (27 pass).
- **Repointing.** Every importer is updated, including tests and their dynamic `await import("../context/…")` calls. Afterwards `grep -rn "context/<moved file>" src` returns nothing.
- **No backward compatibility.** No re-export shims are left behind.
- **Git.** One branch and PR per stage (`refactor/layers-1-widgets`, `refactor/layers-2-split`, `refactor/layers-3-move`), each from main after the previous one merges. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Import cycles from a split** (for example, `rules/effects.js` ↔ `views/effects-panels.js`). An ES-module cycle leaves a binding `undefined` at load, so the app fails to boot while unit tests that import one side may still pass. Each stage's e2e run boots the real app, and `layers.test.js` forbids `rules/` → `views/`.
2. **Per-step state reset.** `resetCoverage()` must still clear every per-render set after chips are split: coverage in `views/chip-coverage.js`, and the registry in `widgets/chip.js` if it was reset before. Pinned by a test in Task 3.
3. **A chip that no longer opens its text.** The registry moves to `widgets/chip.js` while the sheet moves to `tools/info-sheet.js`. A tap must still show the chip's title and text. Pinned by a test in Task 1.
4. **Missed dynamic imports.** Tests use `await import("../context/x.js")`, which a typo-free static check won't catch until the test runs. Each task's grep step covers them.
5. **New folders outside tsconfig.** `src/widgets/` isn't in `tsconfig.json`'s `include` today. Files only reached by import are checked, but a file nothing imports yet would be skipped. Task 1 and Task 2 add the folders, and `npx tsc -p . --listFilesOnly | grep -c src/rules/` must be greater than 0.

---

## Stage 1: drawing to widgets (PR 1)

### Task 1: Move pure drawing into `widgets/` and the info sheet into `tools/`

**Files:**

- Create: `src/widgets/panel.js`, `src/widgets/rules-table.js`, `src/widgets/special-features-table.js`, `src/widgets/miscast-table.js`, `src/widgets/chip.js`, `src/widgets/effect-lines.js`, `src/tools/info-sheet.js`, `src/test/layers.test.js`
- Modify: `src/context/chips.js`, `src/context/effects.js`, `src/context/miscast.js`, `src/widgets/blocks.js`, `src/widgets/render.js`, `tsconfig.json` (add `"src/widgets/**/*.js"`), and every importer
- Delete: `src/context/panel.js`, `src/context/rules-table.js`, `src/context/scenario-context.js`

**Interfaces:**

- Produces:
  - `widgets/chip.js`: `renderChip(chip, opts?)`, `chipsHtml(chips)`, `ruleIcon(ruleName, icon, title, owner?)`, `escapeAttr(s)`, `registerChip(chip)`, `chipInfo(key) → { title, kind, body, units } | undefined`, `clearChipRegistry()` (only if `resetCoverage` cleared the registry before).
  - `tools/info-sheet.js`: `installInfoModal()`, which reads `chipInfo`.
  - `widgets/effect-lines.js`: `effectLines(effects)`.
  - `widgets/panel.js`: `setPanelPhase`, `panel`, `fold`, `subFold`.
  - `widgets/miscast-table.js`: `renderMiscastTable()`.
  - `widgets/special-features-table.js`: `renderSpecialFeaturesTable`.

- [ ] **Step 1: Write the failing layer test** `src/test/layers.test.js`. Reuse `codeFiles()` from `data-driven.test.js` (export it from a shared `src/test/code-files.js`).

```js
it("widgets/ draws from view objects: imports only data/, utils/, widgets/ and tools/launchers.js", () => {
  const bad = importsOf("src/widgets").filter(
    ({ to }) =>
      !/^src\/(data|utils|widgets)\/|^src\/tools\/launchers\.js$/.test(to),
  );
  expect(bad, "widgets import a layer above them").toEqual([]);
});
it("a tapped chip opens its rule's text", () => {
  const chip = {
    key: "rule:fear",
    kind: "rule",
    name: "Fear",
    text: "Causes Fear.",
    units: ["Ghouls"],
  };
  document.body.innerHTML = `<div id="app">${renderChip(chip)}</div>`;
  installInfoModal();
  find(document, '[data-info="rule:fear"]').click();
  expect(document.body.textContent).toContain("Causes Fear.");
  expect(document.body.textContent).toContain("Ghouls");
});
```

`importsOf(dir)` returns `{ from, to }` for each static and dynamic import in a folder's files, with `to` resolved to a `src/…` path.

- [ ] **Step 2: Run it.** `npx vitest run src/test/layers.test.js`. Expected: the widgets test FAILS, listing `context/chips.js`, `context/effects.js`, `context/rules-table.js` and `context/panel.js`. The chip test passes, as today's behaviour.
- [ ] **Step 3: Move the drawing** as the Design table says: `panel`, `rules-table`, `special-features-table`, `miscast-table`, `chip.js` (with the registry and `chipInfo`), and `effect-lines`. Move the info sheet to `tools/info-sheet.js`. Repoint every importer and add `src/widgets/**/*.js` to `tsconfig.json`.
- [ ] **Step 4: Check.** Run `npx vitest run src/test/layers.test.js` (PASS). Then run the Global Constraints checks, and `grep -rnE "context/(panel|rules-table|scenario-context)\.js" src`, which should print nothing.
- [ ] **Step 5: Snapshots.** `npx vitest run src/test/step-snapshots.test.js`. Expected: PASS without `-u`.
- [ ] **Step 6: Build and e2e.** `npm run build && npm run test:e2e`. Expected: 27 passed.
- [ ] **Step 7: Commit** with `refactor: drawing to widgets/, the info sheet to tools/`. Open PR 1 and merge it once its checks pass.

---

## Stage 2: split the mixed files (PR 2)

### Task 2: `rules/` and `views/` folders, and the rules guard

**Files:**

- Modify: `tsconfig.json` (add `"src/rules/**/*.js"` and `"src/views/**/*.js"`), `src/test/layers.test.js`

- [ ] **Step 1: Add the guard test.**

```js
it("rules/ decides, it doesn't draw: no views/, widgets/, screens/ or tools/ imports", () => {
  const bad = importsOf("src/rules").filter(({ to }) =>
    /^src\/(views|widgets|screens|tools)\//.test(to),
  );
  expect(bad).toEqual([]);
});
it("rules/ writes no markup and touches no DOM", () => {
  const bad = filesIn("src/rules").filter(({ text }) =>
    /class="|document\.|innerHTML|addEventListener/.test(text),
  );
  expect(bad.map((f) => f.file)).toEqual([]);
});
```

`filesIn(dir)` returns `{ file, text }`. Both tests pass on empty folders, so make sure they run: create the folder with Task 3's first file in the same commit.

- [ ] **Step 2:** Fold this task's commit into Task 3's, since an empty folder can't be checked in.

### Task 3: Split `chips.js`

**Files:**

- Create: `src/rules/step-chips.js`, `src/views/chip-coverage.js`, `src/views/units-panel.js`
- Delete: `src/context/chips.js`
- Modify: every importer, including `src/test/helpers.js` (which uses `stepInfo`, `setStepInfo`, `resetCoverage`)

**Interfaces:**

- Produces:
  - `rules/step-chips.js`: `stepInfo(army, stepId, phaseId)`, `opponentPhaseInfo(army, phase)`, `plainChip(name, owner, label?, weapon?)`, `chipsForNames(available, names, fallback?)`, `splitRules(rules)`.
  - `views/chip-coverage.js`: `setStepInfo`, `getStepInfo`, `cover`, `markShown`, `claimChip`, `remainingChips`, `resetCoverage`, `takeUnitChips`.
  - `views/units-panel.js`: `unitsView`, `renderUnitsPanel`.

- [ ] **Step 1: Write the failing reset test** in `src/test/layers.test.js` (Review Focus 2):

```js
it("resetCoverage forgets the last step's shown chips", async () => {
  const { markShown, claimChip, resetCoverage } =
    await import("../views/chip-coverage.js");
  markShown("u1", "rule:fear");
  resetCoverage();
  // claimChip("u1", "Fear") finds it again: nothing is left shown
});
```

- [ ] **Step 2: Run it.** Expected: FAIL, because the module doesn't exist.
- [ ] **Step 3: Split** as the Design table says. If a matching function turns out to read coverage state (`getStepInfo`), it stays in `views/chip-coverage.js`, with a ledger ruling.
- [ ] **Step 4: Check.** Run `layers.test.js` (all PASS) and the Global Constraints checks. `grep -rn "context/chips.js" src` should print nothing.
- [ ] **Step 5: Snapshots.** Expected: PASS without `-u`.
- [ ] **Step 6: Commit** with `refactor: split chips.js into matching (rules), coverage and the Units panel (views)`.

### Task 4: Split `effects.js`

**Files:**

- Create: `src/rules/effects.js`, `src/views/effects-panels.js`
- Delete: `src/context/effects.js`

**Interfaces:**

- Produces:
  - `rules/effects.js`: `isActive`, `activeEffects`, `addEffect`, `unitEffects`, `movesUnit`.
  - `views/effects-panels.js`: `startOfTurnRollsView`, `renderCommandAbilities`, `renderStartOfTurnRolls`, `spellCastControl`, `bindEffectControls`.

- [ ] **Step 1: Split** as the Design table says. The existing `effects.test.js` is the test. Run it before and after: both PASS.
- [ ] **Step 2: Check** with the Global Constraints checks, plus `grep -rn "context/effects.js" src` (nothing).
- [ ] **Step 3: Snapshots.** Expected: PASS without `-u`.
- [ ] **Step 4: Commit** with `refactor: split effects.js into rules and views`.

### Task 5: Split `formation`, `flee`, `charge` and `items`

**Files:**

- Create: `src/rules/{formation,flee,charge,items}.js`, `src/views/{formation-controls,flee,charge,pledges}.js`
- Delete: `src/context/{formation,flee,charge,items}.js`

**Interfaces:**

- Produces:
  - `rules/formation.js`: `formationOf(unit, joined?, { atStart? })`.
  - `rules/flee.js`: `fleeRoll(unit, joined?)`.
  - `rules/charge.js`: `fearImmunity(u)`, and `chargeFlags` and `detectChargeMods` exported for `views/charge.js`.
  - `rules/items.js`: `itemShownAt(item, phaseId, subPhaseId)`.

- [ ] **Step 1: Split** the four files as the Design table says, one at a time, running each file's own test after each move (`formation`, `flee`, `charge`, `items` and their importers' tests).
- [ ] **Step 2: Check** with the Global Constraints checks and the four greps (nothing).
- [ ] **Step 3: Snapshots.** Expected: PASS without `-u`.
- [ ] **Step 4: Commit** with `refactor: split formation, flee, charge and items into rules and views`.

### Task 6: Split `losses.js`, drop `defence.js`, and finish the stage

**Files:**

- Create: `src/rules/victory-points.js`, `src/views/losses.js`, `src/views/miscast.js`
- Delete: `src/context/losses.js`, `src/context/defence.js`, `src/context/miscast.js`

**Interfaces:**

- Produces:
  - `rules/victory-points.js`: `STRATEGIC_LOCATION_VP`, `locationsHeld()`.
  - `views/losses.js`: `casualtyBand`, `armyStatusView`, `renderArmyStatus`, `lossesView`, `renderLossesPanel`, `bindLossFolds`, `regrowBands`.
  - `views/miscast.js`: `miscastBand()`.

- [ ] **Step 1: Split** as the Design table says. Importers of `context/defence.js` take `defenceOf` from `context/combat-data.js`, which Task 7 moves.
- [ ] **Step 2: Check** with the Global Constraints checks and the greps (nothing).
- [ ] **Step 3: Snapshots.** Expected: PASS without `-u`.
- [ ] **Step 4: Build and e2e.** Expected: 27 passed.
- [ ] **Step 5: Commit** with `refactor: split losses.js; defence.js re-export gone`. Open PR 2 and merge it once its checks pass.

---

## Stage 3: move the rest, delete `context/` (PR 3)

### Task 7: Move the remaining files and close the layers

**Files:**

- Move: each remaining `src/context/*.js` to the folder in the Design table (`git mv`), with `special-rules-context.js` renamed `rules/rules-at-step.js`
- Modify: every importer, `tsconfig.json` (drop `"src/context/**/*.js"`), the path comments in `src/types.d.ts` (`context/combat-data.js`, `context/shooting.js`, `context/combat-spells.js`, `context/casualties.js`, `context/blessing.js`), and `src/test/layers.test.js`
- Delete: `src/context/`

- [ ] **Step 1: Write the failing tests** in `layers.test.js`:

```js
it("context/ is gone: every module is rules, views, widgets or a screen", () => {
  expect(fs.existsSync("src/context")).toBe(false);
});
it("views/ is never imported by rules/ or widgets/", () => {
  const bad = [...importsOf("src/rules"), ...importsOf("src/widgets")].filter(
    ({ to }) => to.startsWith("src/views/"),
  );
  expect(bad).toEqual([]);
});
```

- [ ] **Step 2: Run them.** Expected: the first FAILS.
- [ ] **Step 3: Move and repoint** with `git mv` so history follows each file.
- [ ] **Step 4: Check** with the Global Constraints checks. Also confirm `grep -rn "context/" src --include=*.js` prints nothing, and `npx tsc -p . --listFilesOnly | grep -c "src/rules/"` is greater than 0.
- [ ] **Step 5: Snapshots.** Expected: PASS without `-u`.
- [ ] **Step 6: Build and e2e.** Expected: 27 passed.
- [ ] **Step 7: Update the overview.** Replace any `context/` mention in `README.md` with the three layers, one line each.
- [ ] **Step 8: Commit** with `refactor: context/ becomes rules/ and views/`. Open PR 3 and merge it once its checks pass.
