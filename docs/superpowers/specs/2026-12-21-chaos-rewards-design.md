# Chaos Rewards: enter the rolls at deployment

## Intent

Narrative play: each Champion or Chieftain of Ruin rolls 2D6 on the Chaos
Rewards table 3 times, plus once per reward bought. The player rolls real
dice and, on the Deployment screen, taps the reward each roll gave. For the
rest of that game the app applies the rewards to the character: profile,
combat card and phase reminders.

Goals: enter rewards in one place; see the changed profile at once; the
rest of the app uses the changed character with no special cases.
Non-goals: rolling dice in the app; campaigns that carry rewards between
games; matched play.
Anti-goals: rule logic in code per reward (everything comes from data).

## Approaches

- **A, tap the total (2 to 12) per roll.** Matches the dice, but 11 buttons
  a roll.
- **B, tap the reward in the table (chosen).** Reuses the table already
  shown at deployment; you read the reward as you pick it; a count shows
  rolls left.

How it reaches the rest of the app (one sensible way): apply the stored
rewards when the army is loaded (`loadStoredArmy`, beside
`applyActiveLores`), so every screen sees the changed character.

## Design (agreed on the mockup)

- **Data** (`src/data/special-rules/common.js`, rule "chaos rewards"):
  - `rewards: { units: ["champion-of-ruin", "chieftain-of-ruin"], rolls: 3, bought: "Chaos Rewards" }`:
    which units roll, the base number of rolls, and the counted list option
    that adds rolls.
  - Each table row gains `reward`: `statMods` (e.g. `{ WS: 1 }`), `rules`
    (rule names gained), `d3` ("A" or "AP": needs a D3), `max` (caps,
    e.g. `{ T: 7, A: 7 }`). Generic fields, read generically.
- **Who has it**: the units the rule names have it whether or not the list
  bought rolls (granted from the rule's data in `specialRulesOf`). Rolls =
  `rolls` + the list's counted `bought` option (Old World Builder's
  `counted`; Battle Builder lists get the base 3 unless its conversion
  records the count).
- **Stored**: a new per-game key in `KEY_SCOPES.units`
  (`chaosRewards: { [unitId]: [{ roll, d3? }] }`), so a new game clears it.
- **Applied** (`applyChaosRewards`, called in `loadStoredArmy`): stat mods
  with their caps, rules gained (resolved like any rule; a rule gained a
  second time gives -1 Ld instead, as the table says), melee weapons' AP
  improved by the D3 (Deadly Precision; shooting weapons untouched).
- **Screen** (Deployment, above the deployment sequence): a flat
  edge-to-edge Chaos Rewards panel, purple top line. Per character: name,
  "N of M rolls left", the profile with changed values in gold, a line of
  rules and AP gained, chips for rewards taken (× takes one off), then the
  table as tappable rows (×count beside a row taken). Rows needing a D3 open
  a 1/2/3 picker under the row. The table greys out when no rolls are left.
  Editing happens only here.

## Left to the builder

Names of helpers and files; test fixtures (the Heralds of Darkness list's
Champion of Ruin, with `stackableCount` set in the test).
