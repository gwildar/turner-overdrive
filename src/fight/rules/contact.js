/**
 * How many of a rank's models are in base contact with the enemy's front:
 * those along it, and one at each corner
 * @param {import("../types").Front} a
 * @param {import("../types").Front} b
 */
export function inContact(a, b) {
  const along =
    a.base && b.base ? Math.floor((b.width * b.base) / a.base) : b.width;
  return Math.min(a.width, along + 2);
}
