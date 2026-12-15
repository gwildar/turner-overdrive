# Shared Blocks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every panel that lists units returns a plain description, and one renderer in `src/widgets/` draws it in the edge-to-edge look gwildar chose.

**Architecture:** Each panel module gains a `…View(army, …)` function returning a `PanelView`; its existing `render…` export becomes `renderPanel(…View(…))`, so callers (`PANELS`, `opponent-turn.js`) don't change. `src/widgets/` is the only code that writes panel markup; a ratchet test enforces it, with an allowlist that shrinks task by task. Four stages, one PR each.

**Tech Stack:** plain JS ES modules + JSDoc (`npm run typecheck`), Tailwind, Vitest + jsdom, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-shared-blocks-design.md`

## Global Constraints

- Panels: edge to edge, no margin inside, no border, square corners; a panel is `bg-wh-surface` plus its coloured title.
- Rows: full-width `bg-wh-card` bands, each on a 1px black line (`border-t border-black`), text inset `px-3 py-2`.
- Pills: labelled (`CHARGE`, `MOVE`, `LD`, `CR`…), right of the name; a modified value shows `was ▸ now` with `was` struck through.
- The General and the BSB are marked only by 👑 and 🚩: no coloured edge or bar.
- Joined characters: option B, no indent: a muted `Joined: <name> <icons>` strip, then the character's bands at full width.
- Banners: an item chip on the carrier's Command line after `⚑ Standard`; `ITEM_TYPES.banner.icon` becomes 🏳️; struck through with the standard when it's lost; the gold "Banner:" strip goes.
- Icons and colours come only from data (`icon`, `tint`, `ITEM_TYPES`); no rule or item name in `src/widgets/`.
- Fleeing marks a unit's Blessing lost only if it has it now; un-fleeing doesn't restore it; joined characters unaffected.
- Tailwind classes spelled out in full. No rules text from `~/tow-rules/`. No old-save fallbacks (bump `STORAGE_VERSION` if saved state changes shape; this plan shouldn't need to).
- main is protected: each stage is a PR with test, e2e, rules and Workers Builds green; commits end `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Chip coverage:** a rule shown on an earlier panel must still be left off the Units panel, and one no panel showed must still appear there. Tests in Tasks 4 and 8 pin the Units panel's set of chips per step against the step snapshots.
2. **Buttons after the move:** every control (status, Blessing, formation, wounds, casting) must keep its `data-*` hooks, or the tap silently does nothing. Task 8 has a jsdom click test per control kind.
3. **Merged cards** (`merged: true`, several identical units on one card) and **destroyed units** must still be drawn as today (merged count, struck/hidden). Task 7 tests one of each.
4. **Long pills on a phone** (`Fly 10" / 7" · March 14"`): the name must not wrap; the pill shrinks. Task 1's renderer test asserts `whitespace-nowrap` on the name and `min-w-0` on the pill.
5. **Opponent's turn:** the same views serve the opponent's charge (folded), shooting (charge reaction) and combat cards; a view must not read "your turn" state there. Task 10 renders each opponent step through the snapshot test.

## Types (all tasks use these; add to `src/types.d.ts`)

```ts
export interface PanelView {
  colour: PanelColour; // the keys panel() takes: "phase" | "rules" | "magic" | …
  title: string;
  intro?: string; // HTML: a fixed note above the rows (Fear test note)
  rows: RowView[];
  after?: string; // HTML: a body that isn't a unit list (rules tables)
  fold?: { summary?: string; key?: string; open?: boolean }; // drawn with fold()
}
export interface Pill {
  label: string;
  value: string;
  was?: string;
  tint: Tint;
  title?: string;
}
export type Tint =
  | "accent"
  | "movement"
  | "combat"
  | "shooting"
  | "magic"
  | "strategy"
  | "muted";
export interface Line {
  lead?: string;
  text: string;
  tint?: Tint;
  icon?: string;
}
export interface Control {
  label: string;
  data: Record<string, string>;
  pressed?: boolean;
  look?: "on" | "off" | "lost" | "pending";
  title?: string;
  note?: string;
}
export interface Counter {
  label: string;
  value: number;
  minus: Record<string, string>;
  plus: Record<string, string>;
}
export interface WeaponLine {
  label?: string;
  cells: { text: string; tint?: Tint }[];
  name: string;
  chips: Chip[];
}
export interface Entry {
  title: string;
  detail?: string;
  chips: Chip[];
  controls: Control[];
}
export type Band =
  | { kind: "lines"; lines: Line[] }
  | { kind: "chips"; chips: Chip[] }
  | { kind: "controls"; counter?: Counter; controls: Control[]; lines: Line[] }
  | { kind: "weapons"; weapons: WeaponLine[] }
  | { kind: "effects"; effects: ActiveEffect[] }
  | { kind: "entries"; entries: Entry[] }
  | { kind: "table"; table: RulesTable };
export interface RowView {
  unitId: string;
  name: string;
  count?: string;
  icons: string; // icons: roleIcons(u)
  pills: Pill[];
  lines: Line[];
  chips: Chip[]; // the head band
  bands: Band[]; // further bands, in order
  joined: RowView[]; // option B, after the bands
  struck?: boolean; // destroyed / slain
}
```

`Chip` moves from its JSDoc typedef in `chips.js` to `types.d.ts` (re-exported name unchanged). `Line.text`, `Entry.detail` and `Control.note` are plain text; the renderer escapes nothing it didn't already (names come from data, as today).

## File structure

- Create `src/widgets/render.js`: `renderPanel(view: PanelView | null): string`, `renderRow(row: RowView): string`.
- Create `src/widgets/blocks.js`: `pill(p: Pill)`, `chipStrip(chips: Chip[])` (wraps `renderChip` + inline lines, as `chipsHtml` does), `band(b: Band)`, `control(c: Control)`, `counter(c: Counter)`, `weaponLines(ws: WeaponLine[])`, `lines(ls: Line[])`.
- Modify `src/context/panel.js`: the frame loses `rounded-lg border p-4`; `bare` goes; `fold()`/`subFold()` keep folding.
- Modify each panel module named in its task (view function + thin `render…` wrapper).
- Create `scripts/step-shots.mjs`: phone-width (390px) PNGs of every step in `.superpowers/step-snapshots/*.txt`, drawn with `dist/assets/*.css`, into a folder given as argument. Dev tool, no tests.
- Tests: `src/test/widgets.test.js` (renderer), `src/test/panel-views.test.js` (views), `src/test/blessing-flee.test.js`, ratchet in `src/test/data-driven.test.js`.

---

## Stage 1 — renderer and simple panels (PR 1)

### Task 1: Renderer, frame, ratchet, banner icon, screenshot script

**Files:** Create `src/widgets/render.js`, `src/widgets/blocks.js`, `scripts/step-shots.mjs`, `src/test/widgets.test.js`. Modify `src/types.d.ts`, `src/context/panel.js`, `src/context/chips.js` (Chip typedef → types), `src/data/item-types.js:25`, `src/test/data-driven.test.js`.

**Interfaces:** Produces the types above, `renderPanel`, `renderRow`, and the blocks in `blocks.js`.

- [ ] **Step 1: Write the failing renderer tests** in `src/test/widgets.test.js`:
  - `renderPanel(null)` is `""`; a view with no rows and no `after` is `""`.
  - A panel's markup has `bg-wh-surface`, and no `rounded`, `border-wh-` or `p-4` on the panel element.
  - Each row's outer element has `bg-wh-card border-t border-black px-3 py-2`.
  - The name span has `whitespace-nowrap`; the pills' wrapper has `min-w-0`.
  - `pill({label:"Ld", value:"7", was:"6", tint:"accent"})` contains `line-through` around `6` and `▸`.
  - A row with `joined: [paladin]` renders, after the unit's bands, a strip with text `Joined: Paladin 🚩` in `text-wh-muted`, then Paladin's head band; no `pl-`/`ml-` indent class on either.
  - A `controls` band renders each `Control.data` as `data-*` attributes (`{statusUnit:"u1", status:"fleeing"}` → `data-status-unit="u1" data-status="fleeing"`) and `aria-pressed` from `pressed`.
  - `ITEM_TYPES.banner.icon === "🏳️"`.
- [ ] **Step 2: Run** `npx vitest run src/test/widgets.test.js` — Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the types, `blocks.js`, `render.js`, the banner icon, and the frame change in `panel.js`. `renderPanel` draws `fold()` when `view.fold` is set, else the frame; tints map to the `text-wh-phase-*`/`text-wh-accent`/`text-wh-magic`/`text-wh-muted` classes, spelled out.
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Ratchet.** In `data-driven.test.js` add "panel markup lives in src/widgets/": no file under `src/context/` or `src/screens/` contains `bg-wh-card`, except an allowlist `PANEL_MARKUP_ALLOWED` naming today's offenders (list them from `grep -l bg-wh-card src/context src/screens`), each with `// until Task N`. The list only shrinks. Run it — Expected: PASS.
- [ ] **Step 6: Write `scripts/step-shots.mjs`** (Playwright, `--out <dir>`, 390px wide, one PNG per army and step). Take the "before" shots once, from main: `git worktree add ../to-main origin/main`, copy the script in, and there run `npm ci && npm run build && npx vitest run src/test/step-snapshots.test.js && node scripts/step-shots.mjs --out /tmp/claude-1000/s/523897159497/scratchpad/shots-before`, then `git worktree remove ../to-main`. Expected: a PNG per step.
- [ ] **Step 7: Run** `npm test && npm run typecheck && npm run lint` — Expected: all pass except step snapshots that changed with the frame; update them with `npx vitest run src/test/step-snapshots.test.js -u` and check the diffs in `.superpowers/step-snapshots/` are only frame classes.
- [ ] **Step 8: Commit** `feat: shared blocks renderer and edge-to-edge panel frame`.

### Task 2: Rally Leadership, Movement, Reserve Move

**Files:** Modify `src/context/combat-weapons.js` (`renderCombatLeadershipContext` at :1313 → `leadershipView`), `src/context/movement.js` (`movementStatsView`, `reserveMoveView`). Test: `src/test/panel-views.test.js`.

**Interfaces:** Consumes Task 1. Produces `leadershipView(army, title, opts): PanelView | null`, `movementStatsView(army): PanelView | null`, `reserveMoveView(army): PanelView | null`.

- [ ] **Step 1: Failing tests** (Bretonnian Exiles fixture, `loadArmy("bretonnian-exiles")`, `setStepInfo(stepInfo(army, <step>, <phase>))`):
  - Rally: the Yeomen Guard row has `pills[0]` `{label:"Ld", value:"7", was:"6"}` and `icons` containing 🎺; the Paladin row's `icons` contains 🚩 and its `chips` names include "Hold Your Ground".
  - Movement: Pegasus Knights' pill is `{label:"Move", value:'Fly 10" / 7" · March 14"'}`; Yeomen Guard's `'4" · March 8"'`.
  - Reserve Move: one row, Mounted Yeomen x6, pill value `8"`; `intro` holds the existing explanation.
- [ ] **Step 2: Run** `npx vitest run src/test/panel-views.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the three views from the existing row data (`movementOf`, `packMovement`, the leadership rows); the `render…` exports become `renderPanel(view)`. Effect lines (`unitEffectLines`) become an `effects` band: export `unitEffects(army, unitId, only): ActiveEffect[]` from `effects.js` (the list `unitEffectLines` draws now).
- [ ] **Step 4: Run** the test — Expected: PASS. Remove `movement.js` from `PANEL_MARKUP_ALLOWED` if it no longer contains `bg-wh-card` (combat-weapons.js stays until Task 7).
- [ ] **Step 5:** `npx vitest run src/test/step-snapshots.test.js -u`; check the changed steps are only Rally/Command, Remaining Moves and Reserve Moves. Commit `feat: rally, movement and reserve move panels from descriptions`.

### Task 3: Charge, Flee, Random Movers

**Files:** Modify `src/context/charge.js` (`chargeView(army, {folded})`), `src/context/flee.js` (`fleeView`), `src/context/random-mover.js` (`randomMoverView`). Test: `src/test/panel-views.test.js`.

- [ ] **Step 1: Failing tests** (Exiles, declare-charges step):
  - The Paladin row's pill is `{label:"Charge", value:'Fly 22" / 19"'}`; its chips include Swiftstride and Impetuous; Impetuous's must-not-miss text is in `lines` (from the chip's `inline` text), not between rows.
  - `intro` is the Fear test note; a Fear-immune unit has a `Line` `No Fear test (causes Terror)` (The Green Knight).
  - A unit with joined characters: its joined characters are listed in `joined` (as rows with no pill), not as a muted name line.
  - `chargeView(army, {folded:true}).fold` is set (the opponent's turn).
  - Flee: one row per unit group as today, pill `{label:"Flee", value:"2D6 + D6 optional"}`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**; drop the `chargeTags` HTML path for chip-less steps: off a chip step, `chargeMods` become `lines` (`Line{lead: tag, text}`).
- [ ] **Step 4: Run** — Expected: PASS. Shrink the allowlist. Update snapshots (only charge, flee, random-mover steps and the opponent's movement change). Commit `feat: charge, flee and random mover panels from descriptions`.

### Task 4: Units panel, then PR 1

**Files:** Modify `src/context/chips.js` (`unitsView(army, info, title, {extraBands})`; `renderUnitsPanel` wraps it), `src/context/panels.js` (`units-regrowing-wounds` passes a `controls` band with a `Counter` built from `renderRegrowWounds`'s data — move that data into `regrowWoundsCounter(unit): Counter` in `losses.js`).

- [ ] **Step 1: Failing tests:** for every step in the Exiles and Trolls snapshot runs, the Units panel's rows and their chip names equal what `renderUnitsPanel` showed before this task (capture today's list in the test as a literal for two steps: Exiles start-of-turn and Trolls command); rows have no pills; the War Hydra (Dark Elves fixture, command step) row has a `controls` band whose counter has `data-regrow-unit` hooks.
- [ ] **Step 2: Run** — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** — Expected: PASS; snapshots updated (Units panels only).
- [ ] **Step 5: PR 1.** `git merge origin/main`; `npm test && npm run typecheck && npm run lint && npm run test:e2e`; rules gate (`node scripts/rules-gate/check-verbatim.mjs --snapshot ~/tow-rules --repo . --base origin/main`). Take after-shots (`scripts/step-shots.mjs --out …/shots-after-1`), publish a private before/after page as an artifact (both PNG folders, one section per changed step), push, open the PR "Shared blocks (1/4): renderer and simple panels" with the artifact link and the list of changed steps; wait for checks; then ask gwildar to look at the before/after page, and merge on their OK (the look changes, so this merge waits for them).

## Stage 2 — Shooting and Magic (PR 2)

### Task 5: Shooting

**Files:** Modify `src/context/shooting.js` (`shootingView(army, {chargeReaction})`).

- [ ] **Step 1: Failing tests** (Exiles shoot step): the Bombard row has a `weapons` band with two `WeaponLine`s, `Bombard` cells `['48"', 'S8', 'AP-3']` and `Grapeshot` `['12"', 'S4', 'AP-1']`, chips Armour Bane (2), Cannon Fire, Multiple Wounds (D3+1) on Bombard; the Bombard Misfire Table is a `table` band (or the panel's `after`) with the same rows as today; Peasant Bowmen's line has `BS3` as its first cell; a shared rule between a group's weapons (Volley Fire) appears once, in the row's chips.
- [ ] **Step 2–4:** FAIL → implement from `shootingRows`/`splitWeaponRules`/`groupChips` → PASS. Allowlist and snapshots (shoot steps, opponent's charge reaction). Commit.

### Task 6: Magic, then PR 2

**Files:** Modify `src/context/magic.js` (`magicView(army, stepId, types)`, `opponentMagicView(army, info, opts)`), `src/context/panels.js` (the "No spells chosen" fallback becomes a `PanelView` with `after`).

- [ ] **Step 1: Failing tests** (Exiles conjuration and remaining-moves): the Outcast Wizard row's pill is `{label:"Lvl", value:"3"}` with a `Line` for the casting bonus (`+2 to cast`); each spell is an `Entry` in an `entries` band with its cast `Control` carrying today's `data-*` hooks from `spellCastControl`; auras are an `entries` band.
- [ ] **Step 2–4:** FAIL → implement (`spellCastControl` returns a `Control`; its HTML callers use `control()`) → PASS. Snapshots (magic steps only).
- [ ] **Step 5: PR 2**, as Task 4 Step 5, "Shared blocks (2/4): shooting and magic".

## Stage 3 — Combat card (PR 3)

### Task 7: Combat card bands

**Files:** Modify `src/context/combat-weapons.js` (`combatView(army)`; `cardRow(card: CombatCard): RowView`, `charRow(ch: CombatCharacter): RowView`; `renderCombatWeaponsContext` wraps; leftover HTML helpers — `renderWeaponTable`, `statRow`, `renderRanksRow`, `renderBanners`… — go).

**Interfaces:** Produces `cardRow`, `charRow` (Task 8 nests with them).

- [ ] **Step 1: Failing tests** (Exiles choose-fight):
  - Paladin: `pills` `[{label:"CR", value:"+1"}, {label:"Ld", value:"8"}]`; head `lines` hold the defence line `T4 W3 🛡️AS 3+ · ✨MR −2` (icons from the stat data, as today) and `Hold Your Ground` as `Line{lead, text}`; bands in order `controls`, `weapons`, `chips`.
  - Its `controls` band: a `Counter` labelled Wounds with today's hooks; Controls Slain and Standard lost with `data-status-unit`/`data-status`; the formation line as a `Line`.
  - The Green Knight's `weapons` band: Rapid Strikes cells `['I6','A4+D6','WS7','S4','AP-1']`, chips ✨ Magical Attacks; the Shadow Steed's line is named "The Shadow Steed", cells `['I4','A1','WS4','S4','-']`.
  - The Terror note sits in the last band's lines, not between cards.
  - A merged card (two identical Peasant Bowmen x12) is one row whose `count` reads as today; a destroyed unit's row is `struck` (or absent, as today — match today).
- [ ] **Step 2–4:** FAIL → implement → PASS. Snapshots: combat steps, yours and the opponent's. Commit.

### Task 8: Nesting B, banners on the Command line, Blessing toggle, click hooks

**Files:** Modify `src/context/combat-weapons.js` (joined characters → `row.joined` via `charRow`; banners into the Command `Line` as item chips; `renderBlessing` → `blessingControl(blessing, unitId): Control | null` in the `controls` band), `src/context/formation.js` (unchanged handlers; verify only). Test: `src/test/panel-views.test.js`, `src/test/combat-controls.test.js`.

- [ ] **Step 1: Failing tests:**
  - Knights of the Realm x7 with the Paladin joined (`saveCharacterAssignments({"paladin.jbbeiara": "mounted-knights-of-the-realm.elpexdyx"})`, Bretonnia fixture): the Knights' `joined[0].name` is "Paladin" with its own `controls` band (Wounds counter, Slain, Standard lost, its Blessing control).
  - Rendered, the Knights' markup has `Joined: Paladin 🚩` after the Knights' chip band and no indent classes.
  - The Paladin (Exiles) with the Errantry Banner: the Command line chips include `🏳️ Errantry Banner` with its label `+1S on charge`; no `Banner:` strip anywhere in the panel's markup.
  - With `saveUnitStatus(id, "standardLost", true)`, the Command line's Standard and banner chips are both struck through.
  - Blessing control looks: has → `look:"on"`, `data-blessing-action="lose"`; lost → `look:"lost"`, note `lost`; Exiles not earned → `look:"pending"`, note `not yet earned (Reclaimed Glory)`.
  - `combat-controls.test.js`: render the combat step into the app, call the screen's binder, click each control kind (Wounds +, Fleeing, Slain, Standard lost, Blessing, formation switch) and assert the matching state function saw it (`getUnitStatuses()`, `getBlessingLost()`, the formation store).
- [ ] **Step 2–4:** FAIL → implement → PASS. Remove `combat-weapons.js` from the allowlist. Snapshots. Commit.

### Task 9: Fleeing takes the Blessing, then PR 3

**Files:** Modify `src/context/blessing.js` (`fleeingLosesBlessing(army, unit): boolean`), `src/context/formation.js:155-167` (the status handler: when `flag === "fleeing"` and turning on, and `fleeingLosesBlessing`, also `saveBlessingLost(id, true)`). Test: `src/test/blessing-flee.test.js`.

- [ ] **Step 1: Failing tests:**
  - Bretonnia (prayed): marking Knights of the Realm Fleeing marks their Blessing lost; un-marking Fleeing leaves it lost; the toggle's restore brings it back.
  - A Grail Vow unit (`keepsBlessing`) marked Fleeing keeps it.
  - Exiles: a unit that hasn't earned it, marked Fleeing, is not in `getBlessingLost()`, and can still be marked earned afterwards; one that has earned it loses it.
  - A Paladin joined to fleeing Knights keeps his own Blessing.
- [ ] **Step 2–4:** FAIL → implement (`fleeingLosesBlessing` = `prayedForBlessing(unit) && isBlessed(army, unit)`; reads fields, no names) → PASS. Add a line to `WHATS_NEW_FIXES` only at release time (not here). Commit.
- [ ] **Step 5: PR 3**, as Task 4 Step 5, "Shared blocks (3/4): the combat card".

## Stage 4 — everywhere else (PR 4)

### Task 10: Opponent's turn, Losses, Army Status

**Files:** Modify `src/screens/opponent-turn.js` ("Your Units" via `unitsView`), `src/context/losses.js` (`lossesView`, `armyStatusView`; `renderCasualtyControls` → `controls` bands), `src/context/scoring` callers unchanged.

- [ ] **Step 1: Failing tests:** opponent's movement shows the folded charge view; Losses rows carry each unit's casualty `Counter` with today's hooks and a VP `Line`; Army Status rows are unit rows with a pill `{label:"VP", …}`.
- [ ] **Step 2–4:** FAIL → implement → PASS. Allowlist, snapshots (opponent steps, scoring). Commit.

### Task 11: Deployment and Unit Assignment, then PR 4

**Files:** Modify `src/screens/deployment.js`, `src/screens/unit-assignment.js`: their unit lists become `renderRow(RowView)` calls (rows built in the screen; their controls as `Control`s).

- [ ] **Step 1: Failing tests:** each screen's unit list has `bg-wh-card border-t border-black` rows and no `rounded` on them; Unit Assignment's join buttons keep their `data-*` hooks (click test: assigning a character updates `getCharacterAssignments()`).
- [ ] **Step 2–4:** FAIL → implement → PASS. `PANEL_MARKUP_ALLOWED` is empty: replace it with a plain assertion. e2e passes (`npm run test:e2e`). Commit.
- [ ] **Step 5: PR 4**, as Task 4 Step 5, "Shared blocks (4/4): the rest".
