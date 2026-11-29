/**
 * What each spell does, in short (from the rules index text, abbreviated):
 * tgt target, eny enemy, fr friendly, w/in within, tmpl template, RiP
 * Remains in Play, SoT your next Start of Turn sub-phase, LoS line of sight.
 * Keyed by spell name, as in LORES (src/data/spells.js).
 * @type {Record<string, string>}
 */
export const SPELL_EFFECTS = {
  "'Ere We Go!":
    "This turn: fr units in caster's Command range +3\" max charge range, may add +D3 to Charge rolls.",
  "'Neath The Shaden Wodespan":
    'RiP. 5" tmpl w/in 15", dangerous terrain, blocks LoS. Eny w/in 6": -2 BS (min 1).',
  "Accursed Mirror":
    "Until SoT: tgt's To Hit 1s (shooting or combat) hit itself: S3 AP-1. Can tgt units in combat.",
  "Acidic Bile":
    '3" tmpl on tgt, scatters D3+1": S3 AP-2 hit to each eny model under.',
  "Acquiescence (Slaanesh)":
    "Slaanesh only. Until end of Combat phase: tgt Strikes Last.",
  "Ancestral Warriors":
    "1 eny unit in combat w/ caster: cast 7+: 2D3 S2 hits; 11+: 2D6 S4 AP-1 hits. Armour Bane (2).",
  Apotheosis:
    "Fr infantry/cavalry character (can be in combat): cast 10+ regains D3 W, 12+ D3+1 W; gains Fear (or Terror).",
  "Arcane Urgency":
    "Fr unit (not fleeing) that has moved this phase may move again.",
  "Ariel's Blessing": "Until SoT: fr unit Regeneration (5+).",
  "Bad Moon Rizin'": "End of turn: tgt -D3 WS, -D3 I (min 1).",
  "Battle Lust": "End of turn: fr unit gains Frenzy + Hatred (all).",
  "Big Smartz":
    "RiP. Fr units in caster's Command range re-roll failed Stupidity tests (and may retest one failed this turn).",
  "Black Horror":
    'RiP. 5" tmpl w/in 18", dangerous terrain, moves 2D6" randomly each SoT. Eny it touches: D6 S tests, -1 W per fail.',
  "Blackened Bolts": "Tgt: 2D6 S3 AP-1 hits. Unsaved wounds: Panic test.",
  "Blue Fire (Tzeentch)": "Tzeentch only. Tgt: D6+3 S4 AP-2 Flaming hits.",
  "Brain Bursta":
    "1 eny model in combat w/ caster: 1 S6 hit, Multiple Wounds (D3), no armour or Regen saves.",
  "Burning Gaze":
    '5D6" line from caster: S4 hit, no armour save, to each eny model under.',
  "Cacophonic Hymn (Slaanesh)":
    "Slaanesh only. RiP. Ends Enchantments on tgt; tgt gains Stupidity.",
  "Call of the Wild": "Fr infantry/cavalry: Reserve Move this turn.",
  "Chains of Darkness": "Until SoT: tgt -1 M (min 1), -1 Ld (min 2).",
  "Cloud of Corruption":
    'RiP. 3" tmpl w/in 9", dangerous terrain, blocks LoS. Eny w/in 3": -1 T (min 1).',
  "Column of Crystal": 'RiP. 5" tmpl w/in 9": impassable terrain, blocks LoS.',
  "Confounding Convocation": "RiP. Tgt gains Stupidity.",
  "Constellation of the Dragon":
    "Tgt: cast 7+: D6+1 S4 hits; 11+: 2D6+2 S4 AP-1 hits.",
  "Corporeal Unmaking":
    "1 eny unit in combat w/ caster: D3 S5 hits, no armour or Regen saves.",
  "Courage of Aenarion":
    "RiP. Fr unit (can be in combat) Unbreakable. Ends other Enchantments on it.",
  "Crawling Mists":
    'This turn: cast 6+: 1 fr unit w/in 6" gains Reserve Move; 9+: every fr unit w/in 6".',
  "Curse of Arrow Attraction": "Until SoT: re-roll To Hit 1s shooting at tgt.",
  "Curse of Cowardly Flight":
    "Tgt takes a Panic test (even if immune); fail: Gives Ground.",
  "Curse of Hashut":
    "Eny character (any in LoS, even in a unit or combat): T test. Pass: D3 S2 hits. Fail: D3+2 S5 hits, no armour or Regen saves.",
  "Curse of Years":
    "Until SoT: tgt -1 M, WS, T (min 1). Ends other Hexes on it.",
  "Cursing Word":
    "RiP. Tgt -1 WS or BS (your choice, min 1). Ends other Hexes on it.",
  "Daemonic Familiars":
    "1 eny unit in combat w/ caster: 2D6 S2 hits, no armour save.",
  "Daemonic Vessel": "End of turn: caster, mount + unit +1 S, +1 A, +1 AP.",
  "Daemonic Vigour": "End of turn: fr unit +1 M, T, I.",
  "Deathly Cabal":
    "Until SoT: caster + unit 6+ Ward vs non-magical attacks, gain Fear (or Terror if they have Fear).",
  Devolve: "Tgt Ld test; fail: loses W equal to the amount failed by.",
  "Djaf's Incantation of Cursed Blades":
    "Until SoT: fr Nehekharan Undead in caster's Command range re-roll To Hit 1s.",
  Doombolt: '3" tmpl centred on tgt: S3 AP-2 hit to each model under.',
  "Drain Magic": 'RiP. Eny Wizards w/in 24" of caster: +2 to casting values.',
  "Durthu's Wrath":
    "Each model in the fighting rank of the eny unit in combat w/ caster: I test, fail: D3 S4 hits, no armour save.",
  "Earthen Ramparts":
    "Until SoT: fr unit 5+ Ward, defended obstacle if charged; can't march or charge.",
  "Evil Sun Shinin'":
    "Until SoT: fr units in caster's Command range re-roll To Hit 1s, +1 AP.",
  "Fiery Convocation":
    '5" tmpl on tgt, scatters D3+1": S4 AP-2 Flaming hit to each model under.',
  Fireball: "Tgt: 2D6 S4 hits. Flaming.",
  "Fist of Gork (or Mork)":
    '5" tmpl on unit in combat w/ caster, scatters D3+1": S4 AP-1 hit to each model under (friend or foe).',
  "Flames of Hashut":
    "1 eny unit in combat w/ caster: D3+1 S4 AP-1 Flaming hits.",
  "Flaming Sword": "1 eny unit in combat w/ caster: D6+1 S3 Flaming hits.",
  "Fleshy Abundance (Nurgle)": "Nurgle only. RiP. Caster + unit +1 T (max 7).",
  "Flock of Doom":
    '3" tmpl on unit in combat w/ caster, scatters D3+1": S3 hit, Multiple Wounds (2), to each eny model under.',
  "Foetid Whirlpool":
    'RiP. 3" tmpl w/in 18", difficult terrain, scatters D6" each SoT. Eny moving through/under: D3+3 S4 AP-3 hits.',
  "Foot of Gork (or Mork)":
    'RiP. 5" tmpl w/in 15", difficult terrain, scatters 2D6" each SoT. Any unit moving through/under: D3+3 S5 AP-1 hits.',
  "Forest Walker":
    'Fr Wood Elf character in a wood (not fleeing): place in another wood, not w/in 6" of eny. No more moving this phase.',
  "Fury of Athel Loren": "Tgt: D3+1 S6 AP-2 hits, Multiple Wounds (2).",
  "Fury of Khaine":
    "End of turn: fr unit Extra Attacks (+1). Can tgt units in combat.",
  "Fury of the Beast": "End of turn: caster + unit gain Fight in Extra Rank.",
  "Gathering Darkness":
    "Until SoT: tgt -2 I (min 1), -2 Ld (min 2), no Inspiring Presence. Can tgt units in combat.",
  "Gaze of Gork":
    '5D6" line from caster: S5 AP-3 hit to each model under (friend or foe).',
  "Gift of Mutation (Tzeentch)":
    "Tzeentch only. Until SoT: cast 8+: tgt -D3 to WS, S or T; 12+: to two of them (min 1).",
  "Glittering Robe":
    "Until SoT: -1 To Hit vs caster + unit. Ends other Enchantments on them.",
  "Great Bastion":
    "RiP. Fr unit (can be in combat) 6+ Ward; eny front rank charging it take Dangerous Terrain tests (W lost count for combat result). It can't march or charge.",
  Hammerhand: "1 eny unit in combat w/ caster: 2D3 S4 AP-2 hits.",
  "Hand of Khaine":
    "1 eny model in combat w/ caster: 1 S4 hit, no armour save.",
  "Hand of Mork (or Gork)":
    'Fr character (can be in combat): place w/in 2D6", not w/in 3" of eny. Double 1: loses 1 W. Can leave combat.',
  "Hellish Vigour":
    "This turn: cast 7+: 1 fr Necromantic Undead unit in Command range gains Reserve Move; 10+: all of them.",
  "Hidden Pathways": "Until SoT: fr unit gains Reserve Move, may Quick Turn.",
  "In the Gloaming Wildwood":
    "RiP. Tgt Fears your army (Fear-causers cause Terror). Ends other Hexes on it.",
  "Infernal Gateway":
    'Fr character (not fleeing, can be in combat): place w/in 12", not w/in 6" of eny. Can leave combat.',
  "Itchy Nuisance": "Until SoT: tgt -D3 T, -D3 I (min 1).",
  "Khsar's Incantation of the Desert Wind":
    "This turn: cast 6+: 1 fr Nehekharan Undead unit in Command range gains Reserve Move; 10+: all of them.",
  "Maelstrom of Chaos":
    '3" tmpl on tgt, scatters D3+1": S4 AP-3 hit to each eny model under.',
  "Mantle of Ghorok":
    "End of turn: caster +D6 S, +D6 A. Roll a 6: no bonus, caster loses 1 W.",
  "Miasmic Mirage":
    "Until SoT: tgt -2 M (min 1), can't march or charge. Ends other Hexes on it.",
  "Might of Heaven & Earth":
    "End of turn: cast 9+: caster, mount + unit +1 WS, +1 S, Flaming; 12+: all fr units in Command range.",
  "Mind Razor": "Tgt Ld test. Pass: D3 S3 hits. Fail: D3+3 S4 AP-3 hits.",
  Monsoon:
    "RiP. 5\" tmpl w/in 15\", dangerous terrain, blocks LoS, moves D6\" randomly each SoT. Eny it touches: 'drenched' for the game, -1 To Hit shooting; war machines roll D6, on 1 can't shoot.",
  "Mork's Curse": "RiP. Tgt re-rolls Armour Save 6s.",
  "Oaken Shield": "Until SoT: caster + unit 5+ Ward.",
  Phantasmagoria:
    'RiP. 3" tmpl w/in 12", dangerous terrain. Eny ending a move w/in 12": Panic test; fail flees from tmpl, pass gains Impetuous.',
  "Pillar of Fire":
    'RiP. 3" tmpl w/in 12", difficult terrain, scatters D6" each SoT. Eny moving through/under: D3+3 S3 AP-2 Flaming hits.',
  "Pink Fire (Tzeentch)": "Tzeentch only. Tgt: D3+3 S3 Flaming hits.",
  "Plague of Rust": "Until SoT: tgt -2 armour value. Can tgt units in combat.",
  "Plague Wind (Nurgle)":
    'Nurgle only. RiP. 3" tmpl w/in 12", dangerous terrain, moves D6" randomly each SoT. Units it touches (not Nurgle): -1 T this turn.',
  "Power of Darkness": "RiP. Caster +1 to Casting rolls.",
  "Primordial Gloom":
    'RiP. 3" tmpl w/in 12", dangerous terrain. Eny w/in 6": -1 Ld (min 2), open ground is difficult.',
  "Raise Dead":
    'Place 2D3 Risen Zombies w/in 12", not w/in 1" of eny. They can\'t charge this turn.',
  "Rapid Regeneration":
    "Until end of next SoT: fr unit gains Regeneration (5+) and Flammable.",
  "Ravenous Recourse": 'End of turn: fr Stupidity units w/in 12" +2 M.',
  "Sapping Blight":
    "Until SoT: tgt -D3 S (min 1). Can tgt units in combat. Ends other Hexes on it.",
  "Shadowed Assailants":
    "1 eny unit in combat w/ caster: 3D6 S1 hits, no armour or Regen saves.",
  "Shield of Saphery":
    "End of turn: fr unit 5+ Ward. Ends other Enchantments on it.",
  "Shimmering Dragon":
    "Fr character (not fleeing, not moved): Fly (10) this turn.",
  Skitterleap:
    'Fr infantry character (can be in combat): place w/in 24", not w/in 6" of eny. No more moving this phase. Can leave combat.',
  "Soul Eater":
    "1 eny model in combat w/ caster: 1 S3 hit, Multiple Wounds (3), no armour save.",
  "Spectral Doppelganger":
    "1 eny unit in combat w/ caster: 2D6 hits using caster's stats, weapon and rules.",
  "Spectral Steed": "RiP. Fr infantry character gains Ethereal and Fly (10).",
  "Spirit Leech":
    "End of turn: tgt -2 Ld (min 2), no Inspiring Presence. Can tgt units in combat.",
  "Spirits of Wind & Shadow": "Until SoT: tgt gains Random Movement (D6).",
  "Spiritual Vortex":
    'RiP. 5" tmpl w/in 12", dangerous terrain. Eny w/in 8": -1 Ld (min 2), no Inspiring Presence.',
  "Spiteful Torrent":
    'RiP. 3" tmpl w/in 15", difficult terrain, scatters D6" each SoT. Eny moving through/under: 3D6 S2 AP-1 hits.',
  "Steed of Shadows":
    "Fr infantry (not fleeing, not moved): Fly (12) until SoT.",
  "Storm Call": "Until SoT: tgt -1 M, -1 I (min 1). Ends other Hexes on it.",
  "Storm of Ash":
    'Until SoT: eny w/in 9" of caster -1 To Hit (natural 6s still hit).',
  Strangleroot:
    '4D6" line from caster: each eny model under it D3 S3 AP-2 hits.',
  "Stream of Corruption":
    "Flame tmpl from caster over unit in combat w/ them: S3 AP-1 hit to each model under (friend or foe).",
  "Summon Elemental Spirit":
    'RiP. 3" tmpl w/in 15", difficult terrain, blocks LoS, scatters D6" each SoT. Eny moving through/under: D3+3 S4 AP-1 hits.',
  "Swirling Mists":
    "Until SoT: eny shooting at caster + unit re-roll To Hit 6s.",
  Tempest:
    'RiP. 3" tmpl w/in 12", dangerous terrain. Eny w/in 6": open ground is difficult, difficult is dangerous.',
  "The Dwellers Below":
    '3" tmpl on unit in combat w/ caster, scatters D3+1": S3 hit to each eny model under.',
  "The Lady's Gift":
    "RiP. Fr unit (can be in combat): cast 7+ Regeneration (6+); 10+ (5+).",
  "The Lady's Wrath": "RiP. Caster, mount + unit +1 S, +1 AP.",
  "The Summoning": "Tgt: 2D6 S4 AP-1 hits.",
  Toothcracker: "End of turn: cast 7+: fr unit +1 T; 10+: +2 T.",
  "Torrent of Filth":
    "Flame tmpl from caster over unit in combat w/ them: S3 AP-2 hit to each model under (friend or foe).",
  "Travel Mystical Pathway":
    'Fr unit (not fleeing, not moved): place w/in 12", not w/in 6" of eny. No more moving this phase.',
  "Tree Singing":
    'RiP. Cast 7+: 3" tmpl w/in 15"; 9+: 5". A wood, dangerous terrain to eny.',
  "Troll Brainz": "RiP. Tgt gains Stupidity, -1 Ld.",
  Trollguts: "Until SoT: cast 8+: fr unit Regeneration (6+); 11+: (5+).",
  "Unquiet Spirits": "Tgt: 3D6 S2 hits, no armour save.",
  "Usekhp's Incantation of Desiccation":
    "End of turn: tgt -1 S, -1 T (min 1). Ends other Hexes on it.",
  "Vanhal's Danse Macabre":
    "Until SoT: cast 8+: fr unit +D3 to M, WS or I; 12+: to two of them.",
  "Vaul's Unmaking":
    "Eny character (any in LoS, even in a unit or combat): you choose 1 magic item; it's useless for the game.",
  "Veil of Gloom":
    "Until SoT: fr unit 4+ Ward vs templates, 5+ Ward in the Shooting phase.",
  Viletide: "Tgt: 5D6 S1 AP-2 hits.",
  "Vindictive Glare":
    "Tgt: 1 S7 hit, Multiple Wounds (D3), no armour save. Can tgt units in combat.",
  "Vortex of Chaos":
    'RiP. 3" tmpl w/in 15", difficult terrain, scatters D6" each SoT. Any unit moving through/under: D6+1 S3 hits.',
  "Vortex of Darkness":
    'RiP. 3" tmpl w/in 15", difficult terrain, scatters D6" each SoT. Any unit moving through/under: 3D6 S2 hits, no armour save.',
  "Walk Between Worlds":
    "Until SoT: caster + unit gain Ethereal and Reserve Move.",
  "Warp Lightning": "Tgt: D3+1 S5 AP-3 hits.",
  "Wind Blast": "Tgt: D3+3 S5 AP-1 hits, then Gives Ground.",
  "Winds of Chaos (Undivided)":
    "Undivided only. Until SoT: cast 7+: tgt -1 M; 9+: -2 M (min 1).",
  "Word of Pain": "Until SoT: tgt -1 S, -1 T (min 1). Can tgt units in combat.",
};

/**
 * A spell's short effect, or null if the app has none
 * @param {string} name
 */
export function spellEffect(name) {
  return SPELL_EFFECTS[name] ?? null;
}
