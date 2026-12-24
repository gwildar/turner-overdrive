# Spells change the numbers on the unit card

Status: proposed. Not approved, not started.

## Intent

A spell in effect is a line of text on the unit's card, and the player does
the sums. The card should show the number to roll with.

Goals: the old and new numbers together, not told apart by colour alone; right for every model
on the card; gone when the spell ends.
Non-goals: enemy hexes (the app records only your own wizards' spells);
spells that depend on the casting roll (Toothcracker, Trollguts, The Lady's
Gift, Vanhal's Danse Macabre, Might of Heaven & Earth, Mantle of Ghorok);
Command abilities; Movement and shooting weapons.
Anti-goal: a wrong number. Where the app can't be sure, the text stays alone.

## Approaches

- **A, tags beside the printed numbers.** Safe, but the player still adds up.
- **B, the new number in place, marked.** Shortest, but it hides the old
  number and leans on colour.
- **C, old and new, `6 ▸ 7` (chosen by the user).** Shows the sum, looks like
  the CR pill, and doesn't rely on colour alone. A long weapon name can wrap
  on a phone: accepted. A tighter form with no arrow was drawn and not chosen.

## The spells

| Spell                                                  | Changes                          | Limit |
| ------------------------------------------------------ | -------------------------------- | ----- |
| Daemonic Vessel                                        | +1 S, +1 A, AP 1 better          | 10    |
| The Lady's Wrath                                       | +1 S, AP 1 better                | 10    |
| Daemonic Vigour                                        | +1 T, +1 I (+1 M stays text)     | 10    |
| Fleshy Abundance (Nurgle)                              | +1 T                             | 7     |
| Fury of Khaine                                         | +1 A                             | 10    |
| Evil Sun Shinin'                                       | AP 1 better (re-roll stays text) |       |
| Oaken Shield, Earthen Ramparts, Shield of Saphery      | Ward 5+                          |       |
| Great Bastion, Light of Protection, Portent of Warding | Ward 6+                          |       |
| Rapid Regeneration, Ariel's Blessing                   | Regeneration 5+                  |       |

Read from tow.whfb.app on 2026-12-24, except Portent of Warding, which is
from the Renegade Lizardmen draft: check it there before building.

## The rules behind the sums

- **Impact Hits and Stomp Attacks use unmodified Strength:** never changed.
- **The same enchantment twice on a unit does nothing more:** counted once,
  whoever cast it. Different spells add up.
- **A weapon with a Strength of its own** (S5, not S+1) isn't changed.
- **A better save wins:** a gained Ward or Regeneration replaces a worse one.
  An equal one keeps the unit's own (the Blessing's "6+ (5+ vs S5+)").
- **Remains in Play ends when the caster is slain:** the text and the numbers
  both go.
- **Who is changed:** whoever the spell's line is shown for today: the unit
  and its joined characters, or one character alone.

## Who gets the bonus

- **A unit's horses, crew and beasts get S, AP and Hatred too** (the user's
  ruling, 2026-12-24). A and I follow the same reading: a spell that raises
  the unit's Attacks characteristic isn't Frenzy (confidence: medium).
- **Frenzy's +1 Attack is the rider's or crew's alone,** never the mount's or
  the beasts', and only on a turn the unit charged or the turn after a follow
  up. The app doesn't record charges, so **Battle Lust changes no number**.
  Its text says who gets the Attack, and when.
- **Fleshy Abundance on a ridden monster changes no number.** The spell
  doesn't name the mount, and the user doesn't know the answer either. The
  text stays alone.
- **A character's chariot crew** counts as part of the caster's model
  (confidence: medium).

## The mark

The old number struck out, an arrow, then the new one, bold and purple, as on
the CR pill. The strike, the arrow and the weight show the change to someone
who can't see the colour. A screen reader hears "3, was 2". Something the
model didn't have (a Ward save) has no old number or arrow.

## Known limits

- An aura (Evil Sun Shinin', Light of Protection, Portent of Warding) changes
  the caster's unit only: the app doesn't know who is in range.
- "Ends other Enchantments" (Shield of Saphery) stays text: the player ends
  them with ✕, as now.
- The spell's line keeps its present wording.
