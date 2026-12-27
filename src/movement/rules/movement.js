/**
 * A unit's Movement: its base move, a random mover's dice, and a flyer's move
 */
import { hasRule } from "../../utils/rules.js";
import { raised } from "../../core/rules/changes.js";
import { bannersOf } from "../../core/rules/banners.js";
import { isDiceMovement } from "../../parsers/resolve.js";
import { mainProfile } from "../../utils/unit-profile.js";

/**
 * A random mover's dice (Random Movement): `null` if the unit moves
 * normally. The dice are its Movement characteristic ("3D6", "2D6+1") —
 * its own profiles' or its mount's. Several different dice in one unit
 * (a character on a different random mover): roll each, use the lowest.
 * @param {import("../../types").Unit} unit
 * @returns {{ dice: string[] } | null}
 */
export function randomMovement(unit) {
  if (!hasRule(unit, "random movement")) return null;
  const dice = new Set();
  for (const p of unit.stats || [])
    if (isDiceMovement(p.M)) dice.add(String(p.M).replace(/\s+/g, ""));
  if (unit.mount?.mDice) dice.add(unit.mount.mDice);
  // "Random Movement (2D6)" in the list's own rule text
  for (const r of unit.specialRules || []) {
    const m = (r.displayName ?? "").match(/^random movement\s*\(([^)]+)\)/i);
    if (m && isDiceMovement(m[1])) dice.add(m[1].replace(/\s+/g, ""));
  }
  return { dice: [...dice] };
}

/**
 * A unit's Movement in inches for move and charge ranges: its mount's if
 * it has one (a mount's Movement replaces the rider's), else its own M,
 * else the M of a mount line in its profiles (Blood Knights' Nightmares).
 * Null if unknown, or for a mount that moves randomly (see randomMovement).
 * @param {import("../../types").Unit} unit
 * @returns {number | null}
 */
export function baseMovement(unit) {
  if (unit.mount) return unit.mount.m;
  const own = mainProfile(unit)?.M;
  if (own && own !== "-") return Number(own);
  const mountLine = (unit.stats ?? [])
    .slice(1)
    .find((s) => s.M && s.M !== "-" && s.Ld === "-");
  return mountLine ? Number(mountLine.M) : null;
}

/**
 * A Movement with what the unit's banners change (not a flyer's Fly, which
 * isn't the characteristic), and each of those banners
 * @param {number | null} m
 * @param {{ host: import("../../types").Unit, joined: import("../../types").Unit[] }} group
 * @param {import("../../state.js").GameState} game
 */
export function movementWithBanners(m, group, game) {
  const banners = bannersOf(group, game).filter((b) => b.change.m);
  if (m == null || !banners.length) return { m, banners: [] };
  const now = raised(
    m,
    banners.map((b) => b.change),
    "m",
  );
  return { m: Number(now), banners };
}

/**
 * Extract fly movement value from a unit's specialRules or mount data.
 * Returns the numeric fly distance, or null if the unit cannot fly.
 * @param {import("../../types").Unit} unit
 * @returns {number | null}
 */
export function extractFlyMovement(unit) {
  if (unit.mount) {
    const flyRuleStr = (unit.mount.rules || [])
      .map((r) => r || "")
      .find((d) => /^fly\s*\(/i.test(d.trim()));
    const flyMatch = flyRuleStr ? flyRuleStr.match(/\((\d+)\)/) : null;
    return flyMatch ? Number(flyMatch[1]) : null;
  }
  const flyRuleStr = (unit.specialRules || [])
    .map((r) => r.displayName || "")
    .find((d) => /^fly\s*\(/i.test(d.trim()));
  const flyMatch = flyRuleStr ? flyRuleStr.match(/\((\d+)\)/) : null;
  return flyMatch ? Number(flyMatch[1]) : null;
}
