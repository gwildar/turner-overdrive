/**
 * What's New, shown on the start screen under the current version. Newest
 * first; `text` may use a little inline HTML (file names, the ◎ icon).
 * Replace the list on each minor release.
 */
export const WHATS_NEW = [
  {
    title: `More room on a phone`,
    text: `Panels lose their frames: each section is its coloured title over its cards, so cards are wider and less wraps.`,
  },
  {
    title: `Big bases in the ranks`,
    text: `A Cauldron of Blood, Screaming Bell or Plague Furnace that joins a unit fills a 3 × 4 block in the centre of its front ranks. The Formations screen draws it, and ranks beside it only count with enough rank and file of their own. It joins a unit of Unit Strength 10 or more.`,
  },
  {
    title: `Tap for the rules on combat cards`,
    text: `A magic weapon's name, each banner, and Magical and Poisoned Attacks (now with their ✨ and ☠️ beside them) open their rules, and no longer repeat in the card's special rules.`,
  },
  {
    title: `Losses count down`,
    text: `The casualty counters show what's left: Models 24, Wounds 3. − loses one, + takes one back.`,
  },
];

/**
 * Fixes in this release (may use a little inline HTML)
 * @type {string[]}
 */
export const WHATS_NEW_FIXES = [
  `On your opponent's turn, the Opp badge sits beside the round number instead of among the buttons.`,
  `Every screen has a link at the bottom to report an issue or something missing.`,
  `Items and rules show in the step they act in: the Cloak of Isha's and Horn of the Wild Hunt's start-of-turn effects, and the Command step now appears when only an item acts there.`,
  `Orion fights alongside his two Hounds in their own row, and has the Spear of Kurnous.`,
  `A combat card's rules come from the rules themselves: Counter Charge shows in your opponent's turn, the Sea Dragon Cloak only against shooting, and rules like Fight Me! and Cornered Rats now appear.`,
  `Rules and items that never showed now appear when they act: Black Lotus, Warpstone Spikes and Warband in combat; Lion Cloak, Deflect Shots and Magic Missile wards against shooting; casting and dispel items in the Strategy phase; and more.`,
  `Dwarf runes work: Weapon runes make the model's hand weapon or great weapon a runic magic weapon (Cleaving's AP, Smiting's Multiple Wounds, Fire's Flaming Attacks and the rest), and Fury, Might, Striking and Speed add to its A, S, WS and I. Engineers' runes go on the crossbow or handgun.`,
  `A champion's runes are the champion's alone: an Elder's Rune of Fury makes him A3, not every Longbeard.`,
  `A champion's items from Old World Builder (Rune of Fury*, Burning Blade*, Brazen Collar*) belong to the champion, not the whole unit.`,
  `Magic missile weapons shoot with their own profile, not the bearer's Strength: Lifetaker (S3, AP -1), Bow of the Seafarer (S5, AP -3), Hawk's Talon, Vaul's Wrath and more. The Staff of the Lost Sun and Spear of Kurnous shoot with their ranged profiles again.`,
  `The Grudge Thrower shoots: a stone thrower, 12–60", S4(8), AP -1(-3).`,
  `Araloth has his profile in an Old World Builder list.`,
  `About thanks Square Based for the Renegade rules.`,
  `About 70 magic weapons fought as a plain hand weapon on the combat card, among them Da Choppiest Choppa, the Daemonsword, the Black Maul and Judgement. They have their Strength, AP and rules now, from the rules index, which also corrects a few (the Heartwood Lance is S+3, AP -3).`,
  `Two-profile magic weapons (the Sword of the Quest, Da Skull Smasha, Wollopa's One Hit Wunda) show a row for each, to choose between. A magic lance falls back to the hand weapon on a turn its wielder didn't charge.`,
  `A unit's magic weapon is its champion's: a Battle Builder list's Taskmaster's Scourge no longer arms every Marauder.`,
  `Prince Ulther's Dragon Company: Ulther has the Dragonblade (+1 Attacks), Borri Forkbeard his great weapon, and the troopers their hand weapons, rather than everyone everything.`,
  `The Steam Tank from an Old World Builder list has its profile.`,
  `Shugengan Lords and Generals have Celestial Forged Armour's 5+ Ward save, and Celestial Dragon Guard get +1 WS, +1 Ld and a 6+ Ward save.`,
  `The Organ Gun (Dwarfs and Border Princes) shoots: 30", S5, AP -1, Armour Bane (2), shots from two Artillery dice.`,
  `A Doomseeker's First to the Fray has its text and adds 3" to its maximum charge.`,
  `Orion has his profile, Thorgrim Ulleksson his armour save, an Ironfist its extra attack, and the Slayers' "Fight Me!" its rules.`,
  `Option names an Old World Builder list files under special rules (Ranged weapon, Chaotic Cult, Formation, Heavy Infantry) aren't shown as rules.`,
  `A Dragon Mage has her Sun Dragon's armour (4+), not just her own.`,
  `Silver Helms' steeds have barding: armour 4+, not 5+.`,
  `Slashing Talons are AP -1 on a Gigantic Spawn, AP -3 with Multiple Wounds (D3) against monsters on a Carnosaur.`,
  `Men-at-Arms' polearms show both profiles, single-handed and double-handed, to choose between when the combat is chosen.`,
  `Ensorcelled Weapons: a Chaos model's hand weapon is AP -1 with Magical Attacks.`,
  `A Death Hag on a Cauldron of Blood can join Witch Elves (v1.5 and the v1.5.2.2 draft).`,
  `In the Skaven v1.5.2.2 draft, the Screaming Bell joins Clanrats or Stormvermin and the Plague Furnace joins Plague Monks, whatever id the army list gives them.`,
  `A crew's weapons show their Poisoned Attacks, even when the character riding carries a magic weapon.`,
  `A slain character fades on its unit's combat card.`,
  `The start screen's title sits on the left.`,
  `The game and setup headers show the round or Setup on the left, with no Home button: New Game is the way out, and the start screen says Continue Game while one is in progress.`,
  `With a Cauldron, Bell or Furnace in a unit, the Formations hint says what +1 takes: 10 models 8 wide, 5 beside it in a rank. A unit can be one rank of every model and the block.`,
  `Terror, Fear and Swiftstride have icons (💀 😨 💨), and the reminder lines under a unit's rules are easier to read, so they don't rely on colour.`,
  `Each Stomp opens its own value (D6, D3+1, D3), not the first one on the screen.`,
  `A War Hydra has If One Head is Severed once, with its text.`,
  `An update waiting when you leave a game applies straight away; before, it could wait for the next launch.`,
  `Ethereal and Frenzy have icons (👻 🤪) and colours too.`,
  `The army list shows a mounted character's mount rules too, each row named for its owner (Death Hag rules, Cauldron of Blood rules).`,
  `A Death Hag's combat card no longer lists Gifts of Khaine: the gift she took (Rune of Khaine, Cry of War, Witchbrew) shows instead.`,
  `Magic items are in the magic purple with an icon by kind: ⚔️ weapons, 🛡️ armour and shields, 🧿 talismans, 🔮 arcane items, 💍 enchanted items, 🚩 banners, ⚜️ virtues. A magic weapon's name in its weapon row is purple too, and the Ward save shows as 🧿.`,
  `No more empty Start of Turn: when your army has nothing then, it's skipped going back as well as forward, and a game saved there opens at your first step.`,
  `On an iPad or iPhone home-screen app, the header runs up behind the status bar instead of fading under it.`,
  `The header's text sits below the iPad's status bar blur, so Round and Setup stay sharp, even in a home-screen app added before 5.21.3.`,
  `The Rules Summary matches the rules: Panic tests (more than 25% lost in a phase; falls back or flees by models left), shooting To Hit modifiers, Overkill in challenges only, flank and rear bonuses, Falls Back in Good Order, Reserve Move and more.`,
];
