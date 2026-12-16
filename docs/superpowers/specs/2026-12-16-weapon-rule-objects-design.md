> **Superseded** by `docs/superpowers/specs/2026-12-16-structured-weapon-rules-design.md`: weapon data states its rules and notes, so nothing parses rule text at runtime.

# Weapon rules as objects

## Problem

A weapon's rules are strings, as the data writes them: `"Armour Bane (1). Charge turn only."`, `'Bombardment (3" blast)'`, `"Requires Two Hands. AP -2 vs enemies it charged this turn."`. One string can hold a rule, a parameter and a note. About 16 places read them again, each its own way:

- `weaponHasRule` (utils/rules.js) strips brackets and splits on `.` and `,`.
- The shooting view splits `"X. note"` when X is a known rule; `splitWeaponRules` compares names with their brackets stripped.
- Combat joins the rules into `rulesText` at import (`withRuleFlags`), and its weapon lines split that string again on `,` and `.` outside brackets.
- `withImpliedRules`, the army list and `rules-at-step` read the strings too.

The same question ("does this weapon have Bombardment?") has several answers that can drift apart (Primitive Obsession, Duplicated Code).

## Design

Parse once, when a weapon is resolved, into `WeaponRule` objects; read only those.

```ts
interface WeaponRule {
  text: string; // as written, no trailing full stop: "Armour Bane (1)", "Charge turn only"
  id: string | null; // the special rule's id ("armour bane"); null for a note
  param: string | null; // what its trailing brackets hold: "1", '3" blast'; null if none
}
```

- One parser, `parseWeaponRules(rules: string[]): WeaponRule[]`, in `src/parsers/weapon-rules.js`.
- A resolved weapon (combat or shooting, every source) carries `parsedRules: WeaponRule[]` beside its source `rules: string[]`.
- Rules a rule brings are added by the parser: Bombardment brings Indirect Fire.
- Readers ask by id (`hasWeaponRule(weapon, "cumbersome")`) and draw chips from `id`, notes from `text`.

## Not in scope

- The data files: they keep `rules: string[]` (the authoring format the rules check compares).
- A unit's special rules (already `ResolvedRule` objects) and a mount's rule names.

## Constraint

No change a player sees: the step snapshots stay unchanged at every step of the refactor.
