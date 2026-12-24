# Spell Numbers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A friendly spell in effect changes the numbers on the unit card, and marks them.

**Architecture:** Data says what each spell changes. A pure rule (`src/combat/rules/spell-mods.js`) turns the spells on a card into one set of changes and applies it to the finished card. The views draw rows from the card before and after, and show the old and new value of each cell that differs, so no view knows about spells.

**Tech Stack:** JavaScript ES modules with JSDoc types, Vitest, Playwright, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-24-spell-numbers-design.md`

## Global Constraints

- Only the 14 spells in the spec's table. Any other spell stays text.
- No code outside `src/data/` names a spell.
- `combat/rules/` imports core, data, parsers, utils and state only (`layers.test.js`).
- At most 4 parameters and 70 lines a function; no import circles.
- Rules text is paraphrased, never copied.
- With no spell in effect, every card is as it was: step snapshots don't change.

## Review Focus

- An ability with a spell's name (the Dark Elf draft's "Fury of Khaine"): changes no number. Task 2.
- Attacks that aren't a plain number ("2+1", "D6+1", "?"): "3+1", "D6+1+1", "?". Task 2.
- The caster of a Remains in Play spell is marked Slain: numbers return to normal, and undoing it brings them back. Task 1.
- A characteristic already over the limit (T8 with Fleshy Abundance): stays 8. Task 2.
- A game saved with a spell in effect before this change: its numbers change, because effects are looked up by name. Task 2.

---

### Task 1: The data, and spells that end with their caster

**Files:**

- Modify: `src/data/spell-effects.js`, `src/data/types.d.ts`, `src/core/rules/effects.js`, `src/combat/views/card-context.js` (where it fills `ctx.effects`)
- Test: `src/test/effects.test.js`, `src/test/spell-changes.test.js` (new)

**Interfaces:**

- Produces: `interface SpellChange { s?: number; a?: number; i?: number; t?: number; ap?: number; max?: number; ward?: string; regen?: string; notMonster?: true }` in `src/data/types.d.ts`. `notMonster`: no change to a model on a big mount. `ap` is negative (-1 is 1 better). `max` is 10 when left out.
- Produces: `spellChange(name: string): SpellChange | null` in `src/data/spell-effects.js`.
- Produces: `effectsInPlay(army, game): ActiveEffect[]` in `src/core/rules/effects.js`: `activeEffects(game)` without spells whose `until` is `"dispelled"` and whose owner is slain (`casualtiesOf(owner, {}, game).destroyed`).

- [ ] **Step 1: Check Portent of Warding** in the Lizardmen draft (link in `CLAUDE.md`): a 6+ Ward save. If it differs, correct the spec's table first.
- [ ] **Step 2: Write the failing tests**

```js
// spell-changes.test.js
it.each([
  ["Daemonic Vessel", { s: 1, a: 1, ap: -1 }],
  ["The Lady's Wrath", { s: 1, ap: -1 }],
  ["Daemonic Vigour", { t: 1, i: 1 }],
  ["Fleshy Abundance (Nurgle)", { t: 1, max: 7, notMonster: true }],
  ["Fury of Khaine", { a: 1 }],
  ["Evil Sun Shinin'", { ap: -1 }],
  ["Oaken Shield", { ward: "5+" }],
  ["Earthen Ramparts", { ward: "5+" }],
  ["Shield of Saphery", { ward: "5+" }],
  ["Great Bastion", { ward: "6+" }],
  ["Light of Protection", { ward: "6+" }],
  ["Portent of Warding", { ward: "6+" }],
  ["Rapid Regeneration", { regen: "5+" }],
  ["Ariel's Blessing", { regen: "5+" }],
])("%s", (name, change) => expect(spellChange(name)).toEqual(change));

it("a spell that depends on its roll, or changes no number, has none", () => {
  for (const n of [
    "Toothcracker",
    "Trollguts",
    "Glittering Robe",
    "Battle Lust",
  ])
    expect(spellChange(n)).toBeNull();
});
```

In `effects.test.js`, with a caster and a `"dispelled"` spell: in `effectsInPlay`; not once the caster is slain; back when that is undone. A `"turn"` spell stays when its caster is slain.

- [ ] **Step 3: Run them.** `npx vitest run src/test/spell-changes.test.js src/test/effects.test.js` Expected: FAIL, `spellChange` and `effectsInPlay` aren't exported.
- [ ] **Step 4: Implement** the type, the data, both functions, and use `effectsInPlay` in `cardContext`. Reword Battle Lust's short effect: `"End of turn: friendly unit gains Hatred (all) + Frenzy (+1 A if it charged: riders and crew, not mounts or beasts)."`
- [ ] **Step 5: Run them again.** Expected: PASS.
- [ ] **Step 6: Commit** `feat(magic): what each spell changes, and Remains in Play ends with its caster`

### Task 2: The sums

**Files:**

- Create: `src/combat/rules/spell-mods.js`
- Modify: `src/combat/rules/combat-data.js` (`joinedCharacterProfile`, `cardBasics`, `buildCombatEntries`), `src/combat/rules/your-units-data.js`, `src/combat/types.d.ts`, `src/combat/views/combat-card.js` (`charRow`)
- Test: `src/test/spell-mods.test.js` (new)

**Interfaces:**

- Consumes: `spellChange`, `SpellChange`, `effectsInPlay` (Task 1); `onWholeUnit` (`core/rules/effects.js`).
- Produces: `raise(value: string, by: number, max: number): string`
- Produces: `betterSave(own: string | null, gained: string | undefined): string | null`
- Produces: `spellMods(effects: ActiveEffect[], ids: { own: string, group: string[] }): SpellChange[]`. The changes on one model or unit: spells only, each name once, where the effect is on `own`, or on anyone in `group` when `onWholeUnit(e)`. For a joined character, `group` includes its unit, and an effect on that unit counts too.
- Produces: `withSpells(card: CombatCard, effects: ActiveEffect[]): CombatCard`. A new card; the one passed in isn't changed. It gains `before: CombatCard`, only when something changed.
- Produces: `defencesWithSpells(d: { t, ward, regen }, mods: SpellChange[])`: the same three fields, and `was: { t?: string, ward?: string | null, regen?: string | null }`.
- Produces: `JoinedCharacterProfile.apMod: number`. It replaces `charRow`'s `apMod` parameter, so a spell on one character alone doesn't change the unit's AP.

- [ ] **Step 1: Write the failing tests**

```js
it.each([
  ["4", 1, 10, "5"],
  ["10", 1, 10, "10"],
  ["7", 1, 7, "7"],
  ["8", 1, 7, "8"],
  ["2+1", 1, 10, "3+1"],
  ["D6+1", 1, 10, "D6+1+1"],
  ["2D3", 1, 10, "2D3+1"],
  ["?", 1, 10, "?"],
  ["-", 1, 10, "-"],
])("raise(%s, %i, max %i) is %s", (v, by, max, want) =>
  expect(raise(v, by, max)).toBe(want),
);

it.each([
  [null, "5+", "5+"],
  ["6+", "5+", "5+"],
  ["4+", "5+", "4+"],
  ["6+ (5+ vs S5+)", "6+", "6+ (5+ vs S5+)"],
  ["6+ (5+ vs S5+)", "5+", "5+"],
  ["5+", undefined, "5+"],
  [null, undefined, null],
])("betterSave(%s, %s) is %s", (own, gained, want) =>
  expect(betterSave(own, gained)).toBe(want),
);
```

Then one test each, on real cards from `buildCombatEntries`. The first uses `hordes-of-chaos`: Chaos Warriors, great weapon S6 AP-2, joined by the Cult Magister, with Daemonic Vessel cast on him.

| Test                                                                             | Expects                                                                      |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Vessel on the caster                                                             | Warriors A2, great weapon S7 AP-3, Champion A3; Magister's dagger A3 S5 AP-2 |
| the same spell from two casters                                                  | the same numbers as from one                                                 |
| Vessel and Daemonic Vigour                                                       | both applied; I5 and T5                                                      |
| an ability named "Fury of Khaine"                                                | nothing changed, no `before`                                                 |
| a spell on a joined character alone                                              | the unit's numbers unchanged                                                 |
| a cavalry unit                                                                   | rider's and steed's S and A both +1                                          |
| Fleshy Abundance on foot, then on a character on a ridden monster (`isBigMount`) | T +1; then T unchanged                                                       |
| a weapon with its own Strength                                                   | its S unchanged                                                              |
| `impactS`, `stompS`, `impactHits`, `stomp`                                       | unchanged                                                                    |
| Daemonic Vigour on one unit                                                      | `iNum` +1, and the cards sorted by it                                        |
| Oaken Shield, on `buildDefensiveStatsEntries`                                    | Ward 5+ for the unit and the character, `was.ward` its old Ward, or null     |
| no effects                                                                       | the card deep-equals today's                                                 |

- [ ] **Step 2: Run them.** `npx vitest run src/test/spell-mods.test.js` Expected: FAIL, no such module.
- [ ] **Step 3: Implement.** Change `s`, `a` and `i` on every fighter, joined character (its mount and crew too) and detachment before the rows are built, so `mergeStrength` leaves fixed-Strength weapons alone. A null value stays null. Add `ap` to `apMod`. Raise `iNum` with `i`, before `buildCombatEntries` sorts.
- [ ] **Step 4: Run them, and the suites that use the rows.** `npx vitest run src/test/spell-mods.test.js src/test/combat-data.test.js src/test/shared-weapons.test.js src/test/weapon-notes.test.js src/test/counted-kit.test.js src/test/chaos-rewards.test.js src/test/layers.test.js` Expected: PASS.
- [ ] **Step 5: Commit** `feat(combat): spells change a card's numbers`

### Task 3: The mark

**Files:**

- Modify: `src/combat/rules/weapon-rows.js`, `src/combat/views/weapon-lines.js`, `src/combat/views/defence.js`, `src/combat/views/combat-card.js`, `src/combat/views/your-units.js`, `src/widgets/blocks.js`, `src/widgets/types.d.ts`
- Test: `src/test/spell-numbers-view.test.js` (new)

**Interfaces:**

- Consumes: `card.before`, `was` (Task 2).
- Produces: `markChanged(rows: WeaponRow[], before: WeaponRow[]): WeaponRow[]`. Each row gains `was: { i?: string, a?: string, s?: string, ap?: string }`: the old value of each cell that differs from the same row before.
- Produces: `was?: string` on a `WeaponLine` cell, and `changedValue(was: string | null, now: string): string` in `src/widgets/blocks.js`, which every changed number is drawn with: `was` in `<s aria-hidden="true">`, faded; a small `▸`, also `aria-hidden`; `now` in `<span data-changed>`, `font-bold text-wh-ward`; then `<span class="sr-only">, was 2</span>`. A null `was` draws `now` alone.
- The letters stay outside it: `A`, then `2` struck, `▸`, `3`. An AP of "-" becomes "-" struck, `▸`, then `AP-1`.
- `defenceBadges` and both defence lines take Task 2's `was` and use `changedValue`.

- [ ] **Step 1: Write the failing tests**, on the rendered Chaos Warriors card:
  - with Daemonic Vessel, the `[data-changed]` texts in the unit's own part are `["3", "2", "7", "-3"]`, and the `<s>` texts `["2", "1", "6", "-2"]`;
  - a screen reader gets "3, was 2";
  - Champion and Warriors still share one weapon line: `was` is left out of `weaponsKey`;
  - with Oaken Shield, Ward:5+ is marked on the Combat and Your Units panels;
  - after a tap on the spell's ✕, no `[data-changed]`, and S6 is back;
  - with no spell, no `[data-changed]` anywhere.
- [ ] **Step 2: Run them.** `npx vitest run src/test/spell-numbers-view.test.js` Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above.
- [ ] **Step 4: Run every check.** Both unit shards, `npx tsc -p .`, `npx tsc -p tsconfig.tests.json`, `npx eslint src`, `npx prettier --check .`, and the browser suite with `--trace off`. Expected: all pass, and `git diff --stat src/test/__snapshots__` is empty.
- [ ] **Step 5: Look at it** at 390 px wide: Chaos Warriors with Daemonic Vessel, a cavalry unit, a ridden monster. Nothing is cut off. A long weapon name may wrap. Look at it in greyscale too: each change still shows.
- [ ] **Step 6: Commit** `feat(combat): mark the numbers a spell changed`

## Later, not in this plan

- The six spells that depend on the roll: the player picks the result.
- Enemy hexes: they need a way to record the opponent's spells.
- Movement (Daemonic Vigour's +1 M) and shooting weapons' AP (Evil Sun Shinin').
