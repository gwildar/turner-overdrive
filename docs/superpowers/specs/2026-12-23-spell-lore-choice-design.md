# Spell selection: the lore from the list, spells in lore order

## Intent

A Wizard's lore is chosen when the list is written, so the Select Spells
screen shows it instead of offering a dropdown. The app asks only when the
list doesn't name the lore, and never guesses. A lore's signature spell sits
with that lore's other spells.

Goals: no silent default lore; one block of spells per lore; the Wizards who
know several lores stay right.
Non-goals: generating spells in the app; checking how the spells were rolled;
new choices of army signature spells.
Anti-goals: a Wizard whose lore can't be set or corrected; code that names a
Wizard or an item (data says who is different).

## Approaches

- **A, show the list's lore and ask only if it's missing (chosen).** Of 64
  Wizards with a choice in the Old World Builder fixtures, 14 name their lore.
- **B, show every lore.** Simplest, but long, and it lets a player mix lores.
- **C, the list's lore only.** The other 50 couldn't set one.

## Design

**Spell order.** The army's signature spells first (Lore of Undeath), then
each chosen lore as one block: S, then 1 to 6.

**Choosing the lore.**

- One lore, or one named by the list: its name as text. With several to
  choose from, a "Change" button opens the lore buttons.
- None named: "Which lore did you choose?" and a button per lore. No core
  spells show until one is tapped; the army's signature spells do.
- Changing lore unticks only the spells of lores no longer chosen. A game
  saved before this change keeps its spells when its lore is tapped.
- Next still works with no lore or spells chosen, as now.

**Special cases, all from data.**

| Wizard                              | Chooses                                          |
| ----------------------------------- | ------------------------------------------------ |
| Arcane Familiar                     | two lores; both shown                            |
| Twin Heads (Renegade daemons draft) | two lores; both shown; one more spell            |
| Lore Familiar                       | one lore, even when the Wizard has exactly two   |
| Ogdruz Swampdigga                   | nothing: his unit data says he knows both        |
| Miao Ying                           | one lore, with the Yang and Yin signature spells |
| Wizarding Hat                       | one lore by buttons; one spell from it           |
| Cursed Coven, Sisters of the Thorn  | one lore; one spell                              |
| Bound spells only                   | nothing, as now                                  |

- A Wizard who chooses two lores but has two or fewer is asked nothing. A
  lore the list names counts as the first of the two.
- **Twin Heads, draft:** the draft gives it two lores and, in a second
  paragraph, one more spell. The app's text leaves out the second.
- **Twin Heads, legacy:** it gives one more spell, but the spell limit
  doesn't count it. Fixed here: the same data field as the draft's.

## Not changed

A Wizard with a Lore Familiar isn't offered its army's signature spells (the
FAQ says no). One with an Arcane Familiar is: it still rolls its spells, and may
discard one for an army's spell.

## Checks

Tests first, for: the order; the named, missing and changed lore; each row
above; and the saved-game case. Then the full unit and browser suites, and
screenshots at phone width.

## Left to the builder

Field, helper and CSS names; how two lores are saved, as long as a lore saved
today still loads.
