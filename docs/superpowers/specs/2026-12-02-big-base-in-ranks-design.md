# Big-base characters in a unit's ranks

Cauldron of Blood, Screaming Bell, Plague Furnace. Approved 2026-12-02.

## Why

These heavy chariots may join infantry of Unit Strength 10+ (Will of the
Gods, Pushed Into Battle) and are "placed in the centre of the front rank".
Their base (60–75 × 100 mm) fills a 3 × 4 block of 25 mm places, which
pushes the rank and file outwards and backwards.

**Revised 2026-12-02:** the block's places do _not_ count toward ranks. The
official FAQ (v1.5.3, "If a unit contains models of two different troop
types…") says the majority's troop type decides the Rank Bonus, and a heavy
chariot has no models per rank. So a rank counts only with enough rank and
file of its own, and the bonus is +1 for each such rank behind the first.

A 60 mm wide base is 2.4 places of 25 mm; rank and file can't stand in the
leftover 10 mm, so it takes 3 files, the same as a 75 mm base.

## Goals

- A joined Cauldron, Bell or Furnace fills 3 places in each of the unit's
  first 4 ranks. Rank and file fill the remaining places, front to back.
- The block's places don't count as models: a rank counts with enough rank
  and file of its own, on the Formations screen and on the in-game combat
  cards (same maths, `formationOf`). The summary says when the ranks beside
  the block fall short.
- A big base only joins a unit of Unit Strength 10+ (checked when joining;
  nothing makes it leave if casualties take the unit below 10).
- The Formations screen draws the block as one 3 × 4 tile in the centre of
  the front rank, among the dots; characters on foot in the front rank sit
  beside it.
- The width can't go below 3 while the block is in the unit.
- In the v1.5.2.2 draft, the Bell may join Clanrats or Stormvermin only, and
  the Furnace Plague Monks only (Skaven Renegades draft, Character Mount
  notes).

## Non-goals

- Base sizes for other models.
- Fighting-rank or Supporting Attacks maths.
- Joining changes for the v1.5 Bell or Furnace (v1.5's text not seen).

## Approaches

1. **A footprint on these three mounts (chosen).** Small, fits the existing
   dot grid, covers every model that needs it.
2. Footprints from base sizes: general, but the app has no base data and
   only three models need it.
3. Maths only, no drawing: cheapest, but loses the picture of the gaps,
   which is the point of the screen.

## Design

- Mount data: `footprint: { files: 3, ranks: 4 }` on the core and draft
  entries for each of the three (Cauldron of Blood, Screaming Bell, Plague
  Furnace).
- `formationOf` takes the footprint from a joined character's mount. The
  block lives in ranks 1–4 only, even when there are too few models to fill
  those ranks. Casualties come off the rank and file only.
- The summary line names the block, e.g. "Cauldron of Blood fills 12
  places".

## Left to the builder

- How the joining exceptions attach per mount (Pushed Into Battle is one
  rule shared by the Bell and the Furnace).
- The tile's exact styling.
