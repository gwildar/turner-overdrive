# Charge Odds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A screen that loads an opponent's list and shows the chance that a charge between one of your units and one of theirs wins, draws or loses.

**Architecture:** A new domain, `src/fight/`. Its engine plays one round between two plain `Side` objects with a dice source passed in, and knows nothing of armies. `side.js` builds a `Side` from the combat card's data. The screen holds the choices, runs the fight 10,000 times and draws the result.

**Tech Stack:** JavaScript ES modules with JSDoc types (`tsc` strict), Vitest, Playwright, Vite.

**Spec:** `docs/superpowers/specs/2026-12-31-charge-odds-design.md`

## Global Constraints

- First round only, front only, one unit against one, after contact. Either side can charge.
- 10,000 runs a result, under 1 second on a phone. Percentages show as whole numbers.
- The engine reads a rule's `fight` field, never its name. A combat rule without one is listed as not counted.
- Your army, setup and saved game are never written to.
- A Renegade rule's effect goes in that version's supplement file, never in the legacy data.
- Never copy 12 or more words in a row from the rules site into code, comments or commits (`check-verbatim.mjs` checks).
- Functions 70 lines or fewer, 4 parameters or fewer, `src/types.d.ts` under 650 lines, no import cycles.

## Review Focus

- **Both armies have a unit with the same id** (a mirror match): each side keeps its own choices. Task 5.
- **The opponent's Renegade version differs from yours:** loading their list doesn't change your version setting. Task 5.
- **A unit is wiped out before it strikes:** it makes no attacks, the other side wins, and there is no Break test. Task 2.
- **A characteristic that isn't a number** ("-", "D6+1", "2/1", a Ward save with a condition): a sensible number or a "not counted" line, never `NaN`. Tasks 1 and 4.
- **A stored list the app can't read any more:** the screen asks for the file again, and the rest of the app still works. Task 5.

## Files

| File                           | Holds                                             |
| ------------------------------ | ------------------------------------------------- |
| `src/fight/types.d.ts`         | `Side`, `Strike`, `Duellist`, `Bout`, `Odds`      |
| `src/fight/rules/dice.js`      | Dice source, dice expressions                     |
| `src/fight/rules/charts.js`    | To Hit and To Wound charts                        |
| `src/fight/rules/round.js`     | One round: strikes in order, casualties           |
| `src/fight/rules/result.js`    | Combat result and Break test                      |
| `src/fight/rules/odds.js`      | 10,000 rounds, counted                            |
| `src/fight/rules/contact.js`   | Models in contact                                 |
| `src/fight/rules/side.js`      | A combat card to a `Side`, and what isn't counted |
| `src/fight/rules/own-game.js`  | A game of its own for each side                   |
| `src/fight/views/odds-view.js` | The result and the pickers                        |
| `src/opponent.js`              | Store, load and remove the opponent's list        |
| `src/screens/charge-odds.js`   | The screen                                        |
| `src/data/base-sizes.js`       | Base size by unit key                             |
| `scripts/base-sizes.mjs`       | Writes that file from the snapshot                |

`src/test/layers.test.js`: add `"fight"` to `DOMAINS`, and `fight: ["combat"]` to `MAY_IMPORT`.

**One change from the spec:** base sizes are one table by unit key, not a field on about 580 units. A script can rewrite a table; hand-edited unit files would drift.

---

### Task 1: Dice, charts and contact

**Files:** Create `src/fight/types.d.ts`, `src/fight/rules/{dice,charts,contact}.js`; modify `src/test/layers.test.js`; test `src/test/fight/dice-and-charts.test.js`.

**Produces:**

```ts
type Dice = () => number; // 1 to 6
randomDice(): Dice
fixedDice(rolls: number[]): Dice           // throws "out of dice" when they run out
rollExpr(expr: string | number, d: Dice): number   // "3", "D6+1", "2D3", "2+1"; "-" and unknown: 0
isDiceExpr(text: string): boolean
toHit(ws: number, targetWs: number): number        // 2 to 5; WS 0 attacks: 7; target WS 0: 1
toWound(s: number, t: number): number              // 2 to 6; can't wound: 7
type Front = { width: number; base: number | null } // models wide; mm
inContact(a: Front, b: Front): number              // models of a
```

- [ ] **Step 1: Write the failing test**

```js
expect(rollExpr("D6+1", fixedDice([4]))).toBe(5);
expect(rollExpr("2D3", fixedDice([1, 6]))).toBe(4); // a D3 is a D6 halved, rounded up
expect(rollExpr("2+1", fixedDice([]))).toBe(3);
expect(rollExpr("-", fixedDice([]))).toBe(0);
// [attacker, target, needed]
[
  [1, 3, 5],
  [2, 1, 3],
  [4, 4, 4],
  [4, 9, 5],
  [5, 2, 2],
  [7, 3, 2],
  [10, 10, 4],
  [3, 1, 2],
  [3, 6, 4],
] // toHit
[
  ([3, 3, 4],
  [4, 3, 3],
  [3, 4, 5],
  [3, 8, 6],
  [3, 9, 7],
  [1, 6, 6],
  [1, 7, 7],
  [10, 8, 2],
  [6, 6, 4])
]; // toWound
expect(inContact({ width: 6, base: 25 }, { width: 4, base: 25 })).toBe(6); // corners touch
expect(inContact({ width: 10, base: 25 }, { width: 2, base: 60 })).toBe(6); // 120 mm: 4 + 2
expect(inContact({ width: 3, base: 30 }, { width: 6, base: 25 })).toBe(3);
expect(inContact({ width: 8, base: null }, { width: 4, base: 25 })).toBe(6); // widths alone
```

- [ ] **Step 2:** Run `npx vitest run src/test/fight`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** Charts are the two 10 by 10 tables of the site (`raw/the-combat-phase/roll-to-hit-combat.json` and `roll-to-wound-combat.json`), typed as rows of numbers; characteristics above 10 count as 10. `inContact` is `min(a.width, floor(b.width × b.base / a.base) + 2)`; with either base missing, `min(a.width, b.width + 2)`.
- [ ] **Step 4:** Run `npx vitest run src/test/fight src/test/layers.test.js`. Expected: PASS.
- [ ] **Step 5:** Commit "Add the fight's dice, charts and contact".

### Task 2: One round, without special rules

**Files:** Create `src/fight/rules/{round,result}.js`; test `src/test/fight/round.test.js`.

**Consumes:** Task 1. **Produces:**

```ts
interface Strike {           // one batch: models alike, one weapon
  by: "rank" | "champion" | "character" | "mount" | "crew";
  perModel: boolean;         // one for each model in the rank (rank, its mounts), or a single model's
  i: number; ws: number; s: number; ap: number; // ap 2 for "-2"
  attacks: string;           // rollExpr
  effects: FightEffect[];    // Task 3
}
interface Body { t: number; w: number; ws: number; as: number | null; ward: Save; regen: Save; troopType: string[] }
type Save = { base: number | null; vsStrong?: number; nonMagicalOnly?: true };
interface Duellist extends Body { name: string; strikes: Strike[] }
interface Side extends Body {
  name: string; models: number; width: number; contact: number;
  character: boolean;        // a lone model: casualties are its Wounds
  strikes: Strike[];
  impact: { hits: string; s: number; ap: number } | null;
  stomp: { hits: string; s: number; ap: number } | null;
  ld: number; bonus: number; musician: boolean; standard: boolean;
  unitStrengthEach: number; massed: boolean;
  charged: 0 | 1 | 2 | 3;    // inches moved; 0: it didn't charge
  duellist: Duellist | null; reroll: boolean; // the Battle Standard is near
  effects: FightEffect[];
}
fightRound(sides: [Side, Side], d: Dice): Bout  // sides[0] is the active player's
interface Bout { wounds: [number, number]; score: [number, number]; winner: 0 | 1 | null;
  outcome: "breaks" | "falls back" | "gives ground" | "destroyed" | null }
combatScore(...) and breakTest(loser: Side, by: number, ctx, d: Dice): Bout["outcome"]
```

- [ ] **Step 1: Write the failing tests** with a `side(overrides)` helper: 10 models, 5 wide, 5 in contact, WS 3, S 3, T 3, W 1, I 3, A 1, Ld 7, no save. One test each:
  - higher Initiative strikes first, and models slain first lose their attacks
  - equal Initiative: both strike with full numbers
  - a charge of 2" gives +2 Initiative, 3" or more gives +3, to 10 at most
  - models in contact make all their Attacks; the rest of the front rank make 1 each
  - order of saves: armour (less AP), Ward, then Regeneration; a natural 1 always fails; a wound that Regeneration recovers still scores
  - `ap` never improves a save; no armour counts as 7+
  - Impact Hits come first, need 3" or more, hit automatically and are made by models in contact; Stomp Attacks come last
  - casualties are capped at the models left: wounds past the last don't score
  - wiped out before striking: 0 attacks back, `winner` is the other side, `outcome` "destroyed"
  - scores: Wounds + `bonus`; +1 to a side with `massed` and the higher Unit Strength; a tie goes to the only side with a musician
  - Break test, Ld 7, lost by 2: roll 8 "breaks", roll 6 "falls back", roll 5 "gives ground", double 1 "gives ground"; "falls back" becomes "breaks" when the winner has more than twice the Unit Strength
  - `reroll`: a "breaks" is rolled once more
- [ ] **Step 2:** Run it. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Gather both sides' strikes, group by Initiative from 10 to 1, resolve each group against the numbers standing when the group began, then remove casualties. Losses come from the front rank's fighters first: `max(0, front − lost so far)` can still strike, those out of contact lost first.
- [ ] **Step 4:** Run it. Expected: PASS. **Step 5:** Commit "Play one round of combat".

### Task 3: What rules do in a fight, and challenges

**Files:** Modify `src/data/types.d.ts` (`fight?: FightEffect | "none"` on `SpecialRule`), `src/fight/rules/round.js`, `result.js`; test `src/test/fight/effects.test.js`, `challenge.test.js`.

**Produces:**

```ts
interface FightEffect {
  when?: "charging" | "charging 3" | "charged" | "hated"; // else always
  rerollHits?: "failed" | "ones";
  rerollWounds?: "failed" | "ones";
  a?: number;
  i?: number;
  ws?: number;
  ap?: number;
  setI?: 10 | 1;
  poisoned?: true;
  magical?: true;
  flaming?: true;
  flammable?: true;
  onSix?: { ap?: number; noArmour?: string[]; slays?: true }; // a natural 6 To Wound; troop types
  multiply?: string; // Multiple Wounds: rollExpr
  supporting?: number; // more ranks that make 1 attack each
  disrupts?: true; // the target's Rank Bonus goes
  unbreakable?: true;
  stubborn?: true;
  unstable?: true;
  instability?: true;
  steadies?: number;
  fear?: true;
  terror?: true;
  fearless?: true;
}
```

A value from the rule's brackets is written `"param"` in the data (`ap: "param"`), and `side.js` (Task 4) puts the number in.

- [ ] **Step 1: Write the failing tests:** one for each field, with fixed dice, using the rule that needs it (poisoned: a 6 To Hit gives +2 To Wound; `setI` 10 and 1 together cancel; Unstable: Wounds lost before the Break test, less `steadies`; Fear: a failed Leadership test against a higher Unit Strength gives −1 To Hit). For challenges:
  - the two duellists strike only each other; no one else can strike them
  - each excess Wound scores +1, to +5 at most
  - refused: the named model's strikes are gone, and the unit's Leadership is its own
  - a duellist slain first makes no attacks, and nor does its mount
- [ ] **Step 2:** Run them. Expected: FAIL. **Step 3:** Implement. **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit "Give the fight its special rules and challenges".

### Task 4: From a combat card to a side

**Files:** Create `src/fight/rules/side.js`; modify `src/data/special-rules/*.js`, `src/data/supplements/*.js` (the `fight` fields); test `src/test/fight/side.test.js`, `src/test/fight/rule-effects.test.js`.

**Consumes:** `buildCombatEntries(army, game)`, `collectWeaponRows(card)`, `collectCharWeaponRows(ch)`. **Produces:**

```ts
interface Choices { weapon?: string; charWeapon?: string; charged: 0|1|2|3; contact: number;
  challenge: { mine: string | null; accepted: boolean } | null; reroll: boolean; generalLd: number | null }
sideOf(card: CombatCard, unit: Unit, choices: Choices, enemy: Unit): { side: Side; notCounted: NotCounted[] }
interface NotCounted { name: string; ruleId: string | null }  // null: an item's or a save's text
weaponsOf(card): string[]        // best first: a lance when it charged, else as listed
duellistsOf(card): string[]      // champions, joined characters, or the lone model
```

- [ ] **Step 1: Write the failing tests:**
  - Grail Knights (`bretonnia.owb`) with lances, having charged 3": S6 AP 2 strikes, the warhorses' S3 strikes, and no lance strike when they were charged
  - a Requires Two Hands weapon loses the shield's +1 armour, and only for a model that has a shield
  - `"6+ (5+ vs S5+)"`, `"5+ (vs non-magical)"`, `"2+1"` and `"4 / 3"` read as numbers; a save it can't read keeps its first value and is listed as not counted
  - an item with rules text of its own is listed as not counted
  - every unit in every list in `src/test/fixtures/`: `sideOf` gives no `NaN`, and one round against itself doesn't throw
  - `rule-effects.test.js`: each rule below resolves to its `fight` field, in legacy and in each Renegade version
- [ ] **Step 2:** Run them. Expected: FAIL. **Step 3:** Implement, with these fields:

| Rule                                                                                                                                                                                | `fight`                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Hatred (X)                                                                                                                                                                          | `{ when: "hated", rerollHits: "failed" }`                            |
| Armour Bane (X)                                                                                                                                                                     | `{ onSix: { ap: "param" } }`                                         |
| Strike First / Strike Last                                                                                                                                                          | `{ setI: 10 }` / `{ setI: 1 }`                                       |
| Elven Reflexes                                                                                                                                                                      | `{ i: 1 }`                                                           |
| Martial Prowess                                                                                                                                                                     | `{ ws: 1 }`                                                          |
| Furious Charge                                                                                                                                                                      | `{ when: "charging 3", a: 1 }`                                       |
| Frenzy                                                                                                                                                                              | `{ when: "charging", a: 1 }`                                         |
| First Charge                                                                                                                                                                        | `{ when: "charging", disrupts: true }`                               |
| Choppas                                                                                                                                                                             | `{ when: "charging", rerollWounds: "ones", ap: 1 }`                  |
| Killing Blow                                                                                                                                                                        | `{ onSix: { noArmour: [infantry and cavalry types], slays: true } }` |
| Monster Slayer                                                                                                                                                                      | `{ onSix: { noArmour: [monster types], slays: true } }`              |
| Cleaving Blow                                                                                                                                                                       | `{ onSix: { noArmour: [RI, HI, LC, HC, WB] } }`                      |
| Poisoned Attacks                                                                                                                                                                    | `{ poisoned: true }`                                                 |
| Multiple Wounds (X)                                                                                                                                                                 | `{ multiply: "param" }`                                              |
| Fight in Extra Rank                                                                                                                                                                 | `{ supporting: 1 }`                                                  |
| Magical / Flaming Attacks                                                                                                                                                           | `{ magical: true }` / `{ flaming: true }`                            |
| Flammable                                                                                                                                                                           | `{ flammable: true }`                                                |
| Unbreakable, Stubborn, Unstable                                                                                                                                                     | `{ unbreakable: true }`, `{ stubborn: true }`, `{ unstable: true }`  |
| Daemonic Instability                                                                                                                                                                | `{ instability: true }`                                              |
| Indomitable (X)                                                                                                                                                                     | `{ steadies: "param" }`                                              |
| Fear, Terror                                                                                                                                                                        | `{ fear: true }`, `{ fear: true, terror: true }`                     |
| Immune to Psychology                                                                                                                                                                | `{ fearless: true }`                                                 |
| Already in the card's numbers: Regeneration, Impact Hits, Stomp Attacks, Extra Attacks, Random Attacks, Warband, Ensorcelled Weapons, Close Order, Massed Infantry, Lance Formation | `"none"`                                                             |
| No effect on this fight: Resolute, Veteran, Requires Two Hands (Step 1), Swiftstride, Counter Charge                                                                                | `"none"`                                                             |

`hated` holds when the bracket says "all enemies", or names the enemy army: a table in `side.js` maps "High Elves", "Dwarfs" and "Orcs & Goblins" to army slugs. Any other name is listed as not counted. A rule marked `riderOnly` goes on the riders' strikes alone.

- [ ] **Step 4:** Expected: PASS. Also run `node scripts/rules-gate/check-verbatim.mjs --snapshot ~/tow-rules --repo . --base origin/main`. Expected: 0 copied passages.
- [ ] **Step 5:** Commit "Read a unit's fight from its combat card".

### Task 5: The opponent's list, and a game for each side

**Files:** Create `src/opponent.js`, `src/fight/rules/own-game.js`; modify `src/army.js` (`parseArmyList(json, game = currentGame())`), `src/state/storage.js` (scope `opponent: { opponentList: "tow-opponent-list" }`); test `src/test/fight/opponent.test.js`.

**Produces:**

```ts
ownGame(opts: { formations?: Record<string, number>; formationModes?; characterAssignments?: Record<string, string>; version?: string | null }): GameState
saveOpponent(file: any): Promise<Army>   // throws parseArmyList's message for a bad file; keeps the old list then
loadOpponent(): Promise<Army | null>     // converts a Battle Builder list afresh, else its saved copy
removeOpponent(): void
```

`ownGame` has every field of `GameState`: no losses, statuses, effects or spells, round 1.

- [ ] **Step 1: Write the failing tests:** saving, loading and removing leave every other `tow-` key as it was; a Renegade opponent keeps its own version while yours doesn't change; the same list on both sides with different widths gives each side its own; a list that no longer parses loads as `null`; `clearArmy` keeps the opponent; recorded losses in your game don't change your side.
- [ ] **Step 2:** Expected: FAIL. **Step 3:** Implement. **Step 4:** Expected: PASS, and the full `npx vitest run`.
- [ ] **Step 5:** Commit "Keep an opponent's list apart from your army".

### Task 6: Base sizes

**Files:** Create `scripts/base-sizes.mjs`, `src/data/base-sizes.js`; modify `src/data/types.d.ts` (`Supplement.baseSizes?: Record<string, [number, number]>`), `src/data/supplements/rlp-v1.5.js`, `scripts/compare-tow-data.mjs`, `package.json` (`"base-sizes"`); test `src/test/base-sizes.test.js`.

**Produces:** `BASE_SIZES: Record<string, [front: number, depth: number]>` by unit key, and `baseOf(unit: Unit): number | null`, the front in mm: the mount's when it rides one, else the unit's, from its version's layers first.

- [ ] **Step 1: Write the failing test:** `men-at-arms` is `[25, 25]`; "50 x 50 mm (min), 100 x 150 mm (max)" reads as its smallest; "50 x 75 mm (war machine), 25 x 25 mm (crew)" as the machine's; `N/A` and "(as mount)" give no entry; every key in the table is a unit in the app.
- [ ] **Step 2:** Expected: FAIL. **Step 3:** Implement; add the base sizes that the Renegade pack's rules changes pages give. `compare:rules` lists any size that differs from the snapshot.
- [ ] **Step 4:** Expected: PASS. Run `npm run compare:rules`: no base size differences. **Step 5:** Commit "Add the units' base sizes".

### Task 7: The odds

**Files:** Create `src/fight/rules/odds.js`; test `src/test/fight/odds.test.js`.

**Produces:** `oddsOf(sides: [Side, Side], runs = 10000, d = randomDice()): Odds`, where `Odds` is `{ win, draw, lose, theyBreak, youBreak: number (0 to 1); wounds: [number, number]; runs: number }` for `sides[0]`.

- [ ] **Step 1: Write the failing tests:** the three chances add up to 1; one model with one attack (hit 4+, wound 4+, no save) against one that can't hurt it deals 0.25 Wounds, within 0.01; a fight between two identical sides at equal Initiative gives win and lose within 0.02 of each other. Use a seeded dice source, so the test can't fail by luck.
- [ ] **Step 2:** Expected: FAIL. **Step 3:** Implement. **Step 4:** Expected: PASS. Then time 10,000 runs of 30 Chaos Marauders against 30 Skeletons in Chromium with the CPU slowed 4 times: under 1,000 ms, else speed up the engine before going on.
- [ ] **Step 5:** Commit "Work out the odds of a charge".

### Task 8: The screen

**Files:** Create `src/fight/views/odds-view.js`, `src/screens/charge-odds.js`, `e2e/charge-odds.spec.js`; modify `src/main.js` (route `/charge-odds`), `src/screens/setup.js` (a `Charge odds` button on the army summary), `src/screens/upload.js` (reuse `bindUpload`); test `src/test/screens/charge-odds.test.js`.

- [ ] **Step 1: Write the failing tests:**
  - no opponent: the upload box; a bad file shows its message; a good one shows both unit pickers
  - your side starts with your Formations' widths and characters
  - changing the unit, character, weapon, width, contact, charger, distance or challenge changes the result, and changes nothing in `localStorage`
  - changing a width sets "In contact" afresh; changing "In contact" by hand holds until then
  - the challenge picker lists only models that can fight one, and is absent when either side has none
  - "Not counted: N rules" opens the list, each name a link to its text; with none, "All rules counted"
  - "Change opponent" goes back to the upload box; no army: back to the start
- [ ] **Step 2:** Expected: FAIL. **Step 3:** Implement, laid out as in the spec. Words, not colour alone, say who wins.
- [ ] **Step 4:** Run the unit tests and `npx playwright test --trace off`: load two lists, change the distance, read a result. Expected: PASS. Take phone screenshots at 390 px wide and look at them.
- [ ] **Step 5:** Commit "Show the odds of a charge".

### Task 9: Check it whole

- [ ] Run `npx vitest run`, `npm run typecheck`, `npx eslint .`, `npx prettier --check .`, `npm run build`, the browser tests and the copy check. Expected: all pass, 0 copied passages.
- [ ] Count, over the test lists, the share of combat rules that are counted, have no effect, and are not counted. Put the numbers in the final message.
- [ ] Give the user 3 fights with their odds, to compare with fights they know. Don't release before they have.
