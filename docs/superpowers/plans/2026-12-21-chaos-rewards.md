# Chaos Rewards at Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the Deployment screen, the player taps the Chaos Reward each roll gave each Champion or Chieftain of Ruin; the app applies the rewards to that character for the game.

**Architecture:** Rewards are data on the "chaos rewards" rule's table rows. Chosen rewards are stored per game and applied when the army loads (`loadStoredArmy`), so every screen sees the changed character. The Deployment screen gets a panel to enter them.

**Tech Stack:** Plain JS with JSDoc types (tsc), Tailwind, Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-21-chaos-rewards-design.md`

## Global Constraints

- Rules as fields on data entries, read generically; no special cases per reward in code.
- Narrative play only; stored per game (`KEY_SCOPES.units`), so a new game clears it.
- Run `npm run typecheck`, `npm run lint`, `npm test` before pushing. Add a `WHATS_NEW` entry.

## Review Focus

- A reward whose rule the character already has (e.g. Hatred twice, Stupidity twice) gives -1 Ld, not a duplicate rule. Test in Task 2.
- Caps: T max 7, A max 7 (with +D3 A). Test in Task 2.
- Stored rewards for a unit no longer in the list (list re-imported) are ignored, not a crash. Test in Task 2.
- Removing a reward (×) frees a roll and undoes its effect. Test in Task 3.
- A character with no bought rolls still gets 3 rolls. Test in Task 1.

---

### Task 1: Rule data and rolls per character

**Files:**

- Modify: `src/data/special-rules/common.js` (rule "chaos rewards"), `src/data/types.d.ts`, `src/parsers/list/rules.js` (`specialRulesOf`)
- Create: `src/core/rules/chaos-rewards.js`
- Test: `src/test/chaos-rewards.test.js`

**Interfaces:**

- Produces: rule field `rewards: { units: string[], rolls: number, bought: string }`; row field `reward: { statMods?: Record<string, number>, rules?: string[], d3?: "A" | "AP", max?: Record<string, number> }`.
- Produces: the parser records the bought count on the resolved rule, `ResolvedRule.count?: number` (the list's `counted` is gone after parsing). Export `chaosRewardsOf(unit: Unit): { rule: SpecialRule, rolls: number } | null` from `chaos-rewards.js`.

- [ ] **Step 1: Failing tests**: Heralds of Darkness Champion of Ruin: without bought rolls `chaosRewardsOf(unit).rolls === 3`; with the "Chaos Rewards" option `stackableCount = 2`, `rolls === 5`; a Chaos Warrior unit gives `null`.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement**: add `rewards` and each row's `reward` in `common.js` (2: rules Stupidity; 3: Impetuous; 4: d3 AP; 5: W+1; 6: WS+1; 7: I+1; 8: Hatred (all enemies); 9: T+1 max 7; 10: S+1; 11: Regeneration (5+); 12: d3 A max 7, Ld+1). In `specialRulesOf`, grant any rule whose `rewards.units` holds the unit's key (`unit.id.split(".")[0]`), and set its `count` from `unit.counted` entry named `rewards.bought`.
- [ ] **Step 4: Run**, expect PASS.
- [ ] **Step 5: Commit.**

### Task 2: Store and apply rewards

**Files:**

- Modify: `src/state/storage.js` (`KEY_SCOPES.units.chaosRewards: "tow-chaos-rewards"`), `src/state/units.js`, `src/army.js` (`loadStoredArmy`), `src/combat/rules/weapon-rows.js` (export `applyApMod`)
- Modify: `src/core/rules/chaos-rewards.js`
- Test: `src/test/chaos-rewards.test.js`

**Interfaces:**

- Produces: `getChaosRewards(): Record<string, {roll: number, d3?: number}[]>`, `saveChaosRewards(unitId: string, taken: {roll: number, d3?: number}[]): void` in `state/units.js`.
- Produces: `applyChaosRewards(army: Army, taken = getChaosRewards()): Army` in `chaos-rewards.js`, called in `loadStoredArmy` after `applyActiveLores`.

- [ ] **Step 1: Failing tests**: taking 6 and 12 (d3 2) gives WS7, A5, Ld9; 8 twice gives Hatred once and Ld7; 9 four times gives T7; 12 with d3 3 on A5 gives A7 (capped); 4 with d3 2 turns a hand weapon's AP "—" into "-2", shooting weapons unchanged; a stored unit id not in the army is ignored.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement** `applyChaosRewards`: per taken reward, add `statMods` (strings, as `withStatMods` does) then caps from `max`; d3 "A" adds to A, "AP" applies `applyApMod(ap, -d3)` to `unit.weapons`; each rule in `rules` is resolved with `resolveSpecialRules` and added, or gives -1 Ld if the unit already has it.
- [ ] **Step 4: Run**, expect PASS.
- [ ] **Step 5: Commit.**

### Task 3: The Deployment panel

**Files:**

- Create: `src/screens/chaos-rewards-panel.js`
- Modify: `src/screens/deployment.js` (render above the sequence card, bind events)
- Test: `src/test/chaos-rewards.test.js`

**Interfaces:**

- Consumes: `chaosRewardsOf`, `getChaosRewards`, `saveChaosRewards`, `loadStoredArmy`.
- Produces: `renderChaosRewardsPanel(army: Army): string` (empty string when no unit has rewards), `bindChaosRewardsPanel(rerender: () => void): void`.

- [ ] **Step 1: Failing tests** (render into jsdom like `src/test/helpers.js`): the panel shows "Champion of Ruin" and "3 of 3 rolls left"; clicking row 6 stores `[{roll: 6}]` and shows "2 of 3 rolls left" and WS7; clicking row 12 shows a D3 picker, picking 2 stores `{roll: 12, d3: 2}`; × on a chip removes it; with no rolls left the rows are disabled; an army without Ruin characters renders no panel.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement** the panel as in the mockup (flat edge-to-edge, purple top line, gold changed stats, chips with ×, rows with ×count, D3 picker under the row). Rows have `data-roll`, chips' × `data-del`, D3 buttons `data-d3`; after a change, save and re-render the screen (the army reloads with the reward applied).
- [ ] **Step 4: Run** all tests, typecheck and lint; update step snapshots only if the Heralds deployment screen changed as expected.
- [ ] **Step 5: Add a `WHATS_NEW` entry, commit, push, open the PR.**
