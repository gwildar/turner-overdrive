/** How wide a model stands: its base's front, in mm */
import { BASE_SIZES } from "../../data/base-sizes.js";
import { mountKeysOf } from "../../parsers/mounts.js";

/**
 * Its mount's base when it rides one, or else its own
 * @param {import("../../types").Unit} unit
 * @returns {number | null} null when it isn't known
 */
export function baseOf(unit) {
  const keys = [
    ...(unit.mount ? mountKeysOf(unit.mount.name) : []),
    (unit.dataKey ?? "").replace(/-renegade$/, ""),
  ];
  const key = keys.find((k) => k in BASE_SIZES);
  return key ? BASE_SIZES[key][0] : null;
}
