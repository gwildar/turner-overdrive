# Shared blocks: every panel drawn from one description

The second half of the data-driven refactor (#416–#421). That refactor made
the data decide _what_ each step shows. This one makes one renderer decide
_how_ it looks.

## Intent

The app is an opinionated design whose user is gwildar. Nobody arranges,
hides or reorders panels: the steps in `src/phases.js` keep their fixed
panel lists. The aim is **uniformity**. Today, one unit is drawn slightly
differently on the Charge, Movement, Rally, Shooting and Combat panels, each
by its own markup. After this work, every panel is built from the same few
blocks, so a fix or a new rule lands once and shows everywhere, and the
screens look like one app.

The screens are **meant to change**: converging the panels is the point.
Every changed snapshot is a deliberate design change that gwildar reviews.

## Goals

- One look for every panel that lists units (below), set by one renderer.
- Panels stop writing markup: each returns a plain description, and the
  renderer draws it.
- Icons and colours come only from data (rule and item `icon` / `tint`
  fields, `ITEM_TYPES`). No block hard-codes an icon or a colour for a
  particular rule or item.
- Tests check descriptions ("the Knights' pill reads CR +2"), with a few
  renderer tests for the markup.

## Non-goals

- Players choosing, reordering or hiding panels.
- Screens that draw no units: About, Feedback, Upload, the game-over
  summary and the setup forms stay as they are.
- New rules features, except the one fix below (the Blessing).
- A component library or framework (Lit, React…): plain functions
  returning strings, as now.

## Anti-goals (a failure even if it works)

- Options on the blocks that recreate today's per-panel differences. If a
  panel needs a different look, that is a design question for gwildar, not
  a flag.
- Any rule-specific or item-specific branch in the renderer. Variation
  lives in the description, and the description is built from data fields.
- Information lost in the move: everything a card shows today (Blessing,
  Terror note, command rules, banner, formation, model counter…) has a
  place in the new layout.

## The look (decided with gwildar, from mockups)

**Panels.** Edge to edge: no margin inside, no border, square corners. A
panel is its background (`bg-wh-surface`) and its coloured title (the phase
colour, as `panel()` picks it today). Panels are separated by a small gap of
page background.

**Unit row** (option "A" in the mockups). Each unit is a full-width band
(`bg-wh-card`), separated from the band above by a **1px black line**. Text
keeps a small inset (`px-3 py-2`).

```
┌──────────────────────────────────────────────┐
│ Pegasus Knights x6            (CHARGE Fly 19") │  name + role icons + count | pill(s)
│ 💨 Swiftstride  Veteran                        │  chips
├──────────────────────────────────────────────┤  1px black
│ Yeomen Guard x33 🎺               (LD 6▸7)     │
│ Levies  Peasantry                              │
└──────────────────────────────────────────────┘
```

- Left: name (semibold), role icons (👑 General, 🚩 BSB, ✨ wizard, 🎺 …),
  model count (muted). The name stays on one line; the pill shrinks.
- Right: the step's number in a **labelled pill** (`CHARGE`, `MOVE`, `LD`,
  `CR` …), as Rally Leadership draws it today, including the struck-through
  "6 ▸ 7" for a modified value. A row can have more than one pill
  (`CR +1` `LD 8`).
- Under it: optional text lines (a command rule such as Hold Your Ground,
  a must-not-miss rule such as Impetuous), then the chip strip.
- The General and the BSB are marked **only** by 👑 and 🚩: no coloured
  edge or bar anywhere (today's gold and red left edges go).

**Combat card.** The same unit row on top, then one band per block, each on
a 1px black line:

1. **Head**: the unit row, plus a defence line (`T4 W3 🛡️AS 3+ · ✨MR −2`,
   icons from data) with points and US on the right, plus the Command line
   and command-rule lines.
2. **Controls**: Wounds or Models −/+, Fleeing, Slain or Destroyed,
   Standard lost, and the **Blessing toggle**; then the formation line.
3. **Weapons**: one line per weapon profile (`I A WS S AP name`) with its
   chips and notes after its name in the same row, wrapping only when
   there's no room (changed during stage 4, at gwildar's request); a
   model's or mount's name as a small label above its profiles.
4. **Rules**: the chip strip, plus notes such as Terror's.

**A unit with a character in it** (option "B"). No indent. After the unit's
own bands comes a neutral strip, `Joined: Paladin 🚩 BSB` (muted, not red),
then the character's bands at full width, built the same way as any combat
card. Several characters: one strip each, in today's order.

**Banners.** A banner is an item chip like any other, on its carrier's
Command line, after the standard bearer:

```
Command: 🏆 First Knight · ⚑ Standard  🏳️ Errantry Banner +1S on charge
```

- The banner item type's icon becomes 🏳️ (`ITEM_TYPES.banner.icon`); 🚩 is
  the BSB's alone.
- When "Standard lost" is pressed, the Standard and its banner are struck
  through together.
- A BSB carrying a magic banner shows it on its own Command line.
- Today's gold "Banner:" strip goes.

**Icons and colours.** Every chip shows its rule's or item's `icon` and
`tint` from data, on every panel: 👻 Ethereal, 💀 Terror (red), 😨 Fear,
✨ Magical Attacks, ⚜️ Virtues, 💨 Swiftstride, item-type icons and the
magic-item blue.

## The Blessing fix (in this plan)

The Blessing of the Lady toggle keeps its three states (has it: purple;
lost: struck through, "lost"; Exiles not yet earned: dashed, "not yet
earned (Reclaimed Glory)") and moves into the controls band. New rule
behaviour: **marking a unit Fleeing marks its Blessing lost** (the rules:
a unit that flees loses it). Un-marking Fleeing does not bring it back;
the toggle's "restore" still undoes a mistake. Characters with the unit
are not affected by the unit fleeing through this fix (they lose it by
refusing a challenge, tapped by hand as today).

## Approaches considered

1. **Shared drawing functions**: `unitRow()`, `pill()`, `band()` … called
   by each panel's own code. Smallest step, but each panel still decides
   layout, so they drift apart again.
2. **Panels return descriptions; one renderer draws them** (chosen,
   Claude's recommendation, gwildar agreed). Panels can't diverge because
   none writes markup; tests read descriptions; "data drives the UI" goes
   down to the screen. Costs more up front: the description must cover the
   combat card's controls, nesting and toggles.
3. **A component library** (Lit or similar). Dropped: a new dependency and
   a rewrite of how screens mount, for nothing 2 doesn't give.

## The design of approach 2

**Description.** A panel function returns a `PanelView` (JSDoc types in
`src/types.js`, alongside the existing types), roughly:

```
PanelView  { colour, title, intro?, rows: RowView[], after?: string }
RowView    { unitId, name, icons, count?, pills: Pill[], lines: Line[],
             chips: Chip[], bands: Band[], joined: RowView[] }
Pill       { label, value, was?, tint }
Band       { kind: "defence" | "controls" | "weapons" | "rules" | "toggle" | …, … }
```

The exact shape is the builder's, under these constraints: plain data
(no HTML strings inside, except `after`/`intro` for panels whose body is
not a unit list, such as the rules tables); chips are the existing `Chip`
objects from `chips.js`; controls carry the same `data-*` hooks the
handlers in `formation.js` and elsewhere use today, so the click handlers
don't change.

**Renderer.** `src/widgets/` holds the renderer, `renderPanel(view)`, and
its blocks (row, pill, band kinds, chip strip, toggle, weapon lines). It
is the only code that writes panel markup. `panel()` in
`src/context/panel.js` becomes its frame (edge to edge, no border).

**Panels.** Each `PANELS` entry in `src/context/panels.js` returns a
`PanelView` (or null), and `renderStepPanels` renders it. Panel modules
keep computing what they compute today (charge ranges, leadership,
weapons); only the markup leaves them.

**Chip coverage keeps working.** The "Units" panel shows the chips no
earlier panel showed (`markShown`, `claimChip`, `remainingChips` in
`chips.js`). Building a description must claim chips exactly as rendering
does today, so the Units panel's contents don't change by accident.

## Stages (one PR each)

Each PR updates the step snapshots on purpose, and its description carries
before/after screenshots (phone width, Playwright) of every panel it
changes, for gwildar to check.

1. **Renderer and simple panels.** Types, `src/widgets/`, the new frame;
   Rally Leadership, Movement, Charge, Reserve Move, Flee, Random Movers
   and Units. The 🏳️ banner icon.
2. **Shooting and Magic.** Weapon lines (shared with combat), misfire and
   attack tables staying as the rules table they are today.
3. **Combat card.** Head, controls, weapons and rules bands; nesting B;
   banners on the Command line; the Blessing toggle in the controls band
   and Fleeing losing the Blessing.
4. **Everywhere else that lists units.** The opponent's turn, Losses,
   Army Status, Deployment, Unit Assignment.

The ratchet test (`src/test/data-driven.test.js`) gains a check that no
module outside `src/widgets/` writes panel markup (for example: no
`bg-wh-card` outside `src/widgets/`), tightened stage by stage.

## Constraints

- Plain JS ES modules with JSDoc, checked by `npm run typecheck`; Vite,
  Tailwind (classes spelled out in full so Tailwind keeps them), Vitest +
  jsdom, Playwright e2e.
- main is protected: a PR per stage, with its checks green (test, e2e,
  rules, Workers Builds).
- Rules in data: no rule or item name in the renderer; new behaviour (such
  as Fleeing losing the Blessing) reads data fields (`keepsBlessing`,
  `prayedBlessing`…), not names.
- No backward compatibility for old saves: bump `STORAGE_VERSION` if saved
  state changes shape.
- No rules text copied from `~/tow-rules/`.

## Calls made in writing this up (Claude's, for gwildar to check)

- **Fleeing only takes a Blessing the unit has.** An Exiles unit that
  flees before earning it isn't marked lost, so it can still earn it later.
- **Joined characters keep their own Blessing toggle**, in their own
  controls band, as today.
- **The opponent's combat cards change in stage 3**, with yours: they come
  from the same code. Stage 4 covers the rest of the opponent's turn.
- **Shooting's weapon lines use the same weapons band** with their own
  columns (`BS`, range, `S`, `AP`), given by the description.
- **Folding panels** (`fold()`, `subFold()`, such as the Rules Summary)
  keep folding; the frame loses only its margin, border and corners.
- **The Units panel's rows have no pill**: there's no step number to show.

## Left to the builder

- The exact `PanelView` / `RowView` / `Band` shapes and file split inside
  `src/widgets/`.
- How each panel's current calculations map into descriptions.
- Spacing and type sizes within the look above (match the mockups:
  `px-3 py-2`, `text-sm` names, `text-xs` mono pills, `text-[11px]` chips).
- Order of panels within a stage.
