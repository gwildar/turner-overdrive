# Square Based scenarios

Optional scenario packs from Square Based (Seasonal Battles, free PDF:
https://eg62h75rbop.exactdn.com/wp-content/uploads/2025/06/seasonal-battles-free-v1.pdf).
Drafted 2026-12-02.

## Why

Players at Square Based events (and anyone using their free pack) play one
of its scenarios instead of a bare game with secondary objectives. The app
should get the game set up right, keep the scenario's score, and remind
players of the scenario's rules in the right phase. Square Based update the
pack every year, so next year's pack should be mostly a data change.

## What the pack has (2025, v1)

- Six scenarios, each with three layouts (A, B, C): a map of deployment
  zones and terrain with measurements. Every scenario lasts 6 turns.
  1. Upon the Field of Glory. May include Baggage Trains, Special
     Features, Domination, Strategic Locations (2, 3 or 4).
  2. King of the Hill. The Hill: at the end of each player's turn a single
     Core unit, US 10+, not fleeing, not Stupid, within 9" of the central
     hill's centre controls it (closest; tie → higher US; still tied →
     contested); its player scores 100 VP. Running up-hill: no Vanguard
     moves. May include Baggage Trains, Special Features.
  3. Drawn Battlelines. Deployment: roll-off winner picks a zone; each
     player rolls a D6, and if either rolls a 1 both hold one infantry or
     cavalry unit in reserve (characters may join it). Reserves arrive in
     Compulsory Moves of any turn but the first, from the battlefield edge
     in their own deployment zone. Must include Strategic Locations (3);
     may include Domination, Baggage Trains.
  4. Close Quarter. Bottleneck: the short edges are impassable; no unit
     (fleeing, or arriving from reserve) leaves or enters by them unless
     Ethereal or Fly (X). Must include Strategic Locations (2); may include
     Domination.
  5. A Chance Encounter. The roll-off winner picks zone A1, A2, B1 or B2;
     the opponent takes the opposite one with the same letter. Must
     include Special Features; may include Domination.
  6. Encirclement. May include Strategic Locations (4), Baggage Trains, Special Features.
- Set-up common to all: roll-off winner deploys the first unit; alternate
  units; once deployed, roll-off for first turn, +1 for the player who
  finished deploying first (Scouts included).
- Common objectives: Dead or Fled, The King is Dead, Trophies of War (the
  rulebook's; the app already scores them).
- Secondary objectives: Strategic Locations (X), Special Features, Baggage
  Trains, Domination: the rulebook's, which the app already has. A page of
  diagrams shows where the Strategic Locations (2), (3), (4) markers go.
- Secret objectives: 12 cards (objective and reward). Each player lists six
  in their muster list for an event; at the start of each game they choose
  one face-down; it's revealed and scored at the end, and can't be chosen
  again that event.
- A score sheet: common objectives, King of the Hill, Special Features,
  Baggage Trains, Domination, Strategic Locations per turn, Secret
  objective, totals.

## Goals

- **Set-up right.** On the Scenario Setup screen, an optional Square Based
  pack (any year's, the newest first and chosen by default), then a
  scenario (1–6) and a layout (A–C). The scenario:
  - ticks its required secondaries and locks them on (Strategic Locations
    with its count), offers the ones it allows, and hides the rest;
  - shows the layout's map, tap to open full-screen and zoom;
  - shows its set-up steps (deployment, first turn, its special rules).
    The Deployment step shows the map and the scenario's set-up steps again
    (Scenario 3's reserves roll among them).
- **Scoring.** The app isn't the score sheet: the final, canonical score
  goes into Best Coast Pairings, Good Game Club or Old World Rankings. The
  app helps with two things: what you give your opponent (your losses, as
  today) and what you score from the scenario. Of your opponent's, it
  tracks only the per-turn objectives, so you both agree turn by turn.
  - King of the Hill: like Strategic Locations, each turn records who held
    the hill (you, your opponent, nobody); 100 VP to the holder.
  - Secret objective (yours only): at the start you pick it from the pack's
    list; at the end you record how you did. Rewards come in three kinds,
    set in the pack data (builder's call): fixed (a tick: 150 VP), per time
    (a count: 50 VP each Fated dispel), and tiered (a choice: 2, 3, 4+
    standards for 50, 100, 150 VP).
  - Game over: what you scored from the scenario, in VP: the hill,
    Strategic Locations held (×30), your secret objective; beside the VP
    your losses give away (as today). Baggage Trains, Special Features and
    Domination stay as today's "score by hand" cards.
- **Reminders in the right phase** (the app's "Don't forget" cards, and the
  rules at the step):
  - Scenario 2: no Vanguard moves (Deployment); the hill is scored at the
    end of each turn (Scoring).
  - Scenario 3: reserves may arrive now, not in turn 1 (Compulsory Moves,
    your turn, rounds 2–6); characters may join a reserve unit
    (Deployment). The Deployment step records the reserves roll (someone
    rolled a 1: yes or no); the reminders show only when there are
    reserves (builder's call).
  - Scenario 4: Bottleneck, no leaving by the short edges unless Ethereal
    or Fly (Compulsory Moves, where fleeing units move; and Combat, where
    units flee and pursue).
  - Every scenario: the game lasts 6 turns (the Scoring step of round 6
    says so).
- **Yearly updates.** A pack is a data file. Next year's pack is a new file
  (and its map images); code changes only for a rule of a kind the app
  hasn't seen.
- **Acknowledgement.** The About page credits Square Based for the
  scenarios and maps, with links to the pack and their shop
  (https://thehonestwargamer.com/shop/).

## Non-goals

- Drawing maps from measurements (see Approaches).
- Working out control of the hill, objectives or quarters: players decide,
  the app records it.
- Event-level tracking: the six Secret objectives in a muster list, and
  which have been used at an event.
- A full score sheet, or the opponent's score: their secret objective,
  what they killed, a result or tournament points. That's for the pairing
  apps.
- Changing the existing secondary objectives' rules or VP.

## Anti-goals

- Picking a scenario must stay optional: a game without one works exactly
  as today, with free choice of secondaries.
- A game in progress must not break when a new pack replaces the old one.

## Approaches

### Maps

1. **Images cropped from the pack (chosen).** A script renders the PDF at
   high resolution and crops each layout's map (and the Strategic
   Locations diagrams) to WebP. Exact, cheap, a few minutes a year. Square
   Based's artwork goes in the app: fine with Rob at Square Based (the user
   knows him), with the About credit.
2. Maps drawn from data (zones, terrain, markers): neat, but 18 layouts to
   re-enter by hand each year, and some measurements are to edges and some
   to centres, so positions would be approximate.
3. A link to the PDF only: no upkeep, but you'd open the PDF at the table.

WebP over JPG: the maps are flat colour with small measurement labels,
which JPG blurs; WebP keeps them sharp at JPG-like sizes (PNG is 2–3×
bigger). The format is one setting in the crop script.

### Packs

1. **A data file per pack, the rules as named pieces of behaviour
   (chosen).** The file lists the scenarios, their layouts and images,
   required and allowed secondaries, set-up text, game length, secret
   objectives, and which scenario rules apply ("hill", "reserves",
   "bottleneck", "no-vanguard"); the app implements each kind of rule
   once.
2. Scenarios written in code: fine for one year, rewritten every year.

## Design

- **Data:** `src/data/scenario-packs/square-based-2025.js` (the pack's id,
  name, year, link, scenarios, secret objectives) and an index listing the
  packs, newest first. Scenario Setup offers every pack, older ones too.
  A saved game keeps the pack id it was started with.
- **Images:** `public/scenarios/square-based-2025/s2-b.webp` and the like,
  plus the Strategic Locations diagrams; cached for offline use by the
  service worker like the rest of the app. The crop script lives in
  `scripts/` with the crop boxes for this year's PDF.
- **Saved choice:** the scenario options gain the pack, scenario, layout
  and your secret objective. Turning the pack off returns to today's
  behaviour. Score entries for the hill are saved per turn, next to the
  Strategic Locations score.

## Left to the builder

- How the Scenario screen lays out the pack, scenario and layout choice
  (cards, selects…), and how the full-screen map viewer works.
- Where the hill's per-turn entry sits beside the existing per-turn
  Strategic Locations score (in this pack they never appear together, but
  a later pack might combine them).
- Exact reminder wording.
