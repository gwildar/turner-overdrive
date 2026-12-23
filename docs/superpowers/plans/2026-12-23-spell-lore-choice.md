# Spell Lore Choice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Select Spells shows the list's lore, asks only if it's missing, and keeps each lore's spells in one block.

**Architecture:** Data says how many lores a Wizard knows. A pure rule (`src/magic/rules/lore-choice.js`) turns that and the lores chosen into what to show. The screen draws one kind of section for every Wizard, and redraws it when a lore is tapped.

**Spec:** `docs/superpowers/specs/2026-12-23-spell-lore-choice-design.md`

## Global Constraints

- No app code names an item or a Wizard (`spell-selection-mode.test.js` checks it).
- At most 4 parameters and 70 lines a function.
- Rules text is paraphrased, never copied.

## Review Focus

- A game saved before this change, its spells ticked but no lore saved: tapping its lore keeps them.
- The same with two lores: the first tap must not untick the second lore's spells.
- A saved lore the Wizard no longer has: ignored, and the screen asks.

## Task 1: the data and the rule

**Files:** `src/types.d.ts`, `src/data/types.d.ts`, `src/data/magic-items/{common,warriors-of-chaos}.js`, `src/data/supplements/doc-renegade.js`, `src/data/units/orcs-and-goblins.js`, `src/parsers/spell-limits.js`, `src/parsers/list/casting.js`, `src/state/army.js`; new `src/magic/rules/lore-choice.js` and `src/test/lore-choice.test.js`.

- `SpellsEffect`: `loreCount?: number` replaces `allLores`; `noArmySpells?: true` (Arcane Familiar, as now).
- `SpellSelectionMode`: `loreCount: number` (1 by default; every lore for a profile with `allLores: true`: Ogdruz) replaces `multiLore`; `noArmySpells: boolean`.
- `Unit.chosenLores?: string[]`, from the saved choice; `activeLore` stays the list's, or the first chosen.
- `loreChoice(caster): { options, count, chosen }`; `pickLore(choice, lore): string[]`: when full, the oldest goes; when it knows several, tapping a chosen lore takes it off.
- `saveChosenLores(unitId, lores)` replaces `saveActiveLore`; a string saved today loads as one lore.
- [x] Tests, then code: each row of the spec's table, from real lists and items.

## Task 2: the screen

**Files:** `src/screens/spell-selection.js` and its tests.

- Order: army signature spells, then the question or a block for each chosen lore.
- `data-lore-pick` on lore buttons, `data-lore-change` on Change.
- [x] Tests, then code; full unit and browser suites; screenshots at phone width.
