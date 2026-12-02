# Big-base characters in a unit's ranks: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A joined Cauldron of Blood, Screaming Bell or Plague Furnace fills a 3 × 4 block in the centre of its unit's front ranks. The block counts toward ranks and Rank Bonus, and the Formations screen draws it. The draft Bell and Furnace may join their units.

**Architecture:** The mount profiles get a `footprint` (and, for the draft Skaven mounts, `joins`). The resolved `Mount` carries them. `utils/ranks.js` gains block-aware rank maths. `formationOf` finds the block on a joined character's mount, and `unit-assignment.js` draws it. `joinBlockers` lets a mount's `joins` units through.

**Tech Stack:** Vanilla JS with JSDoc, checked by `tsc` (strict), and Vitest (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-02-big-base-in-ranks-design.md`

> **Revised after Task 4 (FAQ v1.5.3):** the block's places don't count toward ranks. `blockRanks` counts a rank by its own rank and file, and the bonus is +1 for each such rank behind the first. Big bases only join units of Unit Strength 10+. The tests in `big-base-ranks.test.js` hold the revised values; the values in Task 3 below are the originals.

## Global Constraints

- The footprint is exactly `{ files: 3, ranks: 4 }` for all three mounts.
- The block lives in ranks 1–4 only. Casualties come off the rank and file only.
- The block's places count as models for each rank and the Rank Bonus.
- The width can't go below 3 (`footprint.files`) while the block is in the unit.
- Summary copy: `"<mount name> fills 12 places"` (12 = files × ranks).
- Joining: the draft Bell may join `clanrats` and `stormvermin`; the draft Furnace may join `plague-monks`. The v1.5 Bell and Furnace are unchanged.
- `npm run typecheck`, `npx eslint .` and `npx vitest run` pass after every task. The pre-commit hook runs them.

## Review Focus

1. **Stored width narrower than the block** (the unit was set 2 wide before the Cauldron joined): the width is treated as 3, not 2. This is tested in Task 3.
2. **Fewer models than the block's ranks** (10 Witch Elves, 5 wide): ranks 1–4 each hold 2 models plus 3 block places (5 each), and +2 is claimed. This is tested in Task 3.
3. **Casualties in game** (combat card, not `atStart`): the models drop and the block stays. This is tested in Task 3.
4. **The character leaves the unit:** no block, and the maths is identical to today. This is tested in Task 3 (no joined → same as `rankBonus`).
5. **The width stepper at 3 with a block:** "Narrower" does nothing. This is tested in Task 4.

---

### Task 1: Footprint and joins on the mount data

**Files:**

- Modify: `src/types.d.ts`:
  - `UnitProfile` (around line 330): add `footprint?: Footprint` and `joins?: string[]`;
  - `Mount` (line 618): add `footprint: Footprint | null` and `mayJoin: string[]`;
  - new `export interface Footprint { files: number; ranks: number }`.
- Modify: `src/parsers/resolve.js`, in `findMount`'s return (around line 440): `footprint: profile.footprint ?? null` and `mayJoin: profile.joins ?? []`.
- Modify data: add `footprint: { files: 3, ranks: 4 }` to the first profile (the vehicle body) of:
  - `src/data/units/dark-elves.js`: `cauldron-of-blood` (in its `stats[0]`) and `cauldron-of-blood-mount` (`[0]`);
  - `src/data/supplements/de-renegade.js`: `cauldron-of-blood-renegade` (`[0]`);
  - `src/data/units/skaven.js`: `screaming-bell` and `plague-furnace`;
  - `src/data/supplements/sk-renegade.js`: `screaming-bell-renegade` and `plague-furnace-renegade`.

  Also add `joins: ["clanrats", "stormvermin"]` to `screaming-bell-renegade`'s body profile, and `joins: ["plague-monks"]` to `plague-furnace-renegade`'s.

- Test: `src/test/big-base-ranks.test.js` (new)

**Interfaces:**

- Produces: `Mount.footprint: { files: number, ranks: number } | null` and `Mount.mayJoin: string[]`.

- [ ] **Step 1: Write the failing test** `describe("big-base mounts")`:
  - `it.each` over `["Cauldron of Blood", "de-renegade", "v1.5"]`, `["Cauldron of Blood {renegade}", "de-renegade", "v1.5.2.2"]`, `["Screaming Bell", "sk-renegade", "v1.5"]`, `["Screaming Bell {renegade}", "sk-renegade", "v1.5.2.2"]`, `["Plague Furnace", "sk-renegade", "v1.5"]` and `["Plague Furnace {renegade}", "sk-renegade", "v1.5.2.2"]`.
  - Each case: `findMount(name, getRuleset(comp, version))?.footprint` equals `{ files: 3, ranks: 4 }`.
  - Also assert:
    - `findMount("Screaming Bell {renegade}", getRuleset("sk-renegade", "v1.5.2.2"))?.mayJoin` equals `["clanrats", "stormvermin"]`;
    - the Furnace's equals `["plague-monks"]`;
    - `findMount("Dark Pegasus", getRuleset("de-renegade", "v1.5"))?.footprint` is `null`.
- [ ] **Step 2: Run** `npx vitest run src/test/big-base-ranks.test.js`. Expected: FAIL (`footprint` is undefined).
- [ ] **Step 3: Implement** the type, `findMount` and data changes listed above. If `findMount` isn't exported, check what the existing tests import (`supplement-versions.test.js` uses `findMount`).
- [ ] **Step 4: Run** the same file. Expected: PASS. Then run `npm run typecheck`. Expected: no output.
- [ ] **Step 5: Commit:** `Footprint and joins on the Cauldron, Bell and Furnace mounts`.

### Task 2: The draft Bell and Furnace may join their units

**Files:**

- Modify: `src/utils/characters.js`, `joinBlockers` (line 126): after the `charJoin … mayJoin` early return, add one more: `if (char.mount?.mayJoin?.some(unitIs)) return [];`.
- Test: `src/test/big-base-ranks.test.js`

**Interfaces:**

- Consumes: `Mount.mayJoin` (Task 1).

- [ ] **Step 1: Write the failing tests** `describe("Pushed Into Battle: who the Bell and Furnace join")`:
  - Build the units with `testUnit` from `./typed.js`:
    - a Grey Seer, `id: "grey-seer.1"`, troopType `["RI"]`, whose `mount` is `findMount("Screaming Bell {renegade}", draft)`;
    - units with ids `clanrats.1`, `stormvermin.1` and `plague-monks.1`, each troopType `["RI"]`, `specialRules` resolved from `"Close Order"`.
  - Draft Bell: `joinBlockers(seer, clanrats)` and `joinBlockers(seer, stormvermin)` equal `[]`; `joinBlockers(seer, monks)` is not `[]`.
  - Draft Furnace (a Plague Priest on `"Plague Furnace {renegade}"`): `[]` with the monks, not `[]` with the clanrats.
  - v1.5 Bell (`findMount("Screaming Bell", v15)`): not `[]` with the clanrats.
- [ ] **Step 2: Run.** Expected: the draft cases FAIL with `["Lumbering"]`.
- [ ] **Step 3: Implement** the early return.
- [ ] **Step 4: Run.** Expected: PASS. Run `npx vitest run src/test/joining.test.js src/test/de-renegade-draft.test.js`. Expected: PASS.
- [ ] **Step 5: Commit:** `The draft Screaming Bell and Plague Furnace join their units`.

### Task 3: Block-aware rank maths in `formationOf`

**Files:**

- Modify: `src/utils/ranks.js`:
  - add `export function blockRanks(models, width, rules, block)`;
  - give `casualtiesBefore` callers and `widestAtBestBonus` a `block` parameter (`widestAtBestBonus(models, rules, block = null)`).
- Modify: `src/types.d.ts`, `Formation`: add `block: { name: string, files: number, ranks: number } | null`. Here `rankSizes` means _places_ per rank (models plus block).
- Modify: `src/context/formation.js`, `formationOf`.
- Test: `src/test/big-base-ranks.test.js`

**Interfaces:**

- Produces:
  - `blockRanks(models: number, width: number, rules: { perRank: number, max: number }, block: Footprint | null): { sizes: number[], ranks: number, counting: number, bonus: number }`. Each entry in `sizes` is the places in that rank, front first.
  - `Formation.block` (above); `Formation.width` is at least `block.files`.

- [ ] **Step 1: Write the failing tests** `describe("blockRanks")` with `RI = { perRank: 5, max: 2 }`:
  - `blockRanks(15, 5, RI, null)` matches `rankBonus(15, 5, RI)`, with `sizes` `[5, 5, 5]`.
  - `blockRanks(15, 5, RI, { files: 3, ranks: 4 })`: `sizes` `[5, 5, 5, 5, 5, 2]`, `counting` 5, `bonus` 2.
  - `blockRanks(10, 5, RI, F)`: `sizes` `[5, 5, 5, 5, 2]`, `bonus` 2.
  - `blockRanks(4, 5, RI, F)`: `sizes` `[5, 5, 3, 3]`. The block's rows exist even when the models run out, and it claims `bonus` 1, because only rank 2 behind the front has 5.
  - `blockRanks(12, 3, RI, F)`: `bonus` 0 (under 5 wide).

  Then `describe("formationOf with a big base")`, using the draft list (`loadArmy("de-renegade-draft")`, version `v1.5.2.2`), its Death Hag and its Witch Elves:
  - `formationOf(witchElves, [hag], { atStart: true })`: `block` equals `{ name: "Cauldron of Blood", files: 3, ranks: 4 }`, and `bonus` is `blockRanks(witchElves.strength, 5, …).bonus`.
  - After `saveFormationWidth(witchElves.id, 2)`, `formationOf(witchElves, [hag], { atStart: true }).width` is 3.
  - With `saveCasualties(witchElves.id, 2)` and no `atStart`: `models` is `strength - 2`, and `block` is still set.
  - `formationOf(witchElves, [], { atStart: true }).block` is `null`.

- [ ] **Step 2: Run.** Expected: FAIL (`blockRanks` is not exported).
- [ ] **Step 3: Implement `blockRanks`.** Fill rank by rank. Rank `r` holds `width - (r < block.ranks ? block.files : 0)` models. Keep adding ranks while models are left _or_ `r < block.ranks`. Each `sizes[r]` is the models taken plus the block's files in that rank. `counting` is `width < perRank ? 0 : sizes.filter((s) => s >= perRank).length`, and `bonus` is `max(0, min(counting - 1, max))`. With `block` null it equals `rankBonus` + `rankSizes`.
- [ ] **Step 4: Implement in `formationOf`:**
  - `block` is the first `joined` character whose `mount?.footprint` is set, giving `{ name: mount.name, ...footprint }`. Use it in ranks mode only; a Lance ignores it.
  - `width = Math.max(stored ?? perRank, block?.files ?? 1)`.
  - In ranks mode, use `blockRanks` for `shape`, `rankSizes` and `bonusAt`.
  - Pass `block` to `widestAtBestBonus`.
  - Add `block` to the result.
- [ ] **Step 5: Run** the file, then the full `npx vitest run`. Expected: PASS. The existing formation tests are unchanged, because a null block means the same maths.
- [ ] **Step 6: Commit:** `A big base fills its places in the ranks`.

### Task 4: Draw the block on the Formations screen

**Files:**

- Modify: `src/screens/unit-assignment.js`:
  - `renderFormationDots` (line 152);
  - `renderFormation` (summary and stepper, around line 255);
  - the `[data-width-unit]` handler (line 416).
- Test: `src/test/screens/unit-assignment.test.js` (or the existing formations screen test file; use whichever already renders `renderUnitAssignmentScreen`).

**Interfaces:**

- Consumes: `Formation.block` and `Formation.rankSizes` (places) from Task 3.

- [ ] **Step 1: Write the failing tests.** Render the Formations screen for the draft list with the Hag assigned to the Witch Elves (`saveCharacterAssignments({ [hag.id]: witchElves.id })`). Then on that unit's card:
  - one `[data-formation-block]` element, whose `title` or text contains `Cauldron of Blood`;
  - `[data-formation-summary]` text contains `Cauldron of Blood fills 12 places`;
  - after `saveFormationWidth(witchElves.id, 3)` and a re-render, clicking the card's `[data-delta="-1"]` leaves `[data-formation-width]` at `3`.
- [ ] **Step 2: Run.** Expected: FAIL (no `[data-formation-block]`).
- [ ] **Step 3: Implement the drawing.** In ranks mode with `f.block`, draw the whole block as one CSS grid of `f.width` columns:
  - rank-and-file dots go in each rank's free places;
  - one `<span data-formation-block title="…">` tile has `grid-column: <start + 1> / span files` and `grid-row: 1 / span ranks`, with `start = Math.floor((f.width - f.block.files) / 2)`;
  - characters on foot in the front rank take the places right next to the tile, left side first;
  - the rank labels ("front", "+1", "–") still line up one per rank.

  Style the tile with a `bg-wh-accent/30 border border-wh-accent rounded-[2px]` look and the mount's name in `title`.

- [ ] **Step 4: Implement the summary and stepper.**
  - Append ` · ${f.block.name} fills ${f.block.files * f.block.ranks} places` to the summary when `f.block` is set.
  - In the width handler, call `formationOf(unit, <the unit's joined characters>, { atStart: true })`, getting the joined characters the same way `renderUnitAssignmentScreen` does (`joinedCharacters`).
  - Refuse widths below `f.block?.files ?? 1`.
- [ ] **Step 5: Run** the file, then the full suite and `npm run typecheck`. Expected: PASS.
- [ ] **Step 6: Commit:** `Formations screen: draw the Cauldron, Bell or Furnace in the ranks`.
