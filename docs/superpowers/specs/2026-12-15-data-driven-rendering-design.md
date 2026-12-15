# Data drives the screens

## Why

When the game changes (a new rule, item, army or rules table), the change
should go in `src/data/` and the code that draws the screens should stay as
it is. Render code is the part that should change least: it knows how to
show things, never which rule or item it is showing.

The Stone Thrower Misfire table (5.30.0) nearly worked that way: one data
entry plus a field on four weapons. Magic Resistance (5.30.0) and the spell
limit (5.33.0) did not: each needed code that names items and rules.

This continues the rule already in place: rules are fields on data entries,
read generically, with no special cases in code.

## Goals

1. **No rule or item names in code where a field would do.** A behaviour
   that more than one rule or item shares is a field on each entry, and code
   reads the field.
2. **No behaviour read from rules text.** Code never regex-searches an
   `effect` or rule string to decide what something does; the entry says it
   in a field.
3. **One shared rules-table renderer.** Every rules table (D6 or 2D6 roll,
   result, effect) is data, drawn by one function.
4. **Each turn step declares its panels.** `phases.js` says which panels a
   step shows and when; `game.js` stops keeping its own step lists.
5. **One place works out each derived value.** A unit's defences, its troop
   type's name and properties: each computed once and shared.

## Non-goals

- Moving screens to generic widgets. That is the follow-on plan, written
  once this work is done (see Follow-on).
- Splitting large files for size alone. A file shrinks when its name lists
  and special cases move out, not by being cut up.
- Tidying CSS classes or HTML structure.

## Anti-goals (failure even if it works)

- **Anything a player sees changes.** This is a refactor: every screen looks
  and behaves as before. A bug found on the way gets its own fix and its
  own test, called out in that PR.
  One deliberate exception: the Misfire and Miscast tables differ today
  only in small styling (row borders, the first column's width and
  colour). The shared table gives them one look: the Miscast table's, in
  the phase's colour. _(my call)_
- **A big-bang rewrite.** Every step ships as its own PR that passes all
  checks and could be the last.
- **Fields that rename the rules.** A field says what a rule does
  (`causesFear`), not a new name for it.

## Constraints

- Plain JS with JSDoc types, checked by tsc: every new field goes in
  `src/types.d.ts`.
- TDD: each change starts from a test that pins the current behaviour or the
  new field. The 1660 unit and 27 e2e tests are the safety net and stay green.
- Main is protected (PR, then test, e2e, rules and Workers Builds checks).
  The rules check compares `src/data/` with the rules snapshot. New fields
  on entries must not trip it; the first PR that adds one confirms this.
- No saved-state change, so no `STORAGE_VERSION` bump. If one turns out to be
  needed, bump it; no fallback for old saves.
- No release unless asked.

## What counts as a name check, and what stays

- **Moves to data:** a list of names that share a behaviour
  (`REROLL_ONES_ITEMS`), a name checked to mean a behaviour another rule
  also has (Magical Attacks, the Grail Vow), and any regex on rules text.
- **Stays:** a check of a rule for its own effect, where no other entry
  shares it, behind `hasRule`. Example: Horde's own rank rules.
- **Stays, in one place:** tables keyed by a category, not a name: troop type
  and item type. These move to one data table each (Workstream 2).

### The ratchet

A test, `src/test/data-driven.test.js`, scans the code outside `src/data/`
and fails on:

- a `hasRule(…, "literal")` whose literal isn't on its allow-list
- a regex test of `effect` text

The allow-list starts as today's list and only shrinks: each PR in this plan
removes entries from it, and a new name check needs a deliberate addition
that a reviewer will see.

## Workstreams, in order

Each is one or more PRs, merged when the checks pass.

### 1. The safety net, the ratchet and the shared rules table

- **The safety net, first.** A snapshot test renders every step of the turn
  (yours and the opponent's) for a handful of fixture armies, covering
  Bretonnia, a magic-heavy army, war machines, and monsters with
  characters. It records the HTML. Each later PR must leave the snapshots
  unchanged, or show and explain each change in its description. This is
  how "nothing a player sees changes" is checked, more thoroughly than
  screenshots. _(my call)_
- Add the ratchet test, with today's allow-list.
- **Every rules table has one shape and one renderer.** Today there are
  three shapes and four renderers for the same thing (a roll, a result,
  an effect):
  - About 15 special-rule tables are a `table` on a rule's phase entry:
    Giant Attacks, Bonegrinder Giant Attacks, and others for Beastmen,
    Warriors of Chaos, Tomb Kings, Wood Elves, Dwarfs, Grand Cathay and
    the supplements. They are drawn by `special-rules-context.js` and by
    `tableHtml` in `chips.js`.
  - The Misfire tables (`MISFIRE_TABLES` in `weapons.js`) are drawn by
    `shooting.js`.
  - The Miscast and Disastrous Miscast tables are written into the code
    in `context/miscast.js`, with their own renderer.
- **One shape:** `{ name?, dice: "D6" | "2D6" | …, rows: [{ roll, result,
effect? }] }`. A table stays where it belongs: a special rule's table on
  that rule, and the Misfire tables in `weapons.js`, shared by the weapons
  that name them. The Miscast tables move from code into `src/data/`.
  _(my call)_
- **One renderer,** `renderRulesTable(table, { tint })` in
  `src/context/rules-table.js`. Special rules, chips, misfires and miscasts
  all call it.
- The builder checks the remaining `<table>`s (scenario and so on) against
  this shape. The scoring and army-list tables are not rules tables.

### 2. One table per category, one function per derived value

- **Troop types:** `src/data/troop-types.js`, one entry per type (`HC`,
  `MCr`…) holding its name, Unit Strength per model, cavalry, monster or
  chariot group, and so on. It replaces `TROOP_TYPE_NAMES`,
  `TROOP_STRENGTH_PER_MODEL`, `TROOP_GROUPS`, `CAVALRY_TROOP_TYPES`,
  `MONSTER_TYPES` and the copy in `utils/ranks.js`.
- **Item types:** `ITEM_ICONS` and the item-type headings in
  `context/items.js` become one item-type table.
- **Defences:** `defenceOf(unit, joined)` returns T, W, armour save, ward,
  regeneration and Magic Resistance (the best of anyone living in the unit).
  The combat cards and the defence table both use it.
- **Magic Resistance** comes from an `mr` field on rules and mounts, as it
  already does on items, not from parsing "Magic Resistance (-2)" out of a
  name.

### 3. Names to fields

Proposed fields. The builder may name them better; the test is that each
says what the entry does.

| Today                                                                      | Becomes                                                               |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `hasRule` "fear", "terror", "immune to psychology" (`charge.js`)           | `causesFear`, `causesTerror`, `immuneToPsychology` on those rules     |
| "magical attacks" or "the grail vow"; `effect.includes("Magical Attacks")` | `magicalAttacks: true` on the rule and item (or `grantsRules`)        |
| `COMBAT_VOWS` (`profiles.js`)                                              | a field on the vow rules                                              |
| `MOUNT_CHARGE_RULES` (`profiles.js`)                                       | a field on Counter Charge, Furious Charge and First Charge            |
| `REROLL_ONES_RULES`, `REROLL_ONES_ITEMS` (`flee.js`)                       | `fleeRerollOnes: true` on Finest Warhorses and Da Banner of Da Nomadz |
| `MUST_NOT_MISS`, `RULE_TINTS`, `RULE_ICONS` (`chips.js`)                   | `icon`, `tint` and `mustNotMiss` on the rules                         |
| `/\bImpetuous\b/` on item effects (`charge.js`)                            | `grantsRules: ["Impetuous"]` on the item                              |
| `/bound spell/i` on item effects (`items.js`)                              | the existing `boundSpell` field                                       |
| `/charge turn only/i` on weapon rules (`resolve.js`)                       | the existing `chargeOnly` field                                       |
| skirmishers, close order or open order (`characters.js`)                   | `formationsOf`                                                        |
| blessing checks (`blessing.js`)                                            | fields on Blessings of the Lady, the Grail Vow and Warriors of Faith  |
| `EXTRA_SPELL_ITEMS` (`resolve.js`)                                         | a `spells` field on items and rules (see 5)                           |

Weapon rules are strings on the weapon ("Cumbersome", "Breath Weapon…").
Checking them goes through one helper, `weaponHasRule(w, id)`, which
matches the way `hasRule` does.

### 4. Steps declare their panels

- Each step in `phases.js` gains:
  - `chips: true` (replaces `CHIP_STEPS`)
  - `panels: [{ id, when? }]`, which replaces `PHASE_RENDERERS`,
    `PHASE_CASTER_RENDERERS` and the `if (subPhase.id === …)` chain in
    `game.js`
- `when` is data, for example `{ unitsWith: "rallyingCry" }`: a field name
  on a unit's rules. A step shows its panel only if some unit has a rule
  with that field.
- A panel registry, `src/context/panels.js`, maps each `id` to the existing
  render function. The render code is unchanged; only the wiring moves.
- Whether a step has anything to show (`hasReserveMove`,
  `hasCommandContent`) is worked out from its panels' `when`s, not written
  per step.

### 5. The spell screen from one description

- Today the screen picks one of three drawing paths by item: Familiars, the
  Wizarding Hat or the Cursed Coven.
- Instead, `deriveSpellSelectionMode` reads `spells` fields on items and
  rules, for example `{ extra: 1 }`, `{ lores: "any", count: 1 }` or
  `{ signature: 2 }`. It returns one description: which lores, how many
  spells, how many signatures, a badge.
- The screen draws that description by one path.
- This is last because it is the biggest and depends on 3.

## Done when

- The ratchet's allow-list has only rules checked for their own effect, each
  with a comment saying why.
- No regex on effect text outside `src/data/`.
- `game.js` has no step ids in it.
- All tests pass, and the step snapshots from Workstream 1 are unchanged,
  apart from the changes each PR explained.

## Follow-on: widgets

Once this is done, a separate design and plan moves screens to a few
generic widgets: a rules table, a stat line, a chip list and a choose-N
list. Data describes which widgets a step shows. Written after this work
lands, from what it teaches.

## Left to the builder

- Exact field names. Each one says what the entry does.
- Whether Terror's field implies `causesFear` or Terror lists both.
- Which of the other `<table>`s are rules tables.
- How to split each workstream into PRs, keeping each one shippable.
