# Structured Weapon Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Weapon data states its rules (names only) and notes (text) in separate fields, and every screen shows them as given, so no code parses rule text.

**Architecture:** Resolvers copy `rules`, `notes` and (for runic weapons) `items` from the data onto each resolved weapon. Screens learn to show `notes` first (no visible change), then the data moves over in three families (weapons, magic weapons, runes), each behind a reviewed screen diff, and last the string-splitting helpers are deleted behind a guard test.

**Tech Stack:** Vanilla JS (ES modules) with JSDoc types checked by `tsc` (`npm run typecheck`), Vitest + jsdom, Prettier, ESLint.

**Spec:** `docs/superpowers/specs/2026-12-16-structured-weapon-rules-design.md`

## Global Constraints

- Every task ends green on: `npx vitest run`, `npm run typecheck`, `npx eslint .`, `npx prettier --check .`.
- **Screen-change gate** (Tasks 3, 4, 5, 6): before `npx vitest run -u`, run `npx vitest run src/test/step-snapshots.test.js` on the task's base commit and on the change, copy `.superpowers/step-snapshots/` after each, diff the visible text (tags stripped), and write every change, grouped by kind, to `.superpowers/sdd/<plan>/screen-changes-task-N.md`. A change outside the spec's expected kinds is a bug: fix it. Then stop and send the list to the user; run `-u` and commit only after they approve.
- The copy check fails on a 12-word run copied from the rules snapshot in any added line: a note that is moved or split must be in our own words; reword any that the PR's rules check flags (`scripts/rules-gate/check-verbatim.mjs` needs the snapshot, which the cloud session doesn't have).
- `rules` entries are rule names only; `notes` entries are shown as written, full stop included; notes on any screen join with `" · "`.
- Magic weapons follow option A: `rules`/`notes` hold only what matters in play; S and AP shown in the cells and who may take the item stay only in `effect`.
- One commit per task, its message starting `refactor:` (Tasks 1–2) or `feat:` (Tasks 3–6, which change screens). End each message with the session's attribution lines.

## Review Focus

1. A magic weapon off your Shoot step (Stand & Shoot in the opponent's turn): its name must open its item sheet, or the effect is unreachable. Pinned in Task 4.
2. A `byArmy` override that replaces `rules` must replace `notes` too (a Lizardmen weapon's notes must not leak from the base entry). Pinned in Task 2.
3. A weapon with two profiles (a polearm): each profile's `notes` plus the weapon's own, as `rules` are combined today. Pinned in Task 2.
4. A magic lance on a non-charge turn: the "Charge turn only." note stays on the lance row, not on the hand weapon row. Pinned in Task 3.
5. Two weapons of one unit sharing a rule but with different notes: the shared rule moves to the unit's name, each note stays on its own weapon. Pinned in Task 3.

---

### Task 1: Revert the superseded parser

**Files:** every file changed by commits `921c9cd`..`080628a`.

- [ ] **Step 1:** `git revert --no-edit 080628a 2b4da53 7b49025 5de6526 921c9cd` (newest first).
- [ ] **Step 2:** Run `npx vitest run`. Expected: all pass, snapshots unchanged (back to main's behaviour).
- [ ] **Step 3:** Keep the five revert commits as they are (no squash); this task's ledger line names them.

---

### Task 2: Resolved weapons carry `notes` and `items`, and every screen shows them

No data has `notes` yet, so nothing visible changes.

**Files:**

- Modify: `src/types.d.ts` (`notes?: string[]` on `CombatWeapon`, `RangedWeapon`, `WeaponProfile`, `MagicItem`, `MagicItem.ranged`, `MagicItem.runeMod`; `rules?: string[]` on `MagicItem`; `notes: string[]` and `items?: string[]` on `ResolvedWeapon` and `ResolvedShootingWeapon`)
- Modify: `src/parsers/weapons.js`, `src/parsers/profiles.js`, `src/parsers/runes.js` (copy `notes`; combine like `rules`)
- Modify: `src/shooting/views/shooting.js` (`weaponLine`), `src/combat/rules/weapon-rows.js` + `src/combat/views/weapon-lines.js` (row carries `notes`), `src/tools/army-list-sheet.js` (`weaponLines`, `weaponText`)
- Test: `src/test/weapon-notes.test.js` (create)

**Interfaces:**

- Produces: every resolved weapon has `notes: string[]` (`[]` when none) and, when runes are on it, `items: string[]` (rune names). A combat row has `notes: string[]` beside its existing `rules`.

- [ ] **Step 1: Write the failing tests** in `src/test/weapon-notes.test.js`:
  - `resolveShootingWeapons` with a test ruleset whose weapon has `notes: ["N."]` → `[0].notes` equals `["N."]`.
  - A polearm-style weapon with `profiles: [{ ..., notes: ["P."] }]` and `notes: ["W."]` → each row's `notes` is `["P.", "W."]` (Review Focus 3).
  - A `byArmy` override `{ rules: ["X"], notes: [] }` on a base with `notes: ["Base."]` → the army's weapon has `notes: []` (Review Focus 2).
  - Every resolved weapon of every fixture army (`src/test/fixtures/*.owb.json|*.bb.json`, loaded as `step-snapshots.test.js` does; walk `weapons`, `shootingWeapons`, `modelKit`, `detachments[*].weapons`) has `Array.isArray(w.notes)`.
  - A shooting line, a combat line and an army-list weapon line for a weapon with `notes: ["N."]` each contain the text `N.`.
- [ ] **Step 2:** Run `npx vitest run src/test/weapon-notes.test.js`. Expected: FAIL (`notes` undefined).
- [ ] **Step 3: Implement.** Resolvers copy `notes` wherever they copy `rules` (`?? []`), with the same combination rules (profile then weapon; `byArmy` spread replaces). Screens append `notes` after what they show for `rules` today: shooting adds them to the weapon line's text, combat to the row's notes, the army list to the weapon text. Joined with `" · "` where a screen joins.
- [ ] **Step 4:** Run `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** `refactor: weapons carry their notes to every screen`.

---

### Task 3: The weapons list states rules and notes

**Files:**

- Modify: `src/data/weapons.js` (every entry and profile), `src/parsers/weapons.js` (`resolveShootingWeapons`), `src/parsers/profiles.js` (`matchRiderWeapons`)
- Test: `src/test/weapon-data.test.js` (create)

**Interfaces:**

- Consumes: `notes` on resolved weapons (Task 2).
- Produces: `RANGED_WEAPONS` and `COMBAT_WEAPONS` whose `rules` are rule names only. `src/test/weapon-data.test.js` exports nothing but grows in Tasks 4–5.

- [ ] **Step 1: Write the failing tests** in `src/test/weapon-data.test.js`, `describe("weapon data")`, over every entry, profile and `byArmy` override of both tables:
  - every `rules` entry `r`: `findRule(normaliseRuleName(r))` is defined (message names the weapon and entry);
  - no `notes` entry `n` has `findRule(normaliseRuleName(n.replace(/\.$/, "")))` defined;
  - every weapon whose rules include Bombardment also has Indirect Fire.
- [ ] **Step 2:** Run `npx vitest run src/test/weapon-data.test.js`. Expected: FAIL, listing the ~134 mixed strings and every Bombardment weapon.
- [ ] **Step 3: Migrate.** A one-off script in the scratchpad (not committed) splits each `rules` string at `". "` / `", "` outside brackets: leading parts that are known rules stay in `rules`; the rest of the string becomes one `notes` entry, as written. Hand-check every entry the script changed; fix by hand those it can't (a rule written after a note, an unknown rule name that is a typo). Add `"Indirect Fire"` after each Bombardment. Shooting's Indirect Fire chip then comes from the data: delete `withImpliedRules` from `resolveShootingWeapons` (the army list keeps it until Task 6).
- [ ] **Step 4: Move the magic lance's note.** In `src/parsers/profiles.js` (`matchRiderWeapons`), the `chargeOnly` lance gets `notes: [...notes, "Charge turn only."]` instead of the string in `rules`. Test in `src/test/weapon-notes.test.js`: the lance row's `notes` contains `"Charge turn only."` and its `rules` doesn't; the Hand Weapon row's `notes` is `[]` (Review Focus 4).
- [ ] **Step 5: Pin Review Focus 5** in `src/test/weapon-notes.test.js`: two rows sharing `"Cumbersome"` with notes `["A."]` and `["B."]` → `splitWeaponRules` puts `Cumbersome` in `shared`; each weapon line shows only its own note.
- [ ] **Step 6:** Run `npx vitest run`. Expected: data and notes tests pass; step snapshots may fail. Apply the screen-change gate.
- [ ] **Step 7: Commit** (after approval and `-u`) `feat: the weapons list states its rules and notes`.

---

### Task 4: Magic weapons state rules and notes; their names open their item

**Files:**

- Modify: `src/data/magic-items/*.js` (every item with `type: "weapon"` and `s`, `profiles` or `ranged`: add `rules`, and `notes` when it has play text; profiles and `ranged` get their own)
- Modify: `src/parsers/weapons.js` (`resolveWeapons`, `resolveMagicShootingWeapons`), `src/parsers/profiles.js` (the two `rules: item.effect ? [item.effect] : []` sites): read `item.rules`/`item.notes`, never `effect`
- Modify: `src/shooting/views/shooting.js`: the weapon's name opens its magic item on every step, as combat's `ruleLinkFor` does
- Test: `src/test/weapon-data.test.js`, `src/test/weapon-notes.test.js`

**Interfaces:**

- Consumes: `src/test/weapon-data.test.js` (Task 3).

- [ ] **Step 1: Write the failing tests.**
  - `weapon-data.test.js`: every magic weapon (as above) has `rules`; its `rules` pass the known-rule check; its `notes` pass the not-a-rule check; none of its `notes` starts with its own S or AP (`/^S[+\d]|^AP /`) or ends with `" only."` naming an army (option A).
  - `weapon-notes.test.js`: the Frontier Axe resolves with `rules` `["Magical Attacks", "Multiple Wounds (2)", "Requires Two Hands"]` and `notes` `[]`; no resolved magic weapon's `rules` contains its item's `effect`.
  - Review Focus 1: render the shooting panel with no step info (`shootingView(army)` outside your Shoot step) for an army with a magic ranged weapon: its name is a `button[data-info="item:<name>"]`.
- [ ] **Step 2:** Run `npx vitest run src/test/weapon-data.test.js src/test/weapon-notes.test.js`. Expected: FAIL.
- [ ] **Step 3: Migrate and implement.** Write `rules`/`notes` for each magic weapon from its `effect` (script for a first pass, then by hand: option A drops S/AP restatements and "X only" list restrictions). Resolvers read the new fields. The shooting weapon name uses the same chip lookup as combat's `ruleLinkFor` for a magic weapon.
- [ ] **Step 4:** Run `npx vitest run`. Apply the screen-change gate (expected kind: a magic weapon's line shows chips and no effect prose).
- [ ] **Step 5: Commit** `feat: magic weapons state their rules; their names open the item`.

---

### Task 5: Runes add rules, notes and items

**Files:**

- Modify: `src/data/magic-items/dwarfs.js` (and any other rune data): `runeMod.rules` stays; a rune whose effect is play text gets `runeMod.notes` only if it changes how the weapon is used and isn't on its item sheet already, else nothing
- Modify: `src/parsers/runes.js` (`inscribe`, the thrown champion weapon)
- Test: `src/test/weapon-notes.test.js`

- [ ] **Step 1: Write the failing tests:** a hand weapon with Rune of Fury and Rune of Banishment → `rules` includes `"Magical Attacks"` and no entry starting `"Runes:"`; `items` equals `["Rune of Fury", "Rune of Banishment"]`; the combat line shows a chip for each item (opens `item:<name>`); a thrown Master Rune of Flight weapon's `rules` contains no `effect` text.
- [ ] **Step 2:** Run `npx vitest run src/test/weapon-notes.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** `inscribe` returns `rules` (Magical Attacks + each `runeMod.rules`, deduplicated), `notes` (base notes + each `runeMod.notes`) and `items` (each rune's label, `×n` kept in the chip's name). Screens draw `items` as item chips after the rule chips.
- [ ] **Step 4:** Run `npx vitest run`. Apply the screen-change gate.
- [ ] **Step 5: Commit** `feat: runes add rules and item chips, not text`.

---

### Task 6: Screens stop splitting rule text

**Files:**

- Modify: `src/utils/rules.js` (`weaponHasRule` → `hasWeaponRule(weapon, id)`: `(weapon?.rules ?? []).some((r) => findRule(normaliseRuleName(r))?.id === id)`; delete `withImpliedRules`), `src/shooting/rules/shooting.js` (`splitWeaponRules` compares `rules` entries as written; `isCumbersome`, `isBreath`), `src/shooting/views/shooting.js` (`weaponRules`: each `rules` entry a chip, `notes` the text; no regex), `src/parsers/profiles.js` (`withRuleFlags`: tags by `hasWeaponRule`; `rulesText` → the row keeps `rules` and `notes` arrays), `src/combat/rules/weapon-rows.js`, `src/combat/views/weapon-lines.js` (no split; notes join `" · "`), `src/core/rules/step-chips.js` (delete `splitRules`), `src/tools/army-list-sheet.js` (drop `withImpliedRules` and the 50-character filter), `src/parsers/mounts.js` (its `weaponHasRule` call), `src/types.d.ts` (drop `rulesText`)
- Test: `src/test/rule-fields.test.js` (`weaponHasRule` cases → `hasWeaponRule`, on clean rule names), `src/test/weapon-rules-guard.test.js` (create)

- [ ] **Step 1: Write the failing tests:**
  - `weapon-rules-guard.test.js`: no file under `src/` outside `src/test/` contains `weaponHasRule`, `withImpliedRules`, `splitRules` or `rulesText`.
  - `rule-fields.test.js`: `hasWeaponRule({ rules: ["Armour Bane (1)"] }, "armour bane")` is true; `hasWeaponRule({ rules: ["Quick Shot"] }, "cumbersome")` is false; `hasWeaponRule(null, "cumbersome")` is false.
  - A combat weapon with `notes: ["A.", "B."]` shows the note text `A. · B.`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3: Implement** per the file list. Magical and Poisoned Attacks tags come from `hasWeaponRule`; the combat line's chips are the other `rules` entries (Extra Attacks left out when its A shows it, as today).
- [ ] **Step 4:** Run `npx vitest run`. Apply the screen-change gate (expected kind: combat notes join with `" · "`).
- [ ] **Step 5: Commit** `refactor: screens show weapon rules and notes as the data gives them`.

---

## After the last task

- Run `npm run compare:rules` only if `~/tow-rules/` exists (it doesn't in the cloud session: say so).
- Mark `docs/superpowers/specs/2026-12-16-weapon-rule-objects-design.md` and its plan as superseded in their first line.
