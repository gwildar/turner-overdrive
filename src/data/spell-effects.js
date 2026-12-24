/**
 * What each spell does, in short (from the rules index text). Stats use
 * the game's letters (S, T, AP, Ld, M, WS, I, A, BS).
 * Keyed by spell name, as in LORES (src/data/spells.js).
 * @type {Record<string, string>}
 */
const SPELL_EFFECTS = {
  "'Ere We Go!":
    "This turn: friendly units in the caster's Command range +3\" max charge range, may add +D3 to Charge rolls.",
  "'Neath The Shaden Wodespan":
    'Remains in Play. 5" template within 15", dangerous terrain, blocks line of sight. Enemy units within 6": -2 BS (min 1).',
  "Accursed Mirror":
    "Until your next Start of Turn: target's To Hit 1s (shooting or combat) hit itself: S3 AP-1. Can target units in combat.",
  "Acidic Bile":
    '3" template on target, scatters D3+1": S3 AP-2 hit to each enemy model under.',
  "Acquiescence (Slaanesh)":
    "Slaanesh only. Until end of Combat phase: target Strikes Last.",
  "Ancestral Warriors":
    "1 enemy unit in combat with the caster: cast 7+: 2D3 S2 hits; 11+: 2D6 S4 AP-1 hits. Armour Bane (2).",
  Apotheosis:
    "Friendly infantry/cavalry character (can be in combat): cast 10+ regains D3 Wounds, 12+ D3+1 Wounds; gains Fear (or Terror).",
  "Arcane Urgency":
    "Friendly unit (not fleeing) that has moved this phase may move again.",
  "Ariel's Blessing":
    "Until your next Start of Turn: friendly unit Regeneration (5+).",
  "Bad Moon Rizin'": "End of turn: target -D3 WS, -D3 I (min 1).",
  "Battle Lust":
    "End of turn: friendly unit gains Hatred (all) + Frenzy (its +1 A is for riders and crew, not mounts or beasts).",
  "Big Smartz":
    "Remains in Play. Friendly units in the caster's Command range re-roll failed Stupidity tests (and may retest one failed this turn).",
  "Black Horror":
    'Remains in Play. 5" template within 18", dangerous terrain, moves 2D6" randomly each Start of Turn. Enemy units it touches: D6 S tests, lose 1 Wound per failed test.',
  "Blackened Bolts": "Target: 2D6 S3 AP-1 hits. Unsaved wounds: Panic test.",
  "Blue Fire (Tzeentch)": "Tzeentch only. Target: D6+3 S4 AP-2 Flaming hits.",
  "Brain Bursta":
    "1 enemy model in combat with the caster: 1 S6 hit, Multiple Wounds (D3), no armour or Regeneration saves.",
  "Burning Alignment": "Target: 2D6 S4 hits. Flaming.",
  "Burning Gaze":
    '5D6" line from the caster: S4 hit, no armour save, to each enemy model under.',
  "Cacophonic Hymn (Slaanesh)":
    "Slaanesh only. Remains in Play. Ends Enchantments on target; target gains Stupidity.",
  "Call of the Wild": "Friendly infantry/cavalry: Reserve Move this turn.",
  "Chains of Darkness":
    "Until your next Start of Turn: target -1 M (min 1), -1 Ld (min 2).",
  "Cloud of Corruption":
    'Remains in Play. 3" template within 9", dangerous terrain, blocks line of sight. Enemy units within 3": -1 T (min 1).',
  "Column of Crystal":
    'Remains in Play. 5" template within 9": impassable terrain, blocks line of sight.',
  "Confounding Convocation": "Remains in Play. Target gains Stupidity.",
  "Constellation of the Dragon":
    "Target: cast 7+: D6+1 S4 hits; 11+: 2D6+2 S4 AP-1 hits.",
  "Corporeal Unmaking":
    "1 enemy unit in combat with the caster: D3 S5 hits, no armour or Regeneration saves.",
  "Courage of Aenarion":
    "Remains in Play. Friendly unit (can be in combat) Unbreakable. Ends other Enchantments on it.",
  "Crawling Mists":
    'This turn: cast 6+: 1 friendly unit within 6" gains Reserve Move; 9+: every friendly unit within 6".',
  "Curse of Arrow Attraction":
    "Until your next Start of Turn: re-roll To Hit 1s shooting at target.",
  "Curse of Cowardly Flight":
    "Target takes a Panic test (even if immune); if failed: Gives Ground.",
  "Curse of Hashut":
    "Enemy character (any in line of sight, even in a unit or combat): T test. Pass: D3 S2 hits. Fail: D3+2 S5 hits, no armour or Regeneration saves.",
  "Curse of Years":
    "Until your next Start of Turn: target -1 M, WS, T (min 1). Ends other Hexes on it.",
  "Cursing Word":
    "Remains in Play. Target -1 WS or BS (your choice, min 1). Ends other Hexes on it.",
  "Daemonic Familiars":
    "1 enemy unit in combat with the caster: 2D6 S2 hits, no armour save.",
  "Daemonic Vessel":
    "End of turn: the caster, their mount and unit +1 S, +1 A, +1 AP.",
  "Daemonic Vigour": "End of turn: friendly unit +1 M, T, I.",
  "Deathly Cabal":
    "Until your next Start of Turn: the caster and their unit 6+ Ward vs non-magical attacks, gain Fear (or Terror if they have Fear).",
  Devolve:
    "Target Ld test; if failed: loses Wounds equal to the amount failed by.",
  "Djaf's Incantation of Cursed Blades":
    "Until your next Start of Turn: friendly Nehekharan Undead in the caster's Command range re-roll To Hit 1s.",
  Doombolt: '3" template centred on target: S3 AP-2 hit to each model under.',
  "Drain Magic":
    'Remains in Play. Enemy Wizards within 24" of caster: +2 to casting values.',
  "Durthu's Wrath":
    "Each model in the fighting rank of the enemy unit in combat with the caster: I test, fail: D3 S4 hits, no armour save.",
  "Earthen Ramparts":
    "Until your next Start of Turn: friendly unit 5+ Ward, defended obstacle if charged; can't march or charge.",
  "Engine of the Gods": "Target: 2D6 S4 hits. Flaming.",
  "Evil Sun Shinin'":
    "Until your next Start of Turn: friendly units in the caster's Command range re-roll To Hit 1s, +1 AP.",
  "Fiery Convocation":
    '5" template on target, scatters D3+1": S4 AP-2 Flaming hit to each model under.',
  Fireball: "Target: 2D6 S4 hits. Flaming.",
  "Fist of Gork (or Mork)":
    '5" template on unit in combat with the caster, scatters D3+1": S4 AP-1 hit to each model under (friend or foe).',
  "Flames of Hashut":
    "1 enemy unit in combat with the caster: D3+1 S4 AP-1 Flaming hits.",
  "Flaming Sword":
    "1 enemy unit in combat with the caster: D6+1 S3 Flaming hits.",
  "Fleshy Abundance (Nurgle)":
    "Nurgle only. Remains in Play. The caster and their unit +1 T (max 7).",
  "Flock of Doom":
    '3" template on unit in combat with the caster, scatters D3+1": S3 hit, Multiple Wounds (2), to each enemy model under.',
  "Foetid Whirlpool":
    'Remains in Play. 3" template within 18", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S4 AP-3 hits.',
  "Foot of Gork (or Mork)":
    'Remains in Play. 5" template within 15", difficult terrain, scatters 2D6" each Start of Turn. Any unit moving through or under it: D3+3 S5 AP-1 hits.',
  "Forest Walker":
    'Friendly Wood Elf character in a wood (not fleeing): place in another wood, not within 6" of enemy. No more moving this phase.',
  "Fury of Athel Loren": "Target: D3+1 S6 AP-2 hits, Multiple Wounds (2).",
  "Fury of Khaine":
    "End of turn: friendly unit Extra Attacks (+1). Can target units in combat.",
  "Fury of the Beast":
    "End of turn: the caster and their unit gain Fight in Extra Rank.",
  "Gathering Darkness":
    "Until your next Start of Turn: target -2 I (min 1), -2 Ld (min 2), no Inspiring Presence. Can target units in combat.",
  "Gaze of Gork":
    '5D6" line from the caster: S5 AP-3 hit to each model under (friend or foe).',
  "Gift of Mutation (Tzeentch)":
    "Tzeentch only. Until your next Start of Turn: cast 8+: target -D3 to WS, S or T; 12+: to two of them (min 1).",
  "Glittering Robe":
    "Until your next Start of Turn: -1 To Hit vs the caster and their unit. Ends other Enchantments on them.",
  "Great Bastion":
    "Remains in Play. Friendly unit (can be in combat) 6+ Ward; enemy front rank charging it take Dangerous Terrain tests (W lost count for combat result). It can't march or charge.",
  Hammerhand: "1 enemy unit in combat with the caster: 2D3 S4 AP-2 hits.",
  "Hand of Khaine":
    "1 enemy model in combat with the caster: 1 S4 hit, no armour save.",
  "Hand of Mork (or Gork)":
    'Friendly character (can be in combat): place within 2D6", not within 3" of enemy. Double 1: loses 1 Wound. Can leave combat.',
  "Hellish Vigour":
    "This turn: 1 friendly Necromantic Undead unit in Command range gains Reserve Move; cast 10+: all of them.",
  "Hidden Pathways":
    "Until your next Start of Turn: friendly unit gains Reserve Move, may Quick Turn.",
  "In the Gloaming Wildwood":
    "Remains in Play. Target Fears your army (Fear-causers cause Terror). Ends other Hexes on it.",
  "Infernal Gateway":
    'Friendly character (not fleeing, can be in combat): place within 12", not within 6" of enemy. Can leave combat.',
  "Itchy Nuisance":
    "Until your next Start of Turn: target -D3 T, -D3 I (min 1).",
  "Khsar's Incantation of the Desert Wind":
    "This turn: cast 6+: 1 friendly Nehekharan Undead unit in Command range gains Reserve Move; 10+: all of them.",
  "Light of Death":
    "Target Ld test. Pass: D3 S3 AP-1 hits. Fail: D6+3 S6 hits, Multiple Wounds (2), no armour or Regeneration save.",
  "Light of Protection":
    'Remains in Play. The caster and friendly units within 18": 6+ Ward, and enemies are -1 To Hit them. Ends if the caster casts its other Vortex of Souls spell.',
  "Maelstrom of Chaos":
    '3" template on target, scatters D3+1": S4 AP-3 hit to each enemy model under.',
  "Mantle of Ghorok":
    "End of turn: caster +D6 S, +D6 A. Roll a 6: no bonus, caster loses 1 Wound.",
  "Miasmic Mirage":
    "Until your next Start of Turn: target -2 M (min 1), can't march or charge. Ends other Hexes on it.",
  "Might of Heaven & Earth":
    "End of turn: cast 9+: the caster, their mount and unit +1 WS, +1 S, Flaming; 12+: all friendly units in Command range.",
  "Mind Razor": "Target Ld test. Pass: D3 S3 hits. Fail: D3+3 S4 AP-3 hits.",
  Monsoon:
    "Remains in Play. 5\" template within 15\", dangerous terrain, blocks line of sight, moves D6\" randomly each Start of Turn. Enemy units it touches: 'drenched' for the game, -1 To Hit shooting; war machines roll D6, on 1 can't shoot.",
  "Mork's Curse": "Remains in Play. Target re-rolls Armour Save 6s.",
  "Oaken Shield":
    "Until your next Start of Turn: the caster and their unit 5+ Ward.",
  Phantasmagoria:
    'Remains in Play. 3" template within 12", dangerous terrain. Enemy units ending a move within 12": Panic test; fail flees from template, pass gains Impetuous.',
  "Pillar of Fire":
    'Remains in Play. 3" template within 12", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S3 AP-2 Flaming hits.',
  "Pink Fire (Tzeentch)": "Tzeentch only. Target: D3+3 S3 Flaming hits.",
  "Plague of Rust":
    "Until your next Start of Turn: target -2 armour value. Can target units in combat.",
  "Plague Wind (Nurgle)":
    'Nurgle only. Remains in Play. 3" template within 12", dangerous terrain, moves D6" randomly each Start of Turn. Units it touches (not Nurgle): -1 T this turn.',
  "Portent of Warding":
    'Remains in Play. The caster and friendly units within 12": 6+ Ward. Ends if the caster casts Burning Alignment.',
  "Power of Darkness": "Remains in Play. Caster +1 to Casting rolls.",
  "Primordial Gloom":
    'Remains in Play. 3" template within 12", dangerous terrain. Enemy units within 6": -1 Ld (min 2), open ground is difficult.',
  "Raise Dead":
    'Place 2D3 Risen Zombies within 12", not within 1" of enemy. They can\'t charge this turn.',
  "Rapid Regeneration":
    "Until the end of your next Start of Turn: friendly unit gains Regeneration (5+) and Flammable.",
  "Ravenous Recourse": 'End of turn: friendly Stupidity units within 12" +2 M.',
  "Sapping Blight":
    "Until your next Start of Turn: target -D3 S (min 1). Can target units in combat. Ends other Hexes on it.",
  "Shadowed Assailants":
    "1 enemy unit in combat with the caster: 3D6 S1 hits, no armour or Regeneration saves.",
  "Shield of Saphery":
    "End of turn: friendly unit 5+ Ward. Ends other Enchantments on it.",
  "Shimmering Dragon":
    "Friendly character (not fleeing, not moved): Fly (10) this turn.",
  Skitterleap:
    'Friendly infantry character (can be in combat): place within 24", not within 6" of enemy. No more moving this phase. Can leave combat.',
  "Solar Engine (Beam of Chotec)": "Target: 3D3 S5 AP-2 hits. Flaming.",
  "Soul Eater":
    "1 enemy model in combat with the caster: 1 S3 hit, Multiple Wounds (3), no armour save.",
  "Spectral Doppelganger":
    "1 enemy unit in combat with the caster: 2D6 hits using the caster's stats, weapon and rules.",
  "Spectral Steed":
    "Remains in Play. Friendly infantry character gains Ethereal and Fly (10).",
  "Spirit Leech":
    "End of turn: target -2 Ld (min 2), no Inspiring Presence. Can target units in combat.",
  "Spirits of Wind & Shadow":
    "Until your next Start of Turn: target gains Random Movement (D6).",
  "Spiritual Vortex":
    'Remains in Play. 5" template within 12", dangerous terrain. Enemy units within 8": -1 Ld (min 2), no Inspiring Presence.',
  "Spiteful Torrent":
    'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Enemy units moving through or under it: 3D6 S2 AP-1 hits.',
  "Steed of Shadows":
    "Friendly infantry (not fleeing, not moved): Fly (12) until your next Start of Turn.",
  "Storm Call":
    "Until your next Start of Turn: target -1 M, -1 I (min 1). Ends other Hexes on it.",
  "Storm of Ash":
    'Until your next Start of Turn: enemy within 9" of caster -1 To Hit (natural 6s still hit).',
  Strangleroot:
    '4D6" line from the caster: each enemy model under it D3 S3 AP-2 hits.',
  "Stream of Corruption":
    "Flame template from the caster over unit in combat with them: S3 AP-1 hit to each model under (friend or foe).",
  "Summon Elemental Spirit":
    'Remains in Play. 3" template within 15", difficult terrain, blocks line of sight, scatters D6" each Start of Turn. Enemy units moving through or under it: D3+3 S4 AP-1 hits.',
  "Swirling Mists":
    "Until your next Start of Turn: enemy shooting at the caster and their unit re-roll To Hit 6s.",
  Tempest:
    'Remains in Play. 3" template within 12", dangerous terrain. Enemy units within 6": open ground is difficult, difficult is dangerous.',
  "The Dwellers Below":
    '3" template on unit in combat with the caster, scatters D3+1": S3 hit to each enemy model under.',
  "The Lady's Gift":
    "Remains in Play. Friendly unit (can be in combat): cast 7+ Regeneration (6+); 10+ (5+).",
  "The Lady's Wrath":
    "Remains in Play. The caster, their mount and unit +1 S, +1 AP.",
  "The Summoning": "Target: 2D6 S4 AP-1 hits.",
  Toothcracker: "End of turn: cast 7+: friendly unit +1 T; 10+: +2 T.",
  "Torrent of Filth":
    "Flame template from the caster over unit in combat with them: S3 AP-2 hit to each model under (friend or foe).",
  "Travel Mystical Pathway":
    'Friendly unit (not fleeing, not moved): place within 12", not within 6" of enemy. No more moving this phase.',
  "Tree Singing":
    'Remains in Play. Cast 7+: 3" template within 15"; 9+: 5". A wood, dangerous terrain to enemy.',
  "Troll Brainz": "Remains in Play. Target gains Stupidity, -1 Ld.",
  Trollguts:
    "Until your next Start of Turn: cast 8+: friendly unit Regeneration (6+); 11+: (5+).",
  "Unquiet Spirits": "Target: 3D6 S2 hits, no armour save.",
  "Usekhp's Incantation of Desiccation":
    "End of turn: target -1 S, -1 T (min 1). Ends other Hexes on it.",
  "Vanhal's Danse Macabre":
    "Until your next Start of Turn: cast 8+: friendly unit +D3 to M, WS or I; 12+: to two of them.",
  "Vaul's Unmaking":
    "Enemy character (any in line of sight, even in a unit or combat): you choose 1 magic item; it's useless for the game.",
  "Veil of Gloom":
    "Until your next Start of Turn: friendly unit 4+ Ward vs templates, 5+ Ward in the Shooting phase.",
  Viletide: "Target: 5D6 S1 AP-2 hits.",
  "Vindictive Glare":
    "Target: 1 S7 hit, Multiple Wounds (D3), no armour save. Can target units in combat.",
  "Vortex of Chaos":
    'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Any unit moving through or under it: D6+1 S3 hits.',
  "Vortex of Darkness":
    'Remains in Play. 3" template within 15", difficult terrain, scatters D6" each Start of Turn. Any unit moving through or under it: 3D6 S2 hits, no armour save.',
  "Walk Between Worlds":
    "Until your next Start of Turn: the caster and their unit gain Ethereal and Reserve Move.",
  "Warp Lightning": "Target: D3+1 S5 AP-3 hits.",
  "Wind Blast": "Target: D3+3 S5 AP-1 hits, then Gives Ground.",
  "Winds of Chaos (Undivided)":
    "Undivided only. Until your next Start of Turn: cast 7+: target -1 M; 9+: -2 M (min 1).",
  "Word of Pain":
    "Until your next Start of Turn: target -1 S, -1 T (min 1). Can target units in combat.",
};

/**
 * A spell's short effect, or null if the app has none
 * @param {string} name
 */
export function spellEffect(name) {
  return SPELL_EFFECTS[name] ?? null;
}

/**
 * The numbers a spell changes on its unit's card. Not those that depend on
 * a roll or a charge, nor what a card doesn't show (Movement): their text
 * says it
 * @type {Record<string, import("./types").SpellChange>}
 */
const SPELL_CHANGES = {
  "Ariel's Blessing": { regen: "5+" },
  "Daemonic Vessel": { s: 1, a: 1, ap: -1 },
  "Daemonic Vigour": { t: 1, i: 1 },
  "Earthen Ramparts": { ward: "5+" },
  "Evil Sun Shinin'": { ap: -1 },
  "Fleshy Abundance (Nurgle)": { t: 1, max: 7, notMonster: true },
  "Fury of Khaine": { a: 1 },
  "Great Bastion": { ward: "6+" },
  "Light of Protection": { ward: "6+" },
  "Oaken Shield": { ward: "5+" },
  "Portent of Warding": { ward: "6+" },
  "Rapid Regeneration": { regen: "5+" },
  "Shield of Saphery": { ward: "5+" },
  "The Lady's Wrath": { s: 1, ap: -1 },
};

/**
 * The numbers a spell changes, or null if it changes none
 * @param {string} name
 */
export const spellChange = (name) => SPELL_CHANGES[name] ?? null;

/**
 * Spells that change how a unit moves: their effect shows on the
 * Movement and Charge panels
 */
const MOVING_SPELLS = new Set([
  "'Ere We Go!",
  "Arcane Urgency",
  "Black Horror",
  "Call of the Wild",
  "Crawling Mists",
  "Earthen Ramparts",
  "Great Bastion",
  "Hellish Vigour",
  "Hidden Pathways",
  "Khsar's Incantation of the Desert Wind",
  "Miasmic Mirage",
  "Monsoon",
  "Phantasmagoria",
  "Plague Wind (Nurgle)",
  "Raise Dead",
  "Shimmering Dragon",
  "Spectral Steed",
  "Spirits of Wind & Shadow",
  "Steed of Shadows",
  "Travel Mystical Pathway",
  "Walk Between Worlds",
]);

/**
 * Whether a spell changes how a unit moves
 * @param {string} name
 */
export const spellMoves = (name) => MOVING_SPELLS.has(name);

/** Range Self, but on one unit in Command range (or all, on a high roll) */
const UNIT_IN_COMMAND = new Set([
  "Hellish Vigour",
  "Khsar's Incantation of the Desert Wind",
]);

/**
 * Whether a spell with range Self goes on a unit you pick
 * @param {string} name
 */
export const spellPicksUnit = (name) => UNIT_IN_COMMAND.has(name);

/**
 * Range Self, on the caster's unit too (those on every friendly unit in
 * range as well), not the caster alone
 */
const ON_CASTERS_UNIT = new Set([
  "'Ere We Go!",
  "Big Smartz",
  "Daemonic Vessel",
  "Deathly Cabal",
  "Djaf's Incantation of Cursed Blades",
  "Evil Sun Shinin'",
  "Fleshy Abundance (Nurgle)",
  "Fury of the Beast",
  "Glittering Robe",
  "Light of Protection",
  "Might of Heaven & Earth",
  "Oaken Shield",
  "Portent of Warding",
  "Swirling Mists",
  "The Lady's Wrath",
  "Walk Between Worlds",
]);

/**
 * Whether a spell cast on its caster is on the unit they have joined too
 * @param {string} name
 */
export const spellOnUnit = (name) => ON_CASTERS_UNIT.has(name);
