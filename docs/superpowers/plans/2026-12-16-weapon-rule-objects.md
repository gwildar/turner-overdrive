> **Superseded** by `docs/superpowers/specs/2026-12-16-structured-weapon-rules-design.md`: weapon data states its rules and notes, so nothing parses rule text at runtime.

# Weapon Rule Objects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A weapon's rules are parsed once, when the weapon is resolved, into `WeaponRule` objects, and every reader asks those instead of parsing strings again.

**Architecture:** One pure parser (`src/parsers/weapon-rules.js`) turns `rules: string[]` into `WeaponRule[]`. Every place that resolves a weapon attaches `parsedRules` with `withParsedRules`. Readers then move over one area per task (predicates, shooting, combat, army list), each behind the unchanged step snapshots; the last task deletes the string helpers so nothing can go back to them.

**Tech Stack:** Vanilla JS (ES modules) with JSDoc types checked by `tsc` (`npm run typecheck`), Vitest + jsdom, Prettier, ESLint.

**Spec:** `docs/superpowers/specs/2026-12-16-weapon-rule-objects-design.md`

## Global Constraints

- No change a player sees: `npx vitest run` passes **without `-u`** after every task. If `src/test/step-snapshots.test.js` fails, the task is wrong, not the snapshot: diff `.superpowers/step-snapshots/*.txt` against a run on the task's base commit to find what moved.
- `src/data/**` is not changed (it is the authoring format the PR's rules check compares).
- A unit's `specialRules` and a mount's `rules` (rule names) are out of scope.
- Every task ends green on: `npx vitest run`, `npm run typecheck`, `npx eslint`, `npx prettier --check .`.
- One commit per task, its message starting `refactor:` (no task changes behaviour). End each message with the session's attribution lines.

## Review Focus

1. A note that contains commas or full stops (`"This weapon shoots like a stone thrower, using the Bombardment special rule, a 3\" blast template…"`) must stay one note, not fragments. Pinned in Task 1.
2. A comma inside brackets (`"Armour Bane (1, Cold One only)"`) is part of the parameter, not a split. Pinned in Task 1.
3. A known rule written after a note (`"Charge turn only. Armour Bane (1)"`) stays inside the note, as the shooting view shows it today. Pinned in Task 1.
4. A magic weapon's rules are its whole effect sentence (`rules: [mi.effect]`): a leading rule name ("Magical Attacks. …") is that rule, and everything after it is one note, never fragments. Pinned in Task 1.
5. Weapons built outside `resolveWeapons` (combat profiles at card time, detachments, runes, Battle Builder lists, mounts' crew) must carry `parsedRules` too. Pinned in Task 2 by a test over every fixture army.

---

### Task 1: The parser

**Files:**

- Create: `src/parsers/weapon-rules.js`
- Modify: `src/types.d.ts` (add `WeaponRule`)
- Test: `src/test/weapon-rules.test.js`

**Interfaces:**

- Produces:
  - type `WeaponRule = { text: string; id: string | null; param: string | null }` in `src/types.d.ts`
  - `parseWeaponRules(rules: string[]): WeaponRule[]`
  - `withParsedRules<W extends { rules?: string[] }>(w: W): W & { parsedRules: WeaponRule[] }` (idempotent: returns `w` unchanged when it already has `parsedRules`)

- [ ] **Step 1: Write the failing tests** in `src/test/weapon-rules.test.js`, `describe("parseWeaponRules")`:

```js
const rule = (text, id, param = null) => ({ text, id, param });
const note = (text) => ({ text, id: null, param: null });

it("a rule, its parameter, then a note", () =>
  expect(parseWeaponRules(["Armour Bane (1). Charge turn only."])).toEqual([
    rule("Armour Bane (1)", "armour bane", "1"),
    note("Charge turn only"),
  ]));
it("a rule then a sentence", () =>
  expect(
    parseWeaponRules([
      "Requires Two Hands. AP -2 vs enemies it charged this turn.",
    ]),
  ).toEqual([
    rule("Requires Two Hands", "requires two hands"),
    note("AP -2 vs enemies it charged this turn"),
  ]));
it("a comma inside brackets is the parameter's", () =>
  expect(parseWeaponRules(["Armour Bane (1, Cold One only)"])).toEqual([
    rule("Armour Bane (1, Cold One only)", "armour bane", "1, Cold One only"),
  ]));
it("a long note stays one note", () => {
  const s =
    'This weapon shoots like a stone thrower, using the Bombardment special rule, a 3" blast template. More.';
  expect(parseWeaponRules([s])).toEqual([note(s.replace(/\.$/, ""))]);
});
it("a rule after a note stays in the note", () =>
  expect(parseWeaponRules(["Charge turn only. Armour Bane (1)"])).toEqual([
    note("Charge turn only. Armour Bane (1)"),
  ]));
it("a magic weapon's effect is one note", () =>
  expect(
    parseWeaponRules([
      "Magical Attacks. The wielder re-rolls failed rolls To Wound, and more.",
    ]),
  ).toEqual([
    rule("Magical Attacks", "magical attacks"),
    note("The wielder re-rolls failed rolls To Wound, and more"),
  ]));
it("Bombardment brings Indirect Fire, once", () => {
  expect(
    parseWeaponRules(['Bombardment (3" blast)', "Cumbersome"]).map((r) => r.id),
  ).toEqual(["bombardment", "cumbersome", "indirect fire"]);
  expect(
    parseWeaponRules(["Bombardment", "Indirect Fire"]).filter(
      (r) => r.id === "indirect fire",
    ),
  ).toHaveLength(1);
});
it("withParsedRules adds them once", () => {
  const w = withParsedRules({ name: "Lance", rules: ["Armour Bane (1)"] });
  expect(w.parsedRules).toEqual([rule("Armour Bane (1)", "armour bane", "1")]);
  expect(withParsedRules(w)).toBe(w);
});
```

(The magic-weapon test pins Review Focus 4.)

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run src/test/weapon-rules.test.js`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `parseWeaponRules` and `withParsedRules`** in `src/parsers/weapon-rules.js`, plus the `WeaponRule` type. The algorithm (the tests fix its edges):

```
for each string s:
  parts = s split on /[.,]\s+(?![^()]*\))/  (keep each part's start offset in s)
  for each part, in order:
    text = part trimmed, trailing "." removed
    known = findRule(normaliseRuleName(text))      // src/data/special-rules.js, src/utils/rules.js
    if known: push { text, id: known.id, param: trailing "(…)" contents or null }
    else: push one note: s from this part's start to the end, trimmed, trailing "." removed; stop this s
then: if some id === "bombardment" and none === "indirect fire":
  push { text: "Indirect Fire", id: "indirect fire", param: null }
```

- [ ] **Step 4: Run them to see them pass.** Run: `npx vitest run src/test/weapon-rules.test.js`. Expected: PASS (8 tests).

- [ ] **Step 5: Commit** `src/parsers/weapon-rules.js src/types.d.ts src/test/weapon-rules.test.js` with `refactor: parse a weapon's rules into WeaponRule objects`.

---

### Task 2: Every resolved weapon carries `parsedRules`

**Files:**

- Modify: `src/parsers/weapons.js` (`resolveWeapons`: every pushed weapon; `resolveShootingWeapons`; `resolveMagicShootingWeapons`), `src/parsers/profiles.js` (`withRuleFlags`, and the objects built at lines ~117–150), `src/parsers/runes.js` (~68, ~133), `src/parsers/mounts.js` (~187), `src/parsers/from-battle-builder.js` (~200)
- Modify: `src/types.d.ts` (`ResolvedWeapon`, `ResolvedShootingWeapon`: `parsedRules: WeaponRule[]`)
- Test: `src/test/weapon-rules-coverage.test.js`

**Interfaces:**

- Consumes: `withParsedRules`, `parseWeaponRules` (Task 1)
- Produces: every weapon in `unit.weapons`, `unit.shootingWeapons`, `unit.modelKit[*]`, `unit.detachments[*].weapons`, and every row weapon the combat card builds (via `withRuleFlags`) has `parsedRules`.

- [ ] **Step 1: Write the failing test** `src/test/weapon-rules-coverage.test.js`: for every file in `src/test/fixtures` (`.owb.json` and `.bb.json`, through the same loader `step-snapshots.test.js` uses: `importArmy`/`convertArmyFile`), walk the four lists above and assert for each weapon `expect(w.parsedRules).toEqual(parseWeaponRules(w.rules ?? []))`. Also assert `withRuleFlags({ name: "x", rules: ["Cumbersome"] }).parsedRules` has id `"cumbersome"` (combat rows built at card time, Review Focus 5).

- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run src/test/weapon-rules-coverage.test.js`. Expected: FAIL, `parsedRules` undefined.

- [ ] **Step 3: Wrap each construction site in `withParsedRules`.** In `resolveShootingWeapons`, replace `withImpliedRules(bestWeapon.rules || [])` with plain `bestWeapon.rules || []`: Indirect Fire now comes from the parser. Leave `withImpliedRules` itself in place for the army list until Task 6.

- [ ] **Step 4: Run the whole suite.** Run: `npx vitest run`. Expected: all pass, snapshots unchanged. (`src/test/indirect-fire.test.js` reads `rules`; change its `rulesOf` to read `parsedRules.map((r) => r.text)`.)

- [ ] **Step 5: Commit** with `refactor: every resolved weapon carries its parsed rules`.

---

### Task 3: Rule questions ask by id

**Files:**

- Modify: `src/utils/rules.js` (add `hasWeaponRule`; rewrite `isMachineWeaponRule`; delete `weaponHasRule`), `src/shooting/rules/shooting.js` (`isCumbersome`, `isBreath`), `src/shooting/views/shooting.js` (`noBS`), `src/parsers/mounts.js` (~134)
- Test: `src/test/rule-fields.test.js` (its `weaponHasRule` cases move to `hasWeaponRule`)

**Interfaces:**

- Consumes: `parsedRules` on resolved weapons (Task 2); `parseWeaponRules` (Task 1)
- Produces: `hasWeaponRule(weapon: { parsedRules?: WeaponRule[] } | null | undefined, id: string): boolean`

- [ ] **Step 1: Write the failing tests** in `src/test/rule-fields.test.js`: `hasWeaponRule(withParsedRules({ rules: ["Armour Bane (1, Cold One only)"] }), "armour bane")` is `true`; `… "Fight In Extra Rank. Charge turn only." …, "fight in extra rank"` is `true`; `hasWeaponRule(null, "cumbersome")` is `false`; `hasWeaponRule({ parsedRules: [] }, "cumbersome")` is `false`. Replace the old `weaponHasRule` cases with these.
- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run src/test/rule-fields.test.js`. Expected: FAIL, `hasWeaponRule` not exported.
- [ ] **Step 3: Implement `hasWeaponRule`, move the callers to it, delete `weaponHasRule`.** `isMachineWeaponRule(unit, ruleName)` compares `findRule(normaliseRuleName(ruleName))?.id` with the ids in each shooting weapon's `parsedRules`. In `mounts.js` the single string `r` becomes `parseWeaponRules([r])`.
- [ ] **Step 4: Run the whole suite.** Run: `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** with `refactor: a weapon's rules are asked for by id`.

---

### Task 4: Shooting reads parsed rules

**Files:**

- Modify: `src/shooting/rules/shooting.js` (`splitWeaponRules`), `src/shooting/views/shooting.js` (`weaponLine`; delete its local `weaponRules`)
- Test: `src/test/shooting-weapon-rules.test.js` (create)

**Interfaces:**

- Consumes: `parsedRules` (Task 2)
- Produces: `splitWeaponRules(weaponRows, unitChipNames): { shared: Set<string>, specific: Set<string> }`, same signature, but both sets now hold rule **ids** (were: names as written / bracket-stripped names). `weaponLine` draws a chip for each part with an `id` not in `shared` (`plainChip(part.text, "")`, as today) and joins the notes' `text` with `" · "`.

- [ ] **Step 1: Write the failing test**: two Peasant Bowmen rows (from the `bretonnian-exiles.owb.json` fixture's longbow) → `shared` has `"volley fire"` and `"armour bane"`; a Bombard row (rules `Cannon Fire`…) plus a grapeshot row → the grapeshot-only rule's id is in `specific`, not `shared`.
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run src/test/shooting-weapon-rules.test.js`. Expected: FAIL (sets hold names, not ids).
- [ ] **Step 3: Rewrite both functions on `parsedRules`.** A unit chip covers a shared rule when `findRule(chipName)?.id` equals the rule's id (replaces the `base()` lambda).
- [ ] **Step 4: Run the whole suite.** Run: `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** with `refactor: shooting draws a weapon's rules from its parsed rules`.

---

### Task 5: Combat reads parsed rules; `rulesText` goes

**Files:**

- Modify: `src/parsers/profiles.js` (`withRuleFlags`), `src/combat/rules/weapon-rows.js` (~165, the Armour Bane row), `src/combat/views/weapon-lines.js` (delete its local `weaponRules`; draw from `lineRules`), `src/types.d.ts` (replace `rulesText?: string` with `lineRules?: WeaponRule[]` on both weapon types and on the row type that carries it)
- Test: `src/test/rule-fields.test.js`

**Interfaces:**

- Consumes: `parsedRules` (Task 2)
- Produces: `withRuleFlags(w)` returns `{ ...withParsedRules(w), magicalAttacks, poisonedAttacks, lineRules }`, where `magicalAttacks` = some id `"magical attacks"`; `poisonedAttacks` = some id `"poisoned attacks"`; `lineRules` = `parsedRules` without those two ids and without id `"extra attacks"` when `w.attacks || w.bonusAttacks` (the same three exclusions as today).

- [ ] **Step 1: Write the failing tests**: `withRuleFlags({ rules: ["Magical Attacks", "Armour Bane (1). Charge turn only."] })` gives `magicalAttacks: true` and `lineRules.map((r) => r.text)` equal to `["Armour Bane (1)", "Charge turn only"]`; `withRuleFlags({ attacks: "2", rules: ["Extra Attacks (+1)"] }).lineRules` is `[]`; a weapon whose only rule is a note mentioning "poisoned attacks" in a sentence has `poisonedAttacks: false`.

  The last test is a deliberate change from today's `includes("poisoned attacks")`. If any step snapshot changes because of it, the old reading was right for that weapon: keep the substring check for notes and say so in the commit message.

- [ ] **Step 2: Run them to see them fail.** Run: `npx vitest run src/test/rule-fields.test.js`. Expected: FAIL, `lineRules` undefined.
- [ ] **Step 3: Implement.** `weapon-lines.js` makes a chip (`ruleChipFor(part.text, …)`) for each `lineRules` part with an `id`, and a note for each without; the synthetic Armour Bane row builds `lineRules: parseWeaponRules([\`Armour Bane (${n})\`])`.
- [ ] **Step 4: Run the whole suite.** Run: `npx vitest run`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** with `refactor: combat weapon lines draw from parsed rules; rulesText goes`.

---

### Task 6: The last readers, and the old helpers go

**Files:**

- Modify: `src/tools/army-list-sheet.js` (`weaponLines`: `parseWeaponRules(w.rules ?? [])`; a chip for each part with an `id`, a note's `text` only when ≤ 50 characters, as today), `src/core/rules/rules-at-step.js` (~138: push `parsedRules` parts' `text` where `id` is set), `src/utils/rules.js` (delete `withImpliedRules`), `src/core/rules/step-chips.js` (delete `splitRules` if no caller is left)
- Test: `src/test/weapon-rules-guard.test.js` (create)

**Interfaces:**

- Consumes: everything above.
- Produces: no string-rule helper left outside `src/parsers/weapon-rules.js`.

- [ ] **Step 1: Write the guard test**: read every `.js` file under `src/` except `src/test/` and `src/parsers/weapon-rules.js`; assert none contains `weaponHasRule`, `withImpliedRules`, `splitRules` or `rulesText`.
- [ ] **Step 2: Run it to see it fail.** Run: `npx vitest run src/test/weapon-rules-guard.test.js`. Expected: FAIL, listing the files that still use them.
- [ ] **Step 3: Move the last readers and delete the helpers.**
- [ ] **Step 4: Run every check.** Run: `npx vitest run && npm run typecheck && npx eslint && npx prettier --check .`. Expected: all pass, snapshots unchanged.
- [ ] **Step 5: Commit** with `refactor: no weapon rule is read as a string outside its parser`.
