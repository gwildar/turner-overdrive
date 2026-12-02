/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `Formations`,
    text: `Each combat card shows the formation a unit is in. A unit that can take more than one (Road Wardens: Open Order or Skirmish) switches with a tap, here or on the Formations screen, and its Rank Bonus follows: Skirmishers claim none, and Close Order's +1 is only for Close Order. A character on its own is a Skirmisher, or in its monster's or chariot's formation.`,
  },
  {
    title: `Who can join whom`,
    text: `On the Formations screen, characters who can't join a unit are greyed out with the reason: Loner, Fly, Unbreakable, Lumbering, Clumsy, Skirmishers of another troop type, the Bretonnian vows (and the Virtue of Empathy), Elven Honours, Marks of Chaos, Daemonic Alignment, Zealots and more.`,
  },
  {
    title: `Calmer combat cards`,
    text: `Rules are quiet underlined words instead of gold pills; only Terror, Fear and Swiftstride keep a colour. Impact Hits and Stomp open their rules and show a behemoth's Thunderstomp or a heavy chariot's Scythed Wheels (AP -2). Magic Resistance is purple and last on every screen.`,
  },
  {
    title: `turner-overdrive.fun`,
    text: `The app has its own address. A home-screen app now checks for a new version whenever it's opened, so iPhones stay up to date.`,
  },
];

/** Fixes in this release */
export const WHATS_NEW_FIXES = [
  `Battle Builder Wizards with a "Lore of …" (Daemonology, Battle Magic, Dark Magic and five more) no longer show "Unknown lore".`,
  `Empire Knights of a Knightly Order (Knights of Morr…) have their profile.`,
  `A Wyvern's Venomous Tail takes one of its attacks; a Bale Taurus's Goring Horns show both splits (A3/4, A1/0).`,
  `Saved data from earlier versions is cleared once: import your list again.`,
];
