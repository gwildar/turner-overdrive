/**
 * A unit's own Leadership: its profile's, a crewed unit's two, and a
 * Warband's with its ranks
 */
import { hasRule } from "../../utils/rules.js";
import { mainProfile } from "../../utils/unit-profile.js";

/** @param {import("../../types").Unit} u */
export function getUnitLd(u) {
  if (u.stats) {
    for (const profile of u.stats) {
      if (profile.Ld && profile.Ld !== "-") return profile.Ld;
    }
  }
  return "?";
}

// For crewed units (beast + handlers), returns { primary, alt } where primary is the
// handlers' Ld (used while alive) and alt is the beast's own Ld (fallback).
// Returns null when there is only one distinct Ld value.
/** @param {import("../../types").Unit} u */
export function getCrewedLds(u) {
  const beast = mainProfile(u);
  if (!beast?.crewed || u.stats.length < 2) return null;
  const beastLd = beast.Ld && beast.Ld !== "-" ? beast.Ld : null;
  /** @type {string | null} */
  let crewLd = null;
  for (let i = 1; i < u.stats.length; i++) {
    if (u.stats[i].Ld && u.stats[i].Ld !== "-") {
      crewLd = u.stats[i].Ld;
      break;
    }
  }
  if (!beastLd || !crewLd || beastLd === crewLd) return null;
  return { primary: crewLd, alt: beastLd };
}

/**
 * Leadership to show for a unit's own profile: "7", or "8/4" for a crewed
 * monster (crew's Ld while they live / the beast's own).
 * @param {import("../../types").Unit} u
 */
export function unitLdLabel(u) {
  const crewed = getCrewedLds(u);
  return crewed ? `${crewed.primary}/${crewed.alt}` : getUnitLd(u);
}

/**
 * Warband: Leadership plus the current Rank Bonus, up to 10 (not when
 * fleeing, nor for Restraint or an Impetuous unit's charge test). Null when
 * ranks don't change it.
 * @param {import("../../types").Unit} unit
 * @param {string} ld
 * @param {import("../types").Formation | null} formation
 * @returns {string | null}
 */
export function warbandLd(unit, ld, formation) {
  if (!formation?.bonus || !hasRule(unit, "warband")) return null;
  if (!/^\d+$/.test(ld)) return null;
  const withRanks = Math.min(10, Number(ld) + formation.bonus);
  return withRanks > Number(ld) ? String(withRanks) : null;
}
