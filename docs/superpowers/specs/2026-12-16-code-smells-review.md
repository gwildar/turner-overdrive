# Code smells review and refactoring plan

Date: 2026-12-16. Base: main at `583b236`.

This review uses the smell catalogue in Martin Fowler's _Refactoring_
(2nd edition). A smell is a surface sign that the design makes change
harder. A smell is not a bug. Each smell below has evidence (numbers
from the code), a cost, and the refactorings from the book that remove it.

## What is good (keep it)

- **Layers.** `layers.test.js` stops lower layers from importing higher
  ones. The weapon refactor (5.40.0) kept to it.
- **Split Phase on import.** The 3 importers (text, `.owb.json`,
  `.bb.json`) all make one `ListArmy`. Then `armyFromList` makes the
  `Army`. This is the book's Split Phase. Do not merge the importers.
- **View models.** Most panels return a `RowView` or `PanelView`, and
  `render.js` draws them. Only a few views write HTML directly.
- **Data is the source of truth.** Rules, units and weapons live in
  `src/data/`. Since 5.40.0, weapon rules are names, not text to parse.
- **Safety net.** 1974 tests, with step snapshots of every game step.
  The book's first rule: refactor only with tests that you trust.

## Smells, most costly first

### 1. Global Data (rules read the browser storage)

Evidence:

- 11 rules modules import `state.js` and read saved game state, for
  example `casualties.js`, `combat-data.js`, `rules-at-step.js`,
  `characters.js`. `effects.js` also writes it.
- `state.js` has 701 lines and 55 get, set, save, load and clear functions.
- 73 of 120 test files set up `localStorage` or `state.js` before they
  can call a rule.

Cost: a rule's real inputs are hidden. A test must build browser storage
to check one rule, and the order of tests can matter. A rule cannot run
for a game that is not the saved one (for example, a "what if" preview).

Refactorings: **Encapsulate Variable**, then **Introduce Parameter
Object** (a `GameState` snapshot: round, casualties, unit statuses,
blessings), then **Replace Query with Parameter** in each rules module.
The screens read `state.js` once per render and pass the snapshot down.

Confidence that this pays: high.

### 2. Primitive Obsession (kit entries are strings with marks)

Evidence:

- A kit entry is a string with marks in it: `{…}` notes, a holder
  `(Champion)`, a footnote `*`, a count `×2`.
- At least 6 modules take these marks off with their own regexes:
  2 `bare` helpers in `army-from-list.js`, `bare` in `army-list-sheet.js`,
  `itemKey` and `normaliseItemName` in `resolve.js`, and `mounts.js`.
- `army-list-sheet.js` finds shooting weapons again from the kit strings
  and `RANGED_WEAPONS`. But the parser already made
  `unit.shootingWeapons`.

Cost: this is the same problem the weapon refactor fixed for rule text.
A new mark (a new builder's format) needs a change in each helper. The
helpers already differ in small ways.

Refactorings: **Replace Primitive with Object**: a `KitEntry`
(`name`, `holder`, `count`, `note`) that the importers make once.
Then **Inline Function** to remove each `bare` helper.
**Substitute Algorithm** in the army list sheet: read
`unit.shootingWeapons`, not the data table.

Confidence that this pays: high. It has the same shape as the weapon
refactor, which worked.

### 3. Long Function

Evidence: 39 of 727 functions are longer than 60 lines. The longest:

| Lines | Function               | File                              |
| ----- | ---------------------- | --------------------------------- |
| 217   | `unitFromList`         | `parsers/army-from-list.js`       |
| 136   | `bbUnit`               | `parsers/from-battle-builder.js`  |
| 135   | `buildLeadershipAids`  | `combat/rules/leadership-data.js` |
| 128   | `fightersOf`           | `parsers/profiles.js`             |
| 127   | `renderFeedbackScreen` | `screens/feedback.js`             |
| 116   | `shootingView`         | `shooting/views/shooting.js`      |

Cost: `unitFromList` does about 10 jobs in a row: stats, kit, magic
items, weapons per model, item counts, special rules, mount, shooting
weapons, runes and saves. Its comments name each job. In the book,
a comment that explains a block is a sign to extract that block.

Refactorings: **Extract Function**, one job at a time, with the comment
as the function name. **Split Phase** for `unitFromList` (kit, then
items, then weapons, then rules, then saves). **Replace Temp with Query**
where a local only holds a lookup.

Confidence that this pays: medium. The functions are long, but their
comments make them readable now.

### 4. Shotgun Surgery (army mechanics spread across shared code)

Evidence:

- Blessing of the Lady and the Bretonnian vows appear in 11 files,
  for example `card-context.js` (17 lines), `combat-card.js` (13),
  `leadership-data.js` (13), `state.js` (7) and `army-validation.js` (5).
- `buildLeadershipAids` holds the Peasantry and Troll Horde cases inside
  the shared leadership code.
- The code already has a better pattern: rule fields in the data, read
  by `hasRuleWith(unit, field)` (for example `ldFromRules`).

Cost: a change to one army's mechanic touches many shared files. A
reader of shared code must know each army's special case.

Refactorings: **Move Function** to bring one mechanic's code together
(a `blessing` module, which exists in part as `combat/rules/blessing.js`).
**Replace Conditional with Polymorphism**, in its light form: a rule
field in the data that the shared code reads, as `ldFromRules` does.

Confidence that this pays: medium. Do it for Blessing first. Other
armies have fewer cases.

### 5. Large Module

Evidence: `army-from-list.js` (926 lines), `profiles.js` (802),
`combat-card.js` (741), `state.js` (701), `combat-data.js` (608).

Cost: each module has more than one reason to change (the book calls
this Divergent Change). For example, `state.js` holds army keys,
game keys and settings keys.

Refactorings: **Move Function** and **Extract Class** (here, a module).
Split `state.js` by scope (army, game, settings), as `KEY_SCOPES` already
groups the keys. Smells 1 to 4 make these modules smaller first, so do
this last.

Confidence that this pays: medium.

### Not a problem

- **Long Parameter List.** Only 8 functions take 5 or more parameters,
  and most take an options object.
- **Dead Code.** Some exports are used only by tests, for example
  `HELM` and `PHASE_BG`. Each one is also used in its own file, so this
  is not dead code.
- **Comments.** The comments give game examples ("a Dragon Mage's Sun
  Dragon"). They help. Smell 3 changes some of them into function names.

## Plan

Each step is one PR. Each step keeps the step snapshots unchanged,
except where it says so, and keeps the layers test green. The
screen-change gate stays: you approve a snapshot change before I
update the snapshots.

| Step | Smell               | Work                                                                                                                                                                                                                                                                  | Screens change? | Size   |
| ---- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------ |
| 1    | Primitive Obsession | Add `KitEntry`, made once by the importers. Remove the `bare` helpers. The army list sheet reads `unit.shootingWeapons`. Add a guard test, like `weapon-rules-guard.test.js`.                                                                                         | No              | Medium |
| 2    | Long Function       | Split `unitFromList` into one function per job. Do the same for `fightersOf` and `bbUnit`.                                                                                                                                                                            | No              | Small  |
| 3    | Global Data         | Add a `GameState` snapshot. Change 1 rules module per commit to take it as a parameter, starting with `rules-at-step.js` (it reads only the round), then `casualties.js` and `combat-data.js`. Remove the `localStorage` setup from the tests that no longer need it. | No              | Large  |
| 4    | Shotgun Surgery     | Move the Blessing and vow code into one module. Move the Peasantry and Troll Horde cases out of `buildLeadershipAids` into rule fields.                                                                                                                               | No              | Medium |
| 5    | Large Module        | Split `state.js` by scope. Split `combat-card.js` and `profiles.js` where the earlier steps leave clear seams.                                                                                                                                                        | No              | Small  |
| 6    | Fitness function    | Add the eslint rule `max-lines-per-function` as a warning, set at the longest function after step 2. Lower it as functions get shorter.                                                                                                                               | No              | Small  |

Why this order:

- Step 1 first: it is the same pattern as the weapon refactor, so the
  risk is low, and it removes a class of small bugs.
- Step 2 before step 3: shorter functions make it clear which ones read
  global state.
- Step 3 has the largest benefit (simpler tests), but it is the most
  work. It can stop after any module and still be useful.
- Step 5 last: by then, the earlier steps have made the large modules
  smaller.

## Open questions

1. Step 3 changes many function signatures. Do you want it, or only
   steps 1, 2, 4 and 5?
2. Step 6 adds a lint warning. Do you want warnings in the build, or a
   test that fails at a limit (as the layers test does)?
