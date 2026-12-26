/**
 * Supplement registry.
 *
 * Community supplements are versioned per army composition. Each Renegade
 * composition lists the rules versions a player can choose from (Settings →
 * Community Supplements); the first is the default. A version is a stack of
 * supplement data layers, highest priority first, that sit over the core data.
 *
 * Supplement data only ever applies to an army of its own composition and the
 * chosen version: standard armies always use the core data alone. Lookups go
 * through getRuleset() in parsers/resolve.js.
 */

import { COMBAT_WEAPONS, RANGED_WEAPONS } from "../weapons.js";
import rlpV15 from "./rlp-v1.5.js";
import deRenegade from "./de-renegade.js";
import deFinal from "./de-final.js";
import okRenegade from "./ok-renegade.js";
import okFinal from "./ok-final.js";
import skRenegade from "./sk-renegade.js";
import cdRenegade from "./cd-renegade.js";
import lmRenegade from "./lm-renegade.js";
import vcRenegade from "./vc-renegade.js";
import docRenegade from "./doc-renegade.js";

/** @typedef {import("../types").Supplement} Supplement */

/**
 * @typedef {object} SupplementVersion
 * @property {string} id - stored in settings, e.g. "v1.5.2.2"
 * @property {string} label - shown in the version picker
 * @property {Supplement[]} layers - supplement data, highest priority first
 * @property {Record<string, string>} [loreRemaps] - replaces the
 *   composition's loreRemaps when this version is chosen
 * @property {import("../types").CompositionRule[]} [rules] - rules this
 *   version alone gives (or takes away from) the army's units, read as a
 *   composition's are
 */

/** The Renegade Legacy Pack v1.5 PDF: the default for every Renegade army. */
const V1_5 = { id: "v1.5", label: "v1.5 (PDF)", layers: [rlpV15] };

/**
 * A community draft. Anything the draft doesn't redefine falls back to v1.5.
 * @param {string} id - its version, e.g. "v1.5.2.2"
 * @param {Supplement} data
 * @param {Record<string, string>} [loreRemaps]
 * @returns {SupplementVersion}
 */
const draft = (id, data, loreRemaps) => ({
  id,
  label: `${id} draft`,
  layers: [data, rlpV15],
  loreRemaps,
});

/**
 * A draft's final version, holding only what it changes. The draft stays on
 * offer beside it: list builders still make lists for it.
 * @param {string} id - its version, e.g. "v1.5.3.2.1"
 * @param {Supplement} data
 * @param {Supplement} draftData - the draft it finishes
 * @param {Record<string, string>} [loreRemaps]
 * @returns {SupplementVersion}
 */
const final = (id, data, draftData, loreRemaps) => ({
  id,
  label: `${id} final`,
  layers: [data, draftData, rlpV15],
  loreRemaps,
});

/** @type {Record<string, SupplementVersion[]>} */
export const SUPPLEMENT_VERSIONS = {
  "de-renegade": [
    V1_5,
    draft("v1.5.2.2", deRenegade, { naggaroth: "naggaroth-renegade" }),
    final("v1.5.3.2.1", deFinal, deRenegade, {
      naggaroth: "naggaroth-v1.5.3.2.1",
    }),
  ],
  "ok-renegade": [
    {
      ...V1_5,
      // a v1.5 rule only: the Monstrous Infantry regiments, not Yhetees
      rules: [
        {
          rule: "Monstrous Ranks",
          unitIds: [
            "badlands-ogre-bulls",
            "ironguts",
            "leadbelchers",
            "maneaters",
            "ogre-bulls",
          ],
        },
      ],
    },
    draft("v1.5.2.2", okRenegade, { "great-maw": "great-maw-renegade" }),
    final("v1.5.3.2.1", okFinal, okRenegade, {
      "great-maw": "great-maw-v1.5.3.2.1",
    }),
  ],
  "sk-renegade": [
    V1_5,
    draft("v1.5.2.2", skRenegade, { "horned-rat": "horned-rat-renegade" }),
  ],
  "vc-renegade": [V1_5, draft("v1.5.3.1", vcRenegade)],
  "lm-renegade": [
    V1_5,
    draft("v1.5.2.2", lmRenegade, {
      lustria: "lustria-renegade",
      "engine-of-the-gods": "engine-of-the-gods-renegade",
    }),
  ],
  "cd-renegade": [V1_5, draft("v1.5.2.2", cdRenegade)],
  "doc-renegade": [
    V1_5,
    draft("v1.5.2.1", docRenegade, { daemons: "daemons-renegade" }),
  ],
};

/**
 * @param {string | null | undefined} composition
 * @returns {SupplementVersion[]} the versions on offer for a composition
 */
export function supplementVersions(composition) {
  return SUPPLEMENT_VERSIONS[composition ?? ""] ?? [];
}

/**
 * The version to use: the requested one if the composition offers it,
 * otherwise its default. Null for compositions without supplements.
 * @param {string | null | undefined} composition
 * @param {string | null | undefined} versionId
 * @returns {SupplementVersion | null}
 */
export function findSupplementVersion(composition, versionId) {
  const versions = supplementVersions(composition);
  return versions.find((v) => v.id === versionId) ?? versions[0] ?? null;
}

/**
 * One rules version of one composition, as an army and its units name it:
 * "de-renegade v1.5.2.2"; null for none (the legacy rules)
 * @param {string} composition
 * @param {SupplementVersion | null} version
 */
export const rulesVersionOf = (composition, version) =>
  version ? `${composition} ${version.id}` : null;

/**
 * Each rules version's own rules, highest priority first, by the name
 * rulesVersionOf gives it
 * @type {Map<string | null, import("../types").SpecialRule[]>}
 */
export const VERSION_RULES = new Map(
  Object.entries(SUPPLEMENT_VERSIONS).flatMap(([composition, versions]) =>
    versions.map((v) => [
      rulesVersionOf(composition, v),
      v.layers.flatMap((l) => l.specialRules ?? []),
    ]),
  ),
);

/**
 * Each rules version's weapons over the core ones, by the name
 * rulesVersionOf gives it (read with weaponTables)
 * @type {Map<string | null, import("../version-weapons.js").WeaponTables>}
 */
export const VERSION_WEAPONS = new Map(
  Object.entries(SUPPLEMENT_VERSIONS).flatMap(([composition, versions]) =>
    versions.map((v) => {
      const lowestFirst = [...v.layers].reverse();
      return [
        rulesVersionOf(composition, v),
        {
          combat: Object.assign(
            {},
            COMBAT_WEAPONS,
            ...lowestFirst.map((l) => l.combat_weapons ?? {}),
          ),
          ranged: Object.assign(
            {},
            RANGED_WEAPONS,
            ...lowestFirst.map((l) => l.ranged_weapons ?? {}),
          ),
        },
      ];
    }),
  ),
);

const supplements = [
  rlpV15,
  deRenegade,
  deFinal,
  okRenegade,
  okFinal,
  skRenegade,
  cdRenegade,
  lmRenegade,
  vcRenegade,
  docRenegade,
];

// ── Everything from every supplement ───────────────────────────────
// For listings and data checks only — never for resolving an army's
// units, rules, items or weapons, which must go through getRuleset().

export const SUPPLEMENT_UNITS = Object.assign(
  {},
  ...supplements.map((s) => s.units || {}),
);

export const SUPPLEMENT_RULES = supplements.flatMap(
  (s) => s.specialRules || [],
);

export const SUPPLEMENT_ITEMS = supplements.flatMap((s) => s.magicItems || []);

// Spell lores are keyed per version ("naggaroth-v1.5", "naggaroth-renegade")
// and chosen by the version's loreRemaps, so they can all be registered.
export const SUPPLEMENT_SPELLS = Object.assign(
  {},
  ...supplements.map((s) => s.spells || {}),
);
