# Structured weapon rules

Supersedes `2026-12-16-weapon-rule-objects-design.md` (a runtime parser for
rule strings). That approach guessed at meaning the data didn't state, and the
shooting panel and combat card guessed differently, so one parse could not
serve both without changing one of them.

## Intent

The data files are the source of truth. Today a weapon's rules are written as
prose ("Ponderous. D3+1 hits on successful To Hit."), and a magic weapon's
rules are its whole effect sentence, so every screen parses strings and each
parses them its own way. This change makes the data say what it means: which
entries are rules, which are notes. Screens then show the data; nothing parses
it.

Success: no code splits or pattern-matches a weapon's rule text; the shooting
panel, combat card and army list show the same rules and notes for the same
weapon; a typo in a rule name fails a test instead of quietly becoming a note.

## Goals

- Every weapon in the data has `rules` (rule names only) and `notes` (plain
  text), as separate fields.
- Every magic weapon (combat and ranged, and each of its profiles) has its own
  `rules` and `notes`, next to its unchanged `effect`.
- Runes add to a weapon's `rules` and `notes` instead of building strings.
- Every screen shows `rules` as chips that open the rule, and `notes` as text.
- No full magic item text is lost: it stays in `effect`, shown on the item
  sheet, which a magic weapon's name opens on every screen.

## Non-goals

- A unit's `specialRules` and a mount's `rules` (lists of rule names already).
- What the item sheet shows: `effect` is unchanged.
- New rules content. Notes are the existing text, split, not rewritten, except
  where the copy check requires our own words.

## Anti-goals

- Any reader that splits, regex-matches or substring-searches weapon rule text.
- A second place that decides what a rule string means (the old parser, a
  per-screen split).
- A rule name the app doesn't know, silently shown as text.

## The data

```js
// src/data/weapons.js
"grenade launching blunderbuss": {
  rules: ["Cumbersome", "Ponderous"],
  notes: ["D3+1 hits on successful To Hit."],
}
// a magic weapon (src/data/magic-items/*.js): effect stays for the item sheet
{
  name: "Frontier Axe",
  effect: "S+2, AP -3. Magical Attacks, Multiple Wounds (2), Requires Two Hands. Bretonnian Exiles only.",
  s: "S+2", ap: "-3",
  rules: ["Magical Attacks", "Multiple Wounds (2)", "Requires Two Hands"],
}
```

- `rules: string[]`: each entry is exactly one rule name, with its parameter if
  it has one ("Armour Bane (1)", "Bombardment (3\" blast)"). Order as today.
- `notes?: string[]`: each entry is text as it is shown, full stop included.
  Absent when empty.
- Magic weapons follow **option A** (chosen): `rules` and `notes` hold only
  what matters during a game. Strength and AP already shown in the weapon's
  cells, and who may take the item ("Bretonnian Exiles only"), are left out:
  they stay in `effect`. Text that changes play ("Can only be used during a
  turn in which the wielder charged") is a note.
- Indirect Fire is written in the data on every Bombardment weapon, like any
  other rule (no rule is implied in code).
- Rune data: `runeMod.rules` stays rule names; a rune whose effect isn't a
  rule gets `runeMod.notes` (or the note is its item's name, shown as a chip
  that opens its sheet — builder's call, see below).

## Data tests (one file, over every weapon, magic weapon, profile and rune)

1. Every `rules` entry is a known rule: `findRule(normaliseRuleName(entry))`
   finds it.
2. No `notes` entry is exactly a known rule name (it belongs in `rules`).
3. Every weapon with Bombardment has Indirect Fire.
4. Every magic item that is a weapon (has `s`, `profiles` or `ranged`) has
   `rules`.

## Readers

All read `rules` and `notes` as given:

- Resolving weapons (`src/parsers/weapons.js`, `profiles.js`, `runes.js`):
  copy `rules` and `notes` from the data (a `byArmy` override may replace
  either); never `[mi.effect]`. Runes append to both. A note the code adds
  today (a magic lance's "Charge turn only.") goes into `notes`.
- Shooting panel: rules → chips (shared ones with the unit's name, as today),
  notes → text. A magic weapon's name opens its item sheet on every step, as
  combat's does.
- Combat card: rules → chips; Magical and Poisoned Attacks → tags, found by
  name in `rules`; notes → text.
- Army list sheet, rules-at-step, Cumbersome / Breath Weapon / war-machine
  checks: by name in `rules`.
- Removed: `weaponHasRule` (becomes a plain lookup in `rules`),
  `withImpliedRules`, `splitRules`, `splitWeaponRules`' string matching,
  `rulesText`, the army list's 50-character filter, the old parser.

Notes on any screen join with " · ".

## Visible changes (expected, to be listed before commit)

Shooting and combat agree by construction, so wherever they disagree today one
changes. Expected kinds:

- A magic weapon's line shows its rules as chips and no effect prose (the
  effect is on its item sheet, opened by its name).
- Rules written after a note become chips on the shooting panel too.
- Combat notes keep their full stop and join with " · " (were ", ").

The builder runs the step snapshots before and after, diffs the screen text,
and lists every change by kind for approval. Changes outside these kinds are
bugs.

## Approaches considered

1. **Separate `rules` and `notes` fields (chosen).** Explicit; a typo in a
   rule name fails a data test.
2. **One `rules` list, where entries that aren't rule names are notes.** Less
   data churn, but a typo silently becomes a note: the problem this fixes.
3. **Keep prose, parse once at load (the superseded spec).** No data change,
   but the parse must guess, and the screens' guesses differ.

## Constraints

- The rules check's copy check reads every added line: a note moved or split
  must not carry a 12-word run from the rules snapshot. Reword in our own
  words where it does.
- Old saved armies are parsed again on load, so no migration of stored data.
- Each step ends green on `npx vitest run`, `npm run typecheck`, `npx eslint`
  and `npx prettier --check .`; snapshot updates (`-u`) only after the screen
  diff is approved.

## Branch

Work continues on `claude/funny-keller-02i8ax`. The superseded parser work
(commits `921c9cd`..`080628a`) is reverted with `git revert`, not rewritten,
keeping its "every weapon on every fixture army" tests where they still apply.

## Left to the builder

- The migration script (one-off, not committed) that splits strings, and the
  hand pass for what it can't split.
- Rune notes: `runeMod.notes`, or the rune's name as an item chip.
- Task order. A sensible one: data shape + data tests + migration; readers
  one screen at a time; delete the old helpers last, with a guard test.
- Calls made in this spec, to check: Indirect Fire written in data; notes join
  with " · "; the shooting weapon name opens its magic item.
