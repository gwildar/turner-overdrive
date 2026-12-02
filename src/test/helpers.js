import { partial } from "./typed.js";
import { byId } from "../dom.js";
import { importArmy } from "../army.js";
import {
  saveSpellSelections,
  savePhaseIndex,
  saveRound,
  saveFirstTurn,
  saveIsOpponentTurn,
} from "../state.js";
import { getCasters } from "../army.js";
import { addCombatProfile } from "../parsers/army-from-list.js";

import darkElvesJson from "./fixtures/dark-elves.owb.json";
import lizardmenJson from "./fixtures/lizardmen.owb.json";
import bretonniaJson from "./fixtures/bretonnia.owb.json";
import bretonniaChargeJson from "./fixtures/bretonnia-charge.owb.json";
import bretonnianExilesJson from "./fixtures/bretonnian-exiles.owb.json";
import exilesCorrectJson from "./fixtures/exiles-correct.owb.json";
import vampireCountsJson from "./fixtures/vampire-counts.owb.json";
import ogreKingdomsJson from "./fixtures/ogre-kingdoms.owb.json";
import forestGoblinsJson from "./fixtures/forest-goblins.owb.json";
import mcSkeletonHordeJson from "./fixtures/mc-skeleton-horde.owb.json";
import woodElvesJson from "./fixtures/wood-elves.owb.json";
import trollsJson from "./fixtures/trolls.owb.json";
import grandCathayJson from "./fixtures/grand-cathay.owb.json";
import alienorJson from "./fixtures/alienor-de-parravon.owb.json";
import santasJollyElvesJson from "./fixtures/santas-jolly-elves.owb.json";
import deRenegadeDraftJson from "./fixtures/de-renegade-draft.owb.json";
import tsnJuneJson from "./fixtures/tsn-june.owb.json";

export function loadArmy(fixture) {
  const jsonMap = {
    "dark-elves": darkElvesJson,
    lizardmen: lizardmenJson,
    bretonnia: bretonniaJson,
    "bretonnia-charge": bretonniaChargeJson,
    "bretonnian-exiles": bretonnianExilesJson,
    "exiles-correct": exilesCorrectJson,
    "vampire-counts": vampireCountsJson,
    "ogre-kingdoms": ogreKingdomsJson,
    "forest-goblins": forestGoblinsJson,
    "mc-skeleton-horde": mcSkeletonHordeJson,
    "wood-elves": woodElvesJson,
    trolls: trollsJson,
    "grand-cathay": grandCathayJson,
    "alienor-de-parravon": alienorJson,
    "santas-jolly-elves": santasJollyElvesJson,
    "de-renegade-draft": deRenegadeDraftJson,
    "tsn-june": tsnJuneJson,
  };
  const json = jsonMap[fixture];
  const army = importArmy(json);

  // Initialise empty spell selections
  const casters = getCasters(army);
  /** @type {import("../types").SpellSelections} */
  const selections = partial({});
  for (const c of casters) {
    selections[c.id] = {};
  }
  saveSpellSelections(selections);

  return army;
}

/**
 * An army built (or changed) by hand in a test, with the combat profiles
 * the parser would have given its units
 * @template {{ units: any[] }} T
 * @param {T} army
 * @returns {T}
 */
/** @param {import("../types").Army} army */
export function withCombatProfiles(army) {
  army.units.forEach(addCombatProfile);
  return army;
}

/**
 * @param {import("../types").Army} army
 * @param {import("../types").FirstTurn} [firstTurn]
 */
export function startGame(army, firstTurn = "you") {
  saveFirstTurn(firstTurn);
  saveIsOpponentTurn(false);
  savePhaseIndex(0);
  saveRound(1);
  return army;
}

export function getApp() {
  return byId("app");
}
