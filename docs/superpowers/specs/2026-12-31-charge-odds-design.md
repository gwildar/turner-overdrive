# Charge odds: one fight, before a game

Status: waiting for approval

## Why

Before a game, a player wants to know which charges against the opponent's list are good ones. The app reads both army builders' files and already works out each unit's fighting numbers, so it can play the fight many times and count what happens.

## Goals

- Load an opponent's list beside your own.
- Pick one of your units and one of theirs. See the chance to win, draw and lose the first round, the chance that the loser breaks, and the average Wounds each way.
- Say, on every result, which rules were not counted.

## Not in this version

- The whole-army grid (the next step, on the same engine).
- Use during a game: recorded losses and spells in play are ignored.
- The chance that the charge reaches. The odds are for a charge that makes contact.
- Flank and rear charges, several units in one combat, Stand & Shoot, Counter Charge, spells, terrain, a second round.

What would make it a failure: a confident percentage that is wrong, with nothing to show why.

## Approaches

| Way                                 | For                                                 | Against                                                                   |
| ----------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------- |
| **A. One fight in detail (picked)** | Each number can be checked against a fight you know | One pair at a time                                                        |
| B. Whole-army grid                  | Shows good and bad match-ups at once                | A wrong number hides easily; needs defaults for every pair. Comes after A |
| C. Average Wounds only              | Smallest job                                        | Hides the risk, and gives no true chance to win                           |

In A, the odds come from playing the fight, not from a formula. Initiative order, a dead model's lost attacks and the challenge all change what follows them, and dice rolls in order handle that simply.

## What you see

A **Charge odds** button on the army summary opens a new screen. First it asks for the opponent's file. Then:

    Your unit    [Grail Knights        v]
    With         [Paladin              v]
    Weapon       [Lance                v]
    Width 6      In contact 6

    Their unit   [Chaos Warriors       v]
    With         [no character         v]
    Weapon       [Hand weapon, shield  v]
    Width 6      In contact 6

    Who charges  (o) You   ( ) Them
    Distance     1"   2"  [3"+]
    Challenge    [Paladin v Champion   v]

    Win 68%    Draw 7%    Lose 25%        (example numbers)
    They break 31%      You break 6%
    Wounds: 5.2 dealt, 2.1 taken

    Not counted: 2 rules                  >

- The result changes as you change a choice.
- **Distance:** a charger gets +1 Initiative for each full inch it moved, up to +3, so three buttons cover it.
- **In contact:** a model in base contact makes all its Attacks; the rest of the fighting rank makes one each. It starts from the two widths and the units' base sizes, and you can correct it.
- **Challenge:** none, accepted (who fights whom), or refused (who retires). A retired model does not fight, and its unit loses its Leadership and rules.
- **Near the General / Battle Standard:** a switch for each side, off at first, because they change only the Break test.

## How the fight is played

Once for each run, following the rules in order:

1. Impact Hits, if the charger has them.
2. Each Initiative value from highest to lowest: hit, wound, armour, Ward, Regeneration. Equal values strike together. Models slain first lose their attacks, and those that step forward don't fight.
3. Stomp Attacks.
4. The combat result: Wounds, ranks, standards, overkill in a challenge, and the bonuses the card already knows.
5. The loser's Break test: breaks, falls back or gives ground.

Models slain are taken from the ends of the fighting rank, as the rules say. Outside a challenge, rank and file attack rank and file, and a character attacks the unit.

10,000 runs put a result within about 1 point of the true chance, 19 times in 20. Results show as whole numbers.

## Special rules

Each rule that acts in combat is one of three kinds:

- **Counted:** its data says what it does in a fight, in a new field on the rule. The engine reads the field, never the rule's name.
- **No effect here:** it can't change this fight (Resolute changes only Flee and Pursuit rolls). It is not listed.
- **Not counted:** everything else. The result lists it, with a link to its text.

A rule is "not counted" until someone marks it, so a forgotten rule shows itself.

The first set is about 30 common rules: Hatred, Armour Bane, Fight in Extra Rank, Strike First and Last, First Charge, Furious Charge, Killing Blow, Poisoned Attacks, Multiple Wounds, Stubborn, Unstable, Warband and so on. Across the 770 units in our test lists, a set like that covers about 58% of the combat rules units carry. Some of the rest have no effect on one round, so the share left uncounted is smaller than 42%.

Because the field is on the rule, each rules version keeps its own: a Renegade rule's effect goes in that version's file.

## How it fits the app

- **The engine** is plain functions in a new `src/fight/`: two sides and a source of dice in, a result out. It knows nothing of screens, storage or the browser. A test gives it fixed dice.
- **The sides** come from the combat card's data (`buildCombatEntries`), read with an empty game, so the odds and the card can't disagree.
- **Base sizes** become a field on each unit in the app's data, taken from the rules site's unit pages (the crawl now saves them), and from the Renegade pack and drafts where they change one. `npm run compare:rules` checks them against the snapshot. Of the site's 588 unit pages, 524 give one plain size. The other 64 need care: a machine and its crew, a smallest and a largest size, a size that depends on a mount, or none (N/A). A unit with no clear size starts from the widths alone.
- **The opponent's list** has its own storage key and its own empty game. Your army, setup and game are never touched. It stays until you load another or remove it.
- **Speed:** a result in under 1 second on a phone. If a phone is slower, the fight moves off the main thread; the number of runs stays.

## How we know it's right

- Fights with fixed dice, one for each step and each counted rule.
- Simple fights whose exact chance can be worked out by hand: the engine must agree to within 1 point.
- Every test list's units fight each other without an error.
- You check a few fights you know well before it is released.

## Your calls, and mine

You chose: before a game, one fight first, the grid later.

I chose, so tell me if any is wrong: first round only; the front only; the odds start after contact; a charge from either side, not only yours; the opponent's list is kept between visits.
