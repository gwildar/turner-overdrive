# Data Drives the Screens: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rules, items, tables and turn structure live in `src/data/`, and the render code reads fields instead of naming rules and items.

**Architecture:**

- **Safety net first.** Snapshots of every turn step, for a set of armies, pin what players see.
- **A ratchet** stops new name checks.
- **Then each workstream** moves one kind of knowledge into data, with the render code reading it generically.
- **One PR per workstream,** merged when its checks pass, all from the same branch.

**Tech Stack:** plain JS ES modules with JSDoc types (tsc), Vitest + jsdom, Playwright, Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-15-data-driven-rendering-design.md`

## Global Constraints

- Nothing a player sees changes. The one exception is the rules tables' shared look (Task 3).
  - Every snapshot change is listed and explained in the PR body.
  - A bug found on the way gets its own commit and test, and the PR body calls it out.
- Every new field is typed in `src/types.d.ts`. `npm run typecheck` and `npm run lint` stay clean.
- TDD: a test that fails first, then the change, then the full suite (`npx vitest run`).
- No saved-state change. If one is needed, bump `STORAGE_VERSION` with no fallback.
- Branch `refactor/data-driven`; main is protected.
  - At the end of each workstream (Tasks 3, 6, 9, 10, 11): `git merge origin/main`, push, open a PR, and merge it when every check passes.
  - Then carry on on the same branch.
- No release unless asked.
- Rules text in data is a short summary, never the rulebook's wording copied out at length.

## Review Focus

1. **Skipped and empty steps.** A step that today is skipped for an army (no Reserve Move, nothing at Command) must still be skipped once skipping is worked out from the panels' conditions (Task 10). Test with an army that has none of those rules.
2. **Opponent's turn and info sheets.** Rules tables and Magic Resistance also show on the opponent's turn and in chip sheets, not only on your turn's panels. Both are in the snapshots (Task 1), so a change there is visible.
3. **Rules with a parameter.** "Hatred (High Elves)" and "Magic Resistance (-2)" must still read correctly once their behaviour comes from fields (Tasks 6 and 7).
4. **Supplements and renegade lists.** These carry their own rules and tables (`src/data/supplements/`), and every field migration covers them too. The snapshots include a renegade army.
5. **The Wizarding Hat and Cursed Coven.** Their one-spell picks must still replace each other, and the saved selections still load (Task 11).

---

### Task 1: The safety net, step snapshots

**Files:**

- Create: `src/test/step-snapshots.test.js` (snapshots in `src/test/__snapshots__/`)

**Interfaces:**

- Produces: the snapshot file. Every later task runs this test, and a change to it must be deliberate.

- [ ] **Step 1: Write the test.** For each army in `["bretonnian-exiles", "trolls", "empire-grand-army", "high-elf-realms", "warriors-of-chaos", "wood-elves", "ogre-kingdoms", "de-renegade", "dwarfs-runes", "lizardmen"]`:
  - `loadArmy`, then `startGame(army)` with a fixed round, `saveRound(2)`.
  - **Your turn:** for every index of `getAllSubPhases()`, `savePhaseIndex(i)`, `renderGameScreen(army)`, and record `normalise(getApp().innerHTML)`.
  - **Info sheets:** then click each distinct `[data-info]` key once and record `#info-sheet`'s text.
  - **Opponent's turn:** for every phase index of `PHASES`, `saveIsOpponentTurn(true)`, `renderOpponentTurnScreen(army)`, and record the same.
  - One `toMatchSnapshot()` per army and turn.
  - `normalise` collapses whitespace runs, so a reformatted template doesn't count as a change.

- [ ] **Step 2: Run it twice.**
      Run: `npx vitest run src/test/step-snapshots.test.js` (twice)
      Expected: first run writes the snapshots; second run PASS with nothing written. If ids or times vary between runs, fix them in `normalise` until two runs agree.

- [ ] **Step 3: Commit.** `test: snapshot every turn step for ten armies`

### Task 2: The ratchet

**Files:**

- Create: `src/test/data-driven.test.js`

**Interfaces:**

- Produces: `ALLOWED_RULE_NAMES`, a `Set` in that test, which later tasks shrink.

- [ ] **Step 1: Write the test.**
  - Read every `.js` file under `src/` except `src/data/`, `src/test/` and `src/tools/`.
  - Collect each `hasRule(…, "literal")` literal.
  - Collect each regex test or `.includes(` applied to `.effect`.
  - Assert the literals are a subset of `ALLOWED_RULE_NAMES` (today's 22 names, sorted), and assert there are no `effect` matches outside `EFFECT_TEXT_ALLOWED`, today's sites listed by `file:line text`.
  - The failure message names the file and the literal, and says: "add a field to the rule's data entry instead (see the design doc)".
- [ ] **Step 2: Prove it bites.** Temporarily add `hasRule(u, "stubborn")` to a file, run, and see it FAIL naming that file. Remove it, run, and see it PASS.
- [ ] **Step 3: Commit.** `test: ratchet against rule names in render code`

### Task 3: One rules-table shape and renderer

**Files:**

- Create: `src/context/rules-table.js`, `src/data/miscast.js`
- Modify:
  - `src/context/special-rules-context.js` (the inline table)
  - `src/context/chips.js` (`tableHtml`)
  - `src/context/shooting.js` (`renderMisfireTables`)
  - `src/context/miscast.js` (tables and `miscastTableHtml`)
  - `src/data/weapons.js` (`MISFIRE_TABLES`)
  - every `table:` in `src/data/special-rules/*.js` and `src/data/supplements/*.js`
  - `src/types.d.ts`
- Test: `src/test/rules-table.test.js`

**Interfaces:**

- Produces, in `src/types.d.ts`:
  - `RulesTable = { name?: string; dice?: string; resultLabel?: string; rows: { roll?: string; result: string; effect?: string }[] }`
  - `dice` heads the roll column ("D6", "2D6"); with no `dice`, there's no roll column.
  - `resultLabel` defaults to "Result". "Dance", "Bonus" and so on keep their headings this way.
- Produces: `renderRulesTable(table: RulesTable, { tint?: string }): string` in `src/context/rules-table.js`. `tint` is a Tailwind text class for the roll column, defaulting to `"text-wh-accent"`.
- A rule phase's `table` becomes a `RulesTable` (today it's a bare row array).

- [ ] **Step 1: Failing tests** in `src/test/rules-table.test.js`:
  - `renderRulesTable({ dice: "D6", rows: [{ roll: "1", result: "Smother", effect: "x" }] })` has headings `D6 | Result | Effect` and one row `1 | Smother | x`.
  - With no `dice` and `resultLabel: "Dance"`, the headings are `Dance | Effect`.
  - A row without `effect` in a table that has none: no Effect column.
  - Every rule table in `SPECIAL_RULES` is a `RulesTable` whose `rows` each have a `result`.
  - `MISFIRE_TABLES` and `MISCAST_TABLES` entries are `RulesTable`s.
- [ ] **Step 2: Run.** `npx vitest run src/test/rules-table.test.js`. Expected: FAIL (no module).
- [ ] **Step 3: Implement the renderer.** It uses the Miscast table's look (row borders, accent roll column, `font-semibold` result) with `tint`.
- [ ] **Step 4: Convert the data.**
  - Rule tables with roll, result and effect keys become `{ dice: "D6", rows }`. Check the snapshot for 2D6: Chaos Rewards is `{ dice: "2D6" }`.
  - Tables keyed `D6`/`Result` (Drunken, Blessings of Chaos, Bombing Run, Rampant Mutation, Daemonic) map those keys to `roll` and `result`.
  - Non-roll tables (Honour Thy King, Warped Form, Dances of Loec, Blessings of Khaine) become `{ resultLabel: "<their heading>", rows: [{ result, effect }] }`.
  - `MISFIRE_TABLES` gain `dice: "D6"`.
  - The Miscast tables move to `src/data/miscast.js` as `MISCAST_TABLES = { miscast, disastrous }`, each `{ name, dice: "2D6", rows }`; their `name` key becomes `result`.
- [ ] **Step 5: Use the renderer** in special-rules-context, chips, shooting (tint `text-wh-phase-shooting`) and miscast (tint the phase's). Delete the four old table builders.
- [ ] **Step 6: Run everything.** `npx vitest run`. Expected:
  - only `step-snapshots` changes, and only in table markup;
  - review those diffs: the cell text is unchanged, only classes and the heading text (`roll` becomes `D6`) differ;
  - then `npx vitest run -u src/test/step-snapshots.test.js`.
- [ ] **Step 7: Ratchet and commit.** Run the ratchet (unchanged). Commit: `refactor: one rules-table shape and renderer`.
- [ ] **Step 8: PR for Workstream 1** (Tasks 1–3). In the body, list the visible change: every rules table shares one look. Merge once checks pass.

### Task 4: One troop-type table

**Files:**

- Create: `src/data/troop-types.js`
- Modify:
  - `src/parsers/resolve.js` (`TROOP_STRENGTH_PER_MODEL`, `TROOP_TYPE_MARKERS`)
  - `src/parsers/army-from-list.js` (`TROOP_GROUPS`)
  - `src/screens/unit-assignment.js` (`TROOP_TYPE_NAMES`)
  - `src/utils/ranks.js` (the per-rank table, `CHARACTER_MARKERS`)
  - `src/context/effects.js` (`MONSTER_TYPES`)
  - `src/parsers/profiles.js` (`CAVALRY_TROOP_TYPES`)
  - `src/types.d.ts`
- Test: `src/test/troop-types.test.js`

**Interfaces:**

- Produces: `TROOP_TYPES: Record<TroopType, { name: string; unitStrength: number | "W"; rankBonus: { perRank: number; max: number } | null; group: "infantry" | "cavalry" | "chariot" | "monster" | "war-machine" | "swarm"; separateRider?: true }>`.
  - `separateRider` is true for LC, HC and MCa: rider and mount are distinct models, as with Elven Reflexes.
  - War Beasts are in the `cavalry` group but have no `separateRider`.
- Produces: `CHARACTER_MARKERS = ["Ch", "NCh"]`. Each value comes from today's maps, unchanged.

- [ ] **Step 1: Failing tests.**
  - For each of today's six maps, its values equal what `TROOP_TYPES` gives: write each old map out in the test as a literal and compare.
  - `group: "cavalry"` is exactly LC, HC, MCa and WB.
  - `separateRider` is exactly LC, HC and MCa.
  - `monster` is exactly MCr and Be.
- [ ] **Step 2: Run.** Expected: FAIL (no module).
- [ ] **Step 3: Implement and replace each map** with reads of `TROOP_TYPES`. The full suite and snapshots are unchanged.
- [ ] **Step 4: Commit.** `refactor: one troop-type table`

### Task 5: One item-type table

**Files:**

- Create: `src/data/item-types.js`
- Modify: `src/context/chips.js` (`ITEM_ICONS`), `src/context/items.js` (the headings, around lines 140–190)
- Test: in `src/test/troop-types.test.js`'s sibling, `src/test/item-types.test.js`

**Interfaces:**

- Produces: `ITEM_TYPES: Record<MagicItemType, { icon: string; heading: string; order: number }>`, holding today's icons, headings and order.

- [ ] **Step 1: Failing test.** Today's icon and heading for each type, as literals, equal `ITEM_TYPES`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** chips and items read `ITEM_TYPES`. The snapshots are unchanged.
- [ ] **Step 4: Commit.** `refactor: one item-type table`

### Task 6: `defenceOf`, and Magic Resistance from fields

**Files:**

- Modify:
  - `src/context/combat-data.js` (`unitMR`, `extractStats`, `cardBasics`)
  - `src/parsers/resolve.js` (`computeMR`)
  - special rules and mount data that give Magic Resistance
  - `src/types.d.ts`
- Create: `src/context/defence.js`
- Test: `src/test/defence.test.js`, plus the existing `magic-resistance.test.js`

**Interfaces:**

- Produces: `defenceOf(unit: Unit, joined: Unit[]): { t: string; w: string; as: number | null; ward: string | null; regen: string | null; mr: string | null; ld: string; hasEvasive: boolean; mount: string | null }`.
  - Each field is computed as `extractStats` does today.
  - `mr` is the best of the unit and its living joined characters.
  - Both `buildCombatEntries` and `buildDefensiveStatsEntries` use it.
- Produces: `mr?: number` on `SpecialRule` and on mount data. "Magic Resistance (-2)" in a rule list resolves to that rule with `mr: -2` through the parameter, as Armoured Hide does: read how `Armoured Hide (1)` gets its value and do the same.
- `computeMR` reads `mr` fields and no longer parses names.

- [ ] **Step 1: Failing tests.**
  - `defenceOf(unit, [])` for a plain unit gives what `extractStats` gives today. Write the expected values out for two fixture units.
  - `defenceOf(knights, [paladinWithTwoLodestones])` gives `mr: "-2"`.
  - A rule `Magic Resistance (-1)` on a unit gives `mr: "-1"` through the `mr` field. Assert `findRule("magic resistance")` has a parameter.
  - A mount with Magic Resistance in its rules gives its MR.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Remove `extractStats` and `unitMR`, and update the ratchet if any name check goes.
- [ ] **Step 4:** `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit.** `refactor: defenceOf, and Magic Resistance from fields`
- [ ] **Step 6: PR for Workstream 2** (Tasks 4–6), merged once checks pass.

### Task 7: Rule behaviours as fields

**Files:**

- Modify:
  - `src/context/charge.js`, `src/context/combat-data.js`, `src/parsers/profiles.js`
  - `src/context/flee.js`, `src/context/blessing.js`, `src/utils/characters.js`
  - the rule and item data each one names
  - `src/types.d.ts`
- Test: `src/test/rule-fields.test.js`, plus the ratchet's list shrinking

**Interfaces:**

- Produces these fields on `SpecialRule` (and `MagicItem` where noted):

| Field                        | Set on                                                                                   | Replaces                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| `causesFear: true`           | Fear, Terror                                                                             | `hasRule` "fear" and "terror" in `charge.js` |
| `causesTerror: true`         | Terror                                                                                   |                                              |
| `immuneToPsychology: true`   | Immune to Psychology                                                                     |                                              |
| `magicalAttacks: true`       | Magical Attacks, The Grail Vow; items granting it get `grantsRules: ["Magical Attacks"]` | `combat-data.js:47-50`                       |
| `combatVow: true`            | The Grail Vow, The Questing Vow                                                          | `COMBAT_VOWS`                                |
| `mountChargeRule: true`      | Counter Charge, Furious Charge, First Charge                                             | `MOUNT_CHARGE_RULES`                         |
| `fleeRerollOnes: true`       | Finest Warhorses (rule), Da Banner of Da Nomadz (item)                                   | `REROLL_ONES_*`                              |
| `grantsRules: ["Impetuous"]` | items whose effect gives Impetuous                                                       | the `/\bImpetuous\b/` effect regex           |

- Blessings of the Lady, The Grail Vow and Warriors of Faith get the fields `blessing.js` needs. Read that file and name each field for what it does.
- `characters.js:213` uses `formationsOf`.
- Produces: `weaponHasRule(w, id): boolean` in `src/helpers.js`. It normalises the way `hasRule` does, and the weapon-rule regexes (Breath Weapon, Cumbersome, Armour Bane, charge turn only) use it.

- [ ] **Step 1: Failing tests.**
  - Each field is set exactly on the entries listed. Assert by scanning `SPECIAL_RULES` and `MAGIC_ITEMS` for the field, against a literal list.
  - A unit with an item whose effect mentions Impetuous still charges as Impetuous. Use the fixture army that has one; find it with grep.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement,** one behaviour at a time, running the suite after each. Remove each name from `ALLOWED_RULE_NAMES` and each `effect` site from `EFFECT_TEXT_ALLOWED` as it goes.
- [ ] **Step 4:** `npx vitest run`. Expected: pass, snapshots unchanged.
- [ ] **Step 5: Commit.** `refactor: rule behaviours as fields`

### Task 8: Chip presentation as fields

**Files:**

- Modify: `src/context/chips.js` (`RULE_TINTS`, `RULE_ICONS`, `MUST_NOT_MISS`), the rule data, `src/types.d.ts`
- Test: `src/test/rule-fields.test.js`

**Interfaces:**

- Produces: `icon?: string`, `tint?: string` (a Tailwind text class) and `mustNotMiss?: true` on `SpecialRule`, with exactly today's values.

- [ ] **Step 1: Failing test.** Today's three maps, written as literals, equal what a scan of `SPECIAL_RULES` for those fields gives.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** `renderChip` reads `findRule(id)?.icon` and the others. Delete the maps.
- [ ] **Step 4:** Suite and snapshots unchanged. **Commit:** `refactor: chip icons and tints from rule data`

### Task 9: Item text to fields

**Files:**

- Modify:
  - `src/context/items.js:12` (the bound-spell regex; use `boundSpell`)
  - `src/parsers/resolve.js` (`chargeOnly`: the `/charge turn only/` regex uses the existing field)
  - `src/parsers/resolve.js:165` (`howdah`: a mount field `kind: "howdah"` if the mount data lacks one)
  - remaining `EFFECT_TEXT_ALLOWED` sites
- Test: `src/test/rule-fields.test.js`

- [ ] **Step 1: Failing tests.** Every item whose effect mentions a bound spell has `boundSpell` (scan), and every weapon whose rules mention "charge turn only" has `chargeOnly`.
- [ ] **Step 2:** Run. Expected: FAIL on the entries missing the field.
- [ ] **Step 3: Implement.** Add the missing fields, read the fields, and empty `EFFECT_TEXT_ALLOWED`.
- [ ] **Step 4:** Suite and snapshots unchanged. **Commit:** `refactor: item behaviour from fields, not effect text`
- [ ] **Step 5: PR for Workstream 3** (Tasks 7–9), merged once checks pass.

### Task 10: Steps declare their panels

**Files:**

- Create: `src/context/panels.js`
- Modify:
  - `src/phases.js`, `src/types.d.ts`
  - `src/screens/game.js` (`CHIP_STEPS`, `PHASE_RENDERERS`, `PHASE_CASTER_RENDERERS`, `renderPhaseContext`'s id checks, `hasReserveMove`, `hasCommandContent`, `shouldSkipSubPhase`)
  - the rules that gate panels
- Test: `src/test/step-panels.test.js`

**Interfaces:**

- Produces, on `Step` in `types.d.ts`:
  - `chips?: true`
  - `panels?: { id: PanelId; when?: PanelWhen }[]`
  - `skipUnlessContent?: true`
  - `PanelWhen = { unitsWithField?: keyof SpecialRule; scenario?: "specialFeatures"; casters?: true; items?: true }`
- Produces: `PANELS: Record<PanelId, (army: Army, step: Step) => string>` in `src/context/panels.js`, holding today's renderers unchanged.
  - Examples: `"rally-leadership"`, `"charge"`, `"random-movers"`, `"flee"`, `"movement-stats"`, `"reserve-move"`, `"combat-weapons"`, `"magic"`, `"shooting"`, `"special-features"`, `"command-abilities"`, `"start-of-turn-rolls"`, `"army-status"`, `"losses"`, `"pledges"`, `"scoring"`, `"magic-items"`, `"virtues"`, `"units"`.
- Rules that gate a panel get a field, read by `when.unitsWithField`:
  - Rallying Cry: `rallyLeadership: true`
  - Reserve Move: `reserveMove: true`
  - If One Head Is Severed: `regrowsWounds: true`
- `renderPhaseContext(army, phase, step)` becomes: set chips if `step.chips`, then for each `panels` entry whose `when` holds, append `PANELS[id](army, step)`.
- A step with `skipUnlessContent` is skipped when no panel's `when` holds. This replaces `hasReserveMove` and `hasCommandContent`.

- [ ] **Step 1: Failing tests.**
  - `game.js`'s source contains no step id literal: `/"(start-of-turn|command|conjuration|rally|declare-charges|compulsory-moves|remaining-moves|shoot|reserve-moves|choose-fight|scoring)"/` doesn't match.
  - For `trolls` and `bretonnian-exiles`, the visible steps (`firstVisibleSubPhaseIdx` and onwards, as `getVisibleSubPhases` gives them) equal today's lists, written as literals.
  - An army with no Reserve Move rule skips Reserve Moves.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Move each `if (subPhase.id === …)` into that step's `panels` in `phases.js`, in the same order, so the HTML order is unchanged.
- [ ] **Step 4:** `npx vitest run`. Expected: pass, snapshots unchanged. Also run `npx playwright test`: pass.
- [ ] **Step 5: Commit.** `refactor: each turn step declares its panels`
- [ ] **Step 6: PR for Workstream 4,** merged once checks pass.

### Task 11: The spell screen from one description

**Precondition:** #414 (spell limits) is merged, since this rewrites the code it adds. If #414 is still open, ask gwildar to test and merge it before starting.

**Files:**

- Modify:
  - `src/parsers/resolve.js` (`deriveSpellSelectionMode`, `EXTRA_SPELL_ITEMS`)
  - `src/screens/spell-selection.js` (the three render paths)
  - the items and rules with spell effects (Lore Familiar, Arcane Familiar, Wizarding Hat, Cursed Coven, Tome of Midnight, Silvery Wand, Spell Familiar, Lady Elisse, the Grand Cathay items)
  - `src/types.d.ts`
- Test: `src/test/spell-selection-mode.test.js`, `src/test/screens/spell-selection.test.js`

**Interfaces:**

- Produces: `spells?: { extra?: number; count?: number; lores?: "own" | "any" | "any-one"; signature?: number; badge?: string }` on `MagicItem` and `SpecialRule`, one per entry above, with values that give today's behaviour.
- Produces: `SpellSelectionMode = { lores: string[]; chooseLore: boolean; limit: number | null; signatureLimit: number; badges: string[] }`. `deriveSpellSelectionMode` builds it only from `spells` fields.
- The screen draws one path from `SpellSelectionMode`, with no item names.

- [ ] **Step 1: Failing tests.**
  - `spell-selection.js` has no item names: `/Familiar|Wizarding Hat|Cursed Coven/` doesn't match outside comments.
  - For each fixture caster, the mode's limit, lores and badges equal today's (capture them first as literals).
  - A Wizarding Hat's picks still replace each other (the existing test).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement,** then run the suite, the snapshots (a spell-selection render added to Task 1's armies if missing) and `npx playwright test` (`e2e/spell-limit.spec.js`).
- [ ] **Step 4: Commit.** `refactor: the spell screen from one description`
- [ ] **Step 5: PR for Workstream 5,** merged once checks pass.

### Task 12: Done check and the widgets follow-on

- [ ] **Step 1: Shrink the ratchet.** `ALLOWED_RULE_NAMES` holds only rules checked for their own effect, each with a `//` reason. `EFFECT_TEXT_ALLOWED` is empty: make the ratchet assert it.
- [ ] **Step 2: Whole-branch review** (executing-plans' final review), then the fix pass.
- [ ] **Step 3: Start the widgets design** (brainstorming) from what this work taught: a new spec, then a plan.
