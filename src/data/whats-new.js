/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Battle Builder Lists`,
    text: `Import lists from <span class="text-wh-text">Battle Builder</span> (oldworldrankings.com/builder) as <span class="font-mono text-wh-text">.bb.json</span>, as well as Old World Builder <span class="font-mono text-wh-text">.owb.json</span>. Composition costs and the Renegade rules version come across with the list. New Recruit files are no longer supported.`,
  },
  {
    title: `Blast Template Tool`,
    text: `Tap &#9678; in the game header (or next to a template weapon) to see which models a 3" or 5" blast hits: set the target's files, ranks and base, drag the template to where it landed, and get automatic hits, 4+ rolls and expected hits. Template spells like Doombolt have the shortcut too.`,
  },
  {
    title: `Works Offline`,
    text: `Once opened, the app loads with no signal, and you can add it to your home screen. Updates install themselves, but never in the middle of a game.`,
  },
  {
    title: `One Combat Step`,
    text: `Choose &amp; Fight now covers Combat Result, Break Test and Follow Up &amp; Pursuit: one screen with your combat units, static combat bonuses and Break Test ranges. Each combat card shows its Leadership.`,
  },
  {
    title: `Renegade Versions Per Army`,
    text: `A Renegade army has a rules version picker on its army card: the v1.5 PDF or the latest community draft, now including Chaos Dwarfs, Lizardmen, Vampire Counts and Daemons of Chaos. Draft rules only apply to that army.`,
  },
  {
    title: `Disastrous Miscasts`,
    text: `Scenario Setup has a Game Options section: turn on Disastrous Miscasts to use that table instead of the Miscast table.`,
  },
  {
    title: `Reminders`,
    text: `"Terror tests!" and "Dispel remains in play" now pop up in the phase colour, then fade away.`,
  },
  {
    title: `Rules Data`,
    text: `Units, rules, weapons and magic items checked against tow.whfb.app, with hundreds of rules added. New: Great Stag, Doom Diver, Marks and Blessings of Chaos, Gargantuan Treemen.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Behemoths' Unit Strength is their starting Wounds (e.g. War Hydra 5).`,
  `Characters on chariots, howdahs and monsters get the right Toughness, Wounds and armour.`,
  `Magic missile weapons (e.g. Hunter's Scorn) appear as shooting attacks, and bound spells from items (e.g. Ring of Doom) show up.`,
  `Renegade units such as Repeater Crossbowmen have their stats.`,
];
