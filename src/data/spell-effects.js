/**
 * What the app knows of each spell besides its line in a lore (type,
 * Casting Value, range: LORES in src/data/spells.js, keyed by the same
 * names). Everything about a spell's effect is in its one entry here; a
 * lore's line says only what's different in it (another rules version's)
 * @type {Record<string, import("./types").SpellFacts>}
 */
const SPELLS = {
  "'Ere We Go!": {
    effect:
      "This turn: friendly units in the caster's Command range +3\" max charge range, may add +D3 to Charge rolls.",
    lasts: "turn",
    moves: true,
    wholeUnit: true,
  },
  "'Neath The Shaden Wodespan": {
    effect:
      'Remains in Play. 5" template within 15", dangerous terrain, blocks line of sight. Enemy units within 6": -2 BS (min 1).',
  },
  "Accursed Mirror": {
    effect:
      "Until your next Start of Turn: target's To Hit 1s (shooting or combat) hit itself: S3 AP-1. Can target units in combat.",
  },
  "Acidic Bile": {
    effect:
      '3" template on target, scatters D3+1": S3 AP-2 hit to each enemy model under.',
  },
  "Acquiescence (Slaanesh)": {
    effect: "Slaanesh only. Until end of Combat phase: target Strikes Last.",
  },
  "Ancestral Warriors": {
    effect:
      "1 enemy unit in combat with the caster: cast 7+: 2D3 S2 hits; 11+: 2D6 S4 AP-1 hits. Armour Bane (2).",
  },
  Apotheosis: {
    effect:
      "Friendly infantry/cavalry character (can be in combat): cast 10+ regains D3 Wounds, 12+ D3+1 Wounds; gains Fear (or Terror).",
  },
  "Arcane Urgency": {
    effect:
      "Friendly unit (not fleeing) that has moved this phase may move again.",
    moves: true,
  },
  "Ariel's Blessing": {
    effect: "Until your next Start of Turn: friendly unit Regeneration (5+).",
    lasts: "next-start",
    change: { regen: "5+" },
  },
  "Bad Moon Rizin'": { effect: "End of turn: target -D3 WS, -D3 I (min 1)." },
  "Battle Lust": {
    effect:
      "End of turn: friendly unit gains Hatred (all) + Frenzy (its +1 A is for riders and crew, not mounts or beasts).",
    lasts: "turn",
  },
  "Big Smartz": {
    effect:
      "Remains in Play. Friendly units in the caster's Command range re-roll failed Stupidity tests (and may retest one failed this turn).",
    lasts: "dispelled",
    wholeUnit: true,
  },
  "Black Horror": {
    effect:
      'Remains in Play. 5" template within 18", dangerous terrain, moves 2D6" randomly each Start of Turn. Enemy units it touches: D6 S tests, lose 1 Wound per failed test.',
    moves: true,
  },
  "Blackened Bolts": {
    effect: "Target: 2D6 S3 AP-1 hits. Unsaved wounds: Panic test.",
  },
  "Blue Fire (Tzeentch)": {
    effect: "Tzeentch only. Target: D6+3 S4 AP-2 Flaming hits.",
  },
  "Brain Bursta": {
    effect:
      "1 enemy model in combat with the caster: 1 S6 hit, Multiple Wounds (D3), no armour or Regeneration saves.",
  },
  "Burning Alignment": { effect: "Target: 2D6 S4 hits. Flaming." },
  "Burning Gaze": {
    effect:
      '5D6" line from the caster: S4 hit, no armour save, to each enemy model under.',
  },
  "Cacophonic Hymn (Slaanesh)": {
    effect:
      "Slaanesh only. Remains in Play. Ends Enchantments on target; target gains Stupidity.",
  },
  "Call of the Wild": {
    effect: "Friendly infantry/cavalry: Reserve Move this turn.",
    moves: true,
  },
  "Chains of Darkness": {
    effect:
      "Until your next Start of Turn: target -1 M (min 1), -1 Ld (min 2).",
  },
  "Cloud of Corruption": {
    effect:
      'Remains in Play. 3" template within 9", dangerous terrain, blocks line of sight. Enemy units within 3": -1 T (min 1).',
  },
  "Column of Crystal": {
    effect:
      'Remains in Play. 5" template within 9": impassable terrain, blocks line of sight.',
  },
  "Confounding Convocation": {
    effect: "Remains in Play. Target gains Stupidity.",
  },
  "Constellation of the Dragon": {
    effect: "Target: cast 7+: D6+1 S4 hits; 11+: 2D6+2 S4 AP-1 hits.",
  },
  "Corporeal Unmaking": {
    effect:
      "1 enemy unit in combat with the caster: D3 S5 hits, no armour or Regeneration saves.",
  },
  "Courage of Aenarion": {
    effect:
      "Remains in Play. Friendly unit (can be in combat) Unbreakable. Ends other Enchantments on it.",
    lasts: "dispelled",
  },
  "Crawling Mists": {
    effect:
      'This turn: cast 6+: 1 friendly unit within 6" gains Reserve Move; 9+: every friendly unit within 6".',
    moves: true,
  },
  "Curse of Arrow Attraction": {
    effect:
      "Until your next Start of Turn: re-roll To Hit 1s shooting at target.",
  },
  "Curse of Cowardly Flight": {
    effect:
      "Target takes a Panic test (even if immune); if failed: Gives Ground.",
  },
  "Curse of Hashut": {
    effect:
      "Enemy character (any in line of sight, even in a unit or combat): T test. Pass: D3 S2 hits. Fail: D3+2 S5 hits, no armour or Regeneration saves.",
  },
  "Curse of Years": {
    effect:
      "Until your next Start of Turn: target -1 M, WS, T (min 1). Ends other Hexes on it.",
  },
  "Cursing Word": {
    effect:
      "Remains in Play. Target -1 WS or BS (your choice, min 1). Ends other Hexes on it.",
  },
  "Daemonic Familiars": {
    effect:
      "1 enemy unit in combat with the caster: 2D6 S2 hits, no armour save.",
  },
  "Daemonic Vessel": {
    effect: "End of turn: the caster, their mount and unit +1 S, +1 A, +1 AP.",
    lasts: "turn",
    change: { s: 1, a: 1, ap: -1 },
    wholeUnit: true,
  },
  "Daemonic Vigour": {
    effect: "End of turn: friendly unit +1 M, T, I.",
    lasts: "turn",
    change: { t: 1, i: 1 },
  },
  "Deathly Cabal": {
    effect:
      "Until your next Start of Turn: the caster and their unit 6+ Ward vs non-magical attacks, gain Fear (or Terror if they have Fear).",
    lasts: "next-start",
    wholeUnit: true,
  },
  Devolve: {
    effect:
      "Target Ld test; if failed: loses Wounds equal to the amount failed by.",
  },
  "Djaf's Incantation of Cursed Blades": {
    effect:
      "Until your next Start of Turn: friendly Nehekharan Undead in the caster's Command range re-roll To Hit 1s.",
    lasts: "next-start",
    wholeUnit: true,
  },
  Doombolt: {
    effect: '3" template centred on target: S3 AP-2 hit to each model under.',
  },
  "Drain Magic": {
    effect:
      'Remains in Play. Enemy Wizards within 24" of caster: +2 to casting values.',
  },
  "Durthu's Wrath": {
    effect:
      "Each model in the fighting rank of the enemy unit in combat with the caster: I test, fail: D3 S4 hits, no armour save.",
  },
  "Earthen Ramparts": {
    effect:
      "Until your next Start of Turn: friendly unit 5+ Ward, defended obstacle if charged; can't march or charge.",
    lasts: "next-start",
    change: { ward: "5+" },
    moves: true,
  },
  "Engine of the Gods": { effect: "Target: 2D6 S4 hits. Flaming." },
  "Evil Sun Shinin'": {
    effect:
      "Until your next Start of Turn: friendly units in the caster's Command range re-roll To Hit 1s, +1 AP.",
    lasts: "next-start",
    change: { ap: -1 },
    wholeUnit: true,
  },
  "Fiery Convocation": {
    effect:
      '5" template on target, scatters D3+1": S4 AP-2 Flaming hit to each model under.',
  },
  Fireball: { effect: "Target: 2D6 S4 hits. Flaming." },
  "Fist of Gork (or Mork)": {
    effect:
      '5" template on unit in combat with the caster, scatters D3+1": S4 AP-1 hit to each model under (friend or foe).',
  },
  "Flames of Hashut": {
    effect:
      "1 enemy unit in combat with the caster: D3+1 S4 AP-1 Flaming hits.",
  },
  "Flaming Sword": {
    effect: "1 enemy unit in combat with the caster: D6+1 S3 Flaming hits.",
  },
  "Fleshy Abundance (Nurgle)": {
    effect:
      "Nurgle only. Remains in Play. The caster and their unit +1 T (max 7).",
    lasts: "dispelled",
    change: { t: 1, max: 7, notMonster: true },
    wholeUnit: true,
  },
  "Flock of Doom": {
    effect:
      '3" template on unit in combat with the caster, scatters D3+1": S3 hit, Multiple Wounds (2), to each enemy model under.',
  },
  "Foetid Whirlpool": {
    effect:
      'Remains in Play. 3" template within 18", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S4 AP-3 hits.',
  },
  "Foot of Gork (or Mork)": {
    effect:
      'Remains in Play. 5" template within 15", difficult terrain, scatters 2D6" each Start of Turn. Any unit moving through or under it: D3+3 S5 AP-1 hits.',
  },
  "Forest Walker": {
    effect:
      'Friendly Wood Elf character in a wood (not fleeing): place in another wood, not within 6" of enemy. No more moving this phase.',
  },
  "Fury of Athel Loren": {
    effect: "Target: D3+1 S6 AP-2 hits, Multiple Wounds (2).",
  },
  "Fury of Khaine": {
    effect:
      "End of turn: friendly unit Extra Attacks (+1). Can target units in combat.",
    lasts: "turn",
    change: { a: 1 },
  },
  "Fury of the Beast": {
    effect: "End of turn: the caster and their unit gain Fight in Extra Rank.",
    lasts: "turn",
    wholeUnit: true,
  },
  "Gathering Darkness": {
    effect:
      "Until your next Start of Turn: target -2 I (min 1), -2 Ld (min 2), no Inspiring Presence. Can target units in combat.",
  },
  "Gaze of Gork": {
    effect:
      '5D6" line from the caster: S5 AP-3 hit to each model under (friend or foe).',
  },
  "Gift of Mutation (Tzeentch)": {
    effect:
      "Tzeentch only. Until your next Start of Turn: cast 8+: target -D3 to WS, S or T; 12+: to two of them (min 1).",
  },
  "Glittering Robe": {
    effect:
      "Until your next Start of Turn: -1 To Hit vs the caster and their unit. Ends other Enchantments on them.",
    lasts: "next-start",
    wholeUnit: true,
  },
  "Great Bastion": {
    effect:
      "Remains in Play. Friendly unit (can be in combat) 6+ Ward; enemy front rank charging it take Dangerous Terrain tests (W lost count for combat result). It can't march or charge.",
    lasts: "dispelled",
    change: { ward: "6+" },
    moves: true,
  },
  Hammerhand: {
    effect: "1 enemy unit in combat with the caster: 2D3 S4 AP-2 hits.",
  },
  "Hand of Khaine": {
    effect:
      "1 enemy model in combat with the caster: 1 S4 hit, no armour save.",
  },
  "Hand of Mork (or Gork)": {
    effect:
      'Friendly character (can be in combat): place within 2D6", not within 3" of enemy. Double 1: loses 1 Wound. Can leave combat.',
  },
  "Hellish Vigour": {
    effect:
      "This turn: 1 friendly Necromantic Undead unit in Command range gains Reserve Move; cast 10+: all of them.",
    lasts: "turn",
    moves: true,
    picksUnit: true,
  },
  "Hidden Pathways": {
    effect:
      "Until your next Start of Turn: friendly unit gains Reserve Move, may Quick Turn.",
    moves: true,
  },
  "In the Gloaming Wildwood": {
    effect:
      "Remains in Play. Target Fears your army (Fear-causers cause Terror). Ends other Hexes on it.",
  },
  "Infernal Gateway": {
    effect:
      'Friendly character (not fleeing, can be in combat): place within 12", not within 6" of enemy. Can leave combat.',
  },
  "Itchy Nuisance": {
    effect: "Until your next Start of Turn: target -D3 T, -D3 I (min 1).",
  },
  "Khsar's Incantation of the Desert Wind": {
    effect:
      "This turn: cast 6+: 1 friendly Nehekharan Undead unit in Command range gains Reserve Move; 10+: all of them.",
    lasts: "turn",
    moves: true,
    picksUnit: true,
  },
  "Light of Death": {
    effect:
      "Target Ld test. Pass: D3 S3 AP-1 hits. Fail: D6+3 S6 hits, Multiple Wounds (2), no armour or Regeneration save.",
  },
  "Light of Protection": {
    effect:
      'Remains in Play. The caster and friendly units within 18": 6+ Ward, and enemies are -1 To Hit them. Ends if the caster casts its other Vortex of Souls spell.',
    lasts: "dispelled",
    change: { ward: "6+" },
    wholeUnit: true,
  },
  "Maelstrom of Chaos": {
    effect:
      '3" template on target, scatters D3+1": S4 AP-3 hit to each enemy model under.',
  },
  "Mantle of Ghorok": {
    effect:
      "End of turn: caster +D6 S, +D6 A. Roll a 6: no bonus, caster loses 1 Wound.",
    lasts: "turn",
  },
  "Miasmic Mirage": {
    effect:
      "Until your next Start of Turn: target -2 M (min 1), can't march or charge. Ends other Hexes on it.",
    moves: true,
  },
  "Might of Heaven & Earth": {
    effect:
      "End of turn: cast 9+: the caster, their mount and unit +1 WS, +1 S, Flaming; 12+: all friendly units in Command range.",
    lasts: "turn",
    wholeUnit: true,
  },
  "Mind Razor": {
    effect: "Target Ld test. Pass: D3 S3 hits. Fail: D3+3 S4 AP-3 hits.",
  },
  Monsoon: {
    effect:
      "Remains in Play. 5\" template within 15\", dangerous terrain, blocks line of sight, moves D6\" randomly each Start of Turn. Enemy units it touches: 'drenched' for the game, -1 To Hit shooting; war machines roll D6, on 1 can't shoot.",
    moves: true,
  },
  "Mork's Curse": {
    effect: "Remains in Play. Target re-rolls Armour Save 6s.",
  },
  "Oaken Shield": {
    effect: "Until your next Start of Turn: the caster and their unit 5+ Ward.",
    lasts: "next-start",
    change: { ward: "5+" },
    wholeUnit: true,
  },
  Phantasmagoria: {
    effect:
      'Remains in Play. 3" template within 12", dangerous terrain. Enemy units ending a move within 12": Panic test; fail flees from template, pass gains Impetuous.',
    moves: true,
  },
  "Pillar of Fire": {
    effect:
      'Remains in Play. 3" template within 12", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S3 AP-2 Flaming hits.',
  },
  "Pink Fire (Tzeentch)": {
    effect: "Tzeentch only. Target: D3+3 S3 Flaming hits.",
  },
  "Plague of Rust": {
    effect:
      "Until your next Start of Turn: target -2 armour value. Can target units in combat.",
  },
  "Plague Wind (Nurgle)": {
    effect:
      'Nurgle only. Remains in Play. 3" template within 12", dangerous terrain, moves D6" randomly each Start of Turn. Units it touches (not Nurgle): -1 T this turn.',
    moves: true,
  },
  "Portent of Warding": {
    effect:
      'Remains in Play. The caster and friendly units within 12": 6+ Ward. Ends if the caster casts Burning Alignment.',
    lasts: "dispelled",
    change: { ward: "6+" },
    wholeUnit: true,
  },
  "Power of Darkness": {
    effect: "Remains in Play. Caster +1 to Casting rolls.",
    lasts: "dispelled",
  },
  "Primordial Gloom": {
    effect:
      'Remains in Play. 3" template within 12", dangerous terrain. Enemy units within 6": -1 Ld (min 2), open ground is difficult.',
  },
  "Raise Dead": {
    effect:
      'Place 2D3 Risen Zombies within 12", not within 1" of enemy. They can\'t charge this turn.',
    moves: true,
  },
  "Rapid Regeneration": {
    effect:
      "Until the end of your next Start of Turn: friendly unit gains Regeneration (5+) and Flammable.",
    lasts: "next-start-end",
    change: { regen: "5+" },
  },
  "Ravenous Recourse": {
    effect: 'End of turn: friendly Stupidity units within 12" +2 M.',
  },
  "Sapping Blight": {
    effect:
      "Until your next Start of Turn: target -D3 S (min 1). Can target units in combat. Ends other Hexes on it.",
  },
  "Shadowed Assailants": {
    effect:
      "1 enemy unit in combat with the caster: 3D6 S1 hits, no armour or Regeneration saves.",
  },
  "Shield of Saphery": {
    effect:
      "End of turn: friendly unit 5+ Ward. Ends other Enchantments on it.",
    lasts: "turn",
    change: { ward: "5+" },
  },
  "Shimmering Dragon": {
    effect: "Friendly character (not fleeing, not moved): Fly (10) this turn.",
    moves: true,
  },
  Skitterleap: {
    effect:
      'Friendly infantry character (can be in combat): place within 24", not within 6" of enemy. No more moving this phase. Can leave combat.',
  },
  "Solar Engine (Beam of Chotec)": {
    effect: "Target: 3D3 S5 AP-2 hits. Flaming.",
  },
  "Soul Eater": {
    effect:
      "1 enemy model in combat with the caster: 1 S3 hit, Multiple Wounds (3), no armour save.",
  },
  "Spectral Doppelganger": {
    effect:
      "1 enemy unit in combat with the caster: 2D6 hits using the caster's stats, weapon and rules.",
  },
  "Spectral Steed": {
    effect:
      "Remains in Play. Friendly infantry character gains Ethereal and Fly (10).",
    moves: true,
  },
  "Spirit Leech": {
    effect:
      "End of turn: target -2 Ld (min 2), no Inspiring Presence. Can target units in combat.",
  },
  "Spirits of Wind & Shadow": {
    effect: "Until your next Start of Turn: target gains Random Movement (D6).",
    moves: true,
  },
  "Spiritual Vortex": {
    effect:
      'Remains in Play. 5" template within 12", dangerous terrain. Enemy units within 8": -1 Ld (min 2), no Inspiring Presence.',
  },
  "Spiteful Torrent": {
    effect:
      'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: 3D6 S2 AP-1 hits.',
  },
  "Steed of Shadows": {
    effect:
      "Friendly infantry (not fleeing, not moved): Fly (12) until your next Start of Turn.",
    moves: true,
  },
  "Storm Call": {
    effect:
      "Until your next Start of Turn: target -1 M, -1 I (min 1). Ends other Hexes on it.",
  },
  "Storm of Ash": {
    effect:
      'Until your next Start of Turn: enemy within 9" of caster -1 To Hit (natural 6s still hit).',
  },
  Strangleroot: {
    effect:
      '4D6" line from the caster: each enemy model under it D3 S3 AP-2 hits.',
  },
  "Stream of Corruption": {
    effect:
      "Flame template from the caster over unit in combat with them: S3 AP-1 hit to each model under (friend or foe).",
  },
  "Summon Elemental Spirit": {
    effect:
      'Remains in Play. 3" template within 15", difficult terrain, blocks line of sight, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S4 AP-1 hits.',
  },
  "Swirling Mists": {
    effect:
      "Until your next Start of Turn: enemy shooting at the caster and their unit re-roll To Hit 6s.",
    lasts: "next-start",
    wholeUnit: true,
  },
  Tempest: {
    effect:
      'Remains in Play. 3" template within 12", dangerous terrain. Enemy units within 6": open ground is difficult, difficult is dangerous.',
  },
  "The Dwellers Below": {
    effect:
      '3" template on unit in combat with the caster, scatters D3+1": S3 hit to each enemy model under.',
  },
  "The Lady's Gift": {
    effect:
      "Remains in Play. Friendly unit (can be in combat): cast 7+ Regeneration (6+); 10+ (5+).",
    lasts: "dispelled",
  },
  "The Lady's Wrath": {
    effect: "Remains in Play. The caster, their mount and unit +1 S, +1 AP.",
    lasts: "dispelled",
    change: { s: 1, ap: -1 },
    wholeUnit: true,
  },
  "The Storm Dragon's Fury": {
    effect:
      "Target: 2D3 S5 AP-3 hits with Flaming Attacks, then it must Give Ground.",
  },
  "The Summoning": { effect: "Target: 2D6 S4 AP-1 hits." },
  Toothcracker: {
    effect: "End of turn: cast 7+: friendly unit +1 T; 10+: +2 T.",
    lasts: "turn",
  },
  "Torrent of Filth": {
    effect:
      "Flame template from the caster over unit in combat with them: S3 AP-2 hit to each model under (friend or foe).",
  },
  "Travel Mystical Pathway": {
    effect:
      'Friendly unit (not fleeing, not moved): place within 12", not within 6" of enemy. No more moving this phase.',
    moves: true,
  },
  "Tree Singing": {
    effect:
      'Remains in Play. Cast 7+: 3" template within 15"; 9+: 5". A wood, dangerous terrain to enemy.',
  },
  "Troll Brainz": { effect: "Remains in Play. Target gains Stupidity, -1 Ld." },
  Trollguts: {
    effect:
      "Until your next Start of Turn: cast 8+: friendly unit Regeneration (6+); 11+: (5+).",
    lasts: "next-start",
  },
  "Unquiet Spirits": { effect: "Target: 3D6 S2 hits, no armour save." },
  "Usekhp's Incantation of Desiccation": {
    effect: "End of turn: target -1 S, -1 T (min 1). Ends other Hexes on it.",
  },
  "Vanhal's Danse Macabre": {
    effect:
      "Until your next Start of Turn: cast 8+: friendly unit +D3 to M, WS or I; 12+: to two of them.",
    lasts: "next-start",
  },
  "Vaul's Unmaking": {
    effect:
      "Enemy character (any in line of sight, even in a unit or combat): you choose 1 magic item; it's useless for the game.",
  },
  "Veil of Gloom": {
    effect:
      "Until your next Start of Turn: friendly unit 4+ Ward vs templates, 5+ Ward in the Shooting phase.",
    lasts: "next-start",
  },
  Viletide: { effect: "Target: 5D6 S1 AP-2 hits." },
  "Vindictive Glare": {
    effect:
      "Target: 1 S7 hit, Multiple Wounds (D3), no armour save. Can target units in combat.",
  },
  "Vortex of Chaos": {
    effect:
      'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Any unit moving through or under it: D6+1 S3 hits.',
  },
  "Vortex of Darkness": {
    effect:
      'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Any unit moving through or under it: 3D6 S2 hits, no armour save.',
  },
  "Walk Between Worlds": {
    effect:
      "Until your next Start of Turn: the caster and their unit gain Ethereal and Reserve Move.",
    moves: true,
    wholeUnit: true,
  },
  "Warp Lightning": { effect: "Target: D3+1 S5 AP-3 hits." },
  "Wind Blast": { effect: "Target: D3+3 S5 AP-1 hits, then Gives Ground." },
  "Winds of Chaos (Undivided)": {
    effect:
      "Undivided only. Until your next Start of Turn: cast 7+: target -1 M; 9+: -2 M (min 1).",
  },
  "Word of Pain": {
    effect:
      "Until your next Start of Turn: target -1 S, -1 T (min 1). Can target units in combat.",
  },
};

/**
 * What a spell does; nothing for one the app doesn't know
 * @param {string} name
 * @returns {Partial<import("./types").SpellFacts>}
 */
export const spellFacts = (name) => SPELLS[name] ?? {};

/**
 * What a lore's spell does, or a bound one: its entry here, with what its
 * own line says instead
 * @template {{ name?: string }} S
 * @param {S} spell
 * @returns {Partial<import("./types").SpellFacts> & S}
 */
export const factsOf = (spell) => ({
  ...spellFacts(spell.name ?? ""),
  ...spell,
});
