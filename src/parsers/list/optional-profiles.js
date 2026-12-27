/**
 * Profiles that are there only when the list takes an option (byOption: a
 * Stonehorn's Ogre Crew), on a unit or on its mount
 */
import { withoutBrackets } from "../../utils/kit.js";

/** @typedef {import("../../data/types").UnitProfile} UnitProfile */

/**
 * Whether an option gives this profile: "Additional Ogre Crew (Hand
 * weapon…)", or "Ogre Crew" in a Battle Builder list; or kit named as this
 * profile's ("Harpoon launcher (Ogre Crew)")
 * @param {string} option
 * @param {UnitProfile} line
 */
const gives = (option, line) => {
  const name = line.byOption?.toLowerCase();
  if (!name) return false;
  return (
    withoutBrackets(option).toLowerCase().endsWith(name) ||
    option.toLowerCase().includes(`(${name})`)
  );
};

/**
 * The profiles a unit or mount has, with the options the list takes
 * @param {UnitProfile[]} profiles
 * @param {string[]} options
 */
export const chosenProfiles = (profiles, options) =>
  profiles.some((p) => p.byOption)
    ? profiles.filter((p) => !p.byOption || options.some((o) => gives(o, p)))
    : profiles;

/**
 * The list's unit once its options have given their profiles: they aren't
 * rules or kit of its own, and a unit's profile brings its kit, named for
 * it as a list names it ("harpoon launcher (Ogre Crew)")
 * @template {{ options: string[], equipment: string[] }} U
 * @param {U} u
 * @param {UnitProfile[]} stats - the unit's own
 * @param {UnitProfile[]} mountCrew
 * @returns {U}
 */
export function withoutProfileOptions(u, stats, mountCrew) {
  const own = stats.filter((p) => p.byOption);
  // unless the list names its kit already
  const unlisted = own.filter((p) => !u.equipment.some((e) => gives(e, p)));
  const given = [...own, ...mountCrew.filter((p) => p.byOption)];
  if (!given.length) return u;
  return {
    ...u,
    options: u.options.filter((o) => !given.some((p) => gives(o, p))),
    equipment: [
      ...u.equipment,
      ...unlisted.flatMap((p) =>
        (p.equipment ?? []).map((e) => `${e} (${p.Name})`),
      ),
    ],
  };
}
